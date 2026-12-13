const { z } = require('zod');
const supabase = require('../config/supabase');
const { AppError, sendSuccess } = require('../utils/response');
const { releaseExpiredHolds } = require('../services/slotService');
const {
  buildPaymentUrl,
  verifyVNPayParams,
  normalizeIpAddress,
} = require('../services/vnpayService');

const createVNPaySchema = z.object({
  booking_id: z.coerce.number().int().positive('ID đơn đặt lịch không hợp lệ'),
  bank_code: z.string().trim().max(30).optional().nullable(),
  return_url: z.string().trim().url('Return URL không hợp lệ').optional().nullable(),
  locale: z.enum(['vn', 'en']).optional().default('vn'),
});

/**
 * Extract booking code (ma_don) from vnp_TxnRef (format: `${ma_don}_${timestampSuffix}`).
 */
const extractBookingCodeFromTxnRef = (txnRef) => {
  if (!txnRef) return '';
  return String(txnRef).split('_')[0].trim();
};

/**
 * Resolve the frontend return URL safely (prefer explicit return_url or request Origin, fallback to VNP_RETURN_URL).
 */
const resolveReturnUrl = (req, explicitReturnUrl) => {
  if (explicitReturnUrl) return explicitReturnUrl;
  const origin = req.headers.origin;
  if (origin && /^https?:\/\//i.test(origin)) {
    return `${origin.replace(/\/+$/, '')}/`;
  }
  return process.env.VNP_RETURN_URL || 'http://localhost:5173/';
};

/**
 * Idempotently finalize a deposit payment after VNPay signature & amount verification succeed.
 */
const finalizeVNPayDeposit = async (verified) => {
  const maDon = extractBookingCodeFromTxnRef(verified.txnRef);
  if (!maDon) {
    return { status: 'NOT_FOUND', message: 'Không xác định được mã đơn từ giao dịch VNPay' };
  }

  const { data: booking, error: fetchErr } = await supabase
    .from('don_dat_lich')
    .select('id, ma_don, tien_coc, trang_thai_don, trang_thai_thanh_toan')
    .eq('ma_don', maDon)
    .maybeSingle();

  if (fetchErr) {
    throw new AppError(`Lỗi truy vấn đơn đặt lịch: ${fetchErr.message}`, 500, 'DATABASE_ERROR');
  }
  if (!booking) {
    return { status: 'NOT_FOUND', maDon, message: 'Không tìm thấy đơn đặt lịch tương ứng' };
  }

  const expectedRawAmount = Math.round(Number(booking.tien_coc) * 100);
  if (verified.rawAmount !== expectedRawAmount) {
    return {
      status: 'INVALID_AMOUNT',
      booking,
      message: 'Số tiền thanh toán từ VNPay không khớp với tiền cọc của đơn hàng',
    };
  }

  // Already confirmed earlier (idempotent check)
  if (
    booking.trang_thai_don === 'da_coc' ||
    booking.trang_thai_thanh_toan === 'da_thanh_toan_coc' ||
    booking.trang_thai_thanh_toan === 'da_thanh_toan_du'
  ) {
    return {
      status: 'ALREADY_CONFIRMED',
      booking,
      message: 'Đơn đặt lịch đã được xác nhận đặt cọc trước đó',
    };
  }

  // If VNPay reported failure/cancellation, record failed attempt or leave booking pending
  if (!verified.isSuccess) {
    return {
      status: 'PAYMENT_FAILED',
      booking,
      message: verified.message,
    };
  }

  const maGiaoDich = verified.transactionNo
    ? `VNPAY_${verified.transactionNo}`
    : `VNPAY_${verified.txnRef}`;

  // Avoid duplicate payment records on concurrent return + IPN calls
  const { data: existingPay } = await supabase
    .from('lich_su_thanh_toan')
    .select('id')
    .eq('don_dat_lich_id', booking.id)
    .eq('ma_giao_dich', maGiaoDich)
    .maybeSingle();

  if (!existingPay) {
    const { error: payErr } = await supabase.from('lich_su_thanh_toan').insert([
      {
        don_dat_lich_id: booking.id,
        loai_thanh_toan: 'tien_coc_30',
        so_tien: booking.tien_coc,
        hinh_thuc: 'vnpay',
        ma_giao_dich: maGiaoDich,
        trang_thai: 'thanh_cong',
      },
    ]);

    if (payErr) {
      throw new AppError(`Lỗi lưu lịch sử thanh toán VNPay: ${payErr.message}`, 500, 'DATABASE_ERROR');
    }
  }

  const { error: updateErr } = await supabase
    .from('don_dat_lich')
    .update({
      trang_thai_don: 'da_coc',
      trang_thai_thanh_toan: 'da_thanh_toan_coc',
      thoi_gian_het_han_giu_cho: null,
    })
    .eq('id', booking.id);

  if (updateErr) {
    throw new AppError(`Lỗi cập nhật trạng thái đơn: ${updateErr.message}`, 500, 'DATABASE_ERROR');
  }

  return {
    status: 'CONFIRMED',
    booking: {
      ...booking,
      trang_thai_don: 'da_coc',
      trang_thai_thanh_toan: 'da_thanh_toan_coc',
    },
    maGiaoDich,
    message: 'Thanh toán đặt cọc 30% qua VNPay thành công!',
  };
};

/**
 * POST /api/payments/vnpay/create
 * Create a signed VNPay 2.1.0 payment URL for a booking's 30% deposit.
 */
const createVNPayPayment = async (req, res, next) => {
  try {
    const parsed = createVNPaySchema.parse(req.body || {});
    await releaseExpiredHolds();

    const { data: booking, error } = await supabase
      .from('don_dat_lich')
      .select('id, ma_don, khach_hang_id, tien_coc, trang_thai_don, thoi_gian_het_han_giu_cho, ghi_chu_noi_bo')
      .eq('id', parsed.booking_id)
      .maybeSingle();

    if (error) {
      throw new AppError(`Lỗi truy vấn đơn đặt lịch: ${error.message}`, 500, 'DATABASE_ERROR');
    }
    if (!booking) {
      throw new AppError('Không tìm thấy đơn đặt lịch', 404, 'BOOKING_NOT_FOUND');
    }

    const isOwner = booking.khach_hang_id === req.user.id;
    const isAdmin = req.user.vai_tro === 'quan_tri_vien';
    if (!isOwner && !isAdmin) {
      throw new AppError('Bạn không có quyền thanh toán đơn đặt lịch này', 403, 'FORBIDDEN');
    }

    if (booking.trang_thai_don === 'da_coc') {
      throw new AppError('Đơn đặt lịch này đã được thanh toán cọc trước đó', 400, 'ALREADY_DEPOSITED');
    }
    if (
      booking.trang_thai_don === 'da_huy_mat_coc' &&
      (booking.ghi_chu_noi_bo || '').includes('hết hạn giữ chỗ')
    ) {
      throw new AppError('Đơn đặt lịch đã hết thời gian giữ chỗ 15 phút, vui lòng đặt lại', 400, 'HOLD_EXPIRED');
    }
    if (booking.trang_thai_don !== 'cho_thanh_toan_coc') {
      throw new AppError('Trạng thái đơn hiện tại không thể thanh toán cọc', 400, 'INVALID_BOOKING_STATUS');
    }

    const amountVnd = Number(booking.tien_coc);
    if (!Number.isFinite(amountVnd) || amountVnd <= 0) {
      throw new AppError('Số tiền cọc không hợp lệ để thanh toán VNPay', 400, 'INVALID_AMOUNT');
    }

    const txnRef = `${booking.ma_don}_${Date.now().toString().slice(-6)}`;
    const returnUrl = resolveReturnUrl(req, parsed.return_url);
    const ipAddr = normalizeIpAddress(req);

    const { paymentUrl } = buildPaymentUrl({
      amountVnd,
      txnRef,
      orderInfo: `Thanh toan coc 30% don dat lich ${booking.ma_don}`,
      ipAddr,
      returnUrl,
      bankCode: parsed.bank_code || undefined,
      expireAt: booking.thoi_gian_het_han_giu_cho,
      locale: parsed.locale,
    });

    return sendSuccess(res, {
      message: 'Khởi tạo đường dẫn thanh toán VNPay thành công',
      data: {
        payment_url: paymentUrl,
        txn_ref: txnRef,
        ma_don: booking.ma_don,
        so_tien: amountVnd,
        return_url: returnUrl,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/payments/vnpay/return
 * Verify VNPay redirect query parameters from the frontend and finalize the deposit idempotently.
 */
const handleVNPayReturn = async (req, res, next) => {
  try {
    const verified = verifyVNPayParams(req.query);

    if (!verified.isValid) {
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Chữ ký bảo mật VNPay không hợp lệ',
        data: {
          verified: false,
          paid: false,
          response_code: verified.responseCode || '97',
          message: 'Chữ ký xác thực từ VNPay không hợp lệ. Giao dịch bị từ chối.',
        },
      });
    }

    const result = await finalizeVNPayDeposit(verified);
    const paid = result.status === 'CONFIRMED' || result.status === 'ALREADY_CONFIRMED';

    return sendSuccess(res, {
      message: result.message,
      data: {
        verified: true,
        paid,
        status: result.status,
        ma_don: result.booking?.ma_don || extractBookingCodeFromTxnRef(verified.txnRef),
        booking_id: result.booking?.id || null,
        so_tien: verified.amountVnd,
        ma_giao_dich: verified.transactionNo || verified.txnRef,
        ngan_hang: verified.bankCode,
        loai_the: verified.cardType,
        thoi_gian_thanh_toan: verified.payDate,
        response_code: verified.responseCode,
        message: result.message,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/payments/vnpay/ipn
 * Official VNPay Server-to-Server IPN webhook (returns VNPay's required { RspCode, Message } JSON).
 */
const handleVNPayIPN = async (req, res) => {
  try {
    const verified = verifyVNPayParams(req.query);
    if (!verified.isValid) {
      return res.status(200).json({ RspCode: '97', Message: 'Checksum failed' });
    }

    const result = await finalizeVNPayDeposit(verified);

    if (result.status === 'NOT_FOUND') {
      return res.status(200).json({ RspCode: '01', Message: 'Order not found' });
    }
    if (result.status === 'INVALID_AMOUNT') {
      return res.status(200).json({ RspCode: '04', Message: 'Amount invalid' });
    }
    if (result.status === 'ALREADY_CONFIRMED') {
      return res.status(200).json({ RspCode: '02', Message: 'Order already confirmed' });
    }

    return res.status(200).json({ RspCode: '00', Message: 'Confirm Success' });
  } catch (err) {
    console.error('[VNPay IPN Error]:', err);
    return res.status(200).json({ RspCode: '99', Message: 'Unknown error' });
  }
};

module.exports = {
  createVNPayPayment,
  handleVNPayReturn,
  handleVNPayIPN,
};
