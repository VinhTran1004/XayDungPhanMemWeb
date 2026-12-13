const crypto = require('crypto');

const VNP_RESPONSE_MESSAGES = {
  '00': 'Giao dịch thành công',
  '07': 'Trừ tiền thành công nhưng giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường)',
  '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng',
  '10': 'Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
  '11': 'Đã hết hạn chờ thanh toán. Xin quý khách vui lòng thực hiện lại giao dịch',
  '12': 'Thẻ/Tài khoản của khách hàng bị khóa',
  '13': 'Quý khách nhập sai mật khẩu xác thực giao dịch (OTP)',
  '24': 'Khách hàng đã hủy giao dịch thanh toán',
  '51': 'Tài khoản của quý khách không đủ số dư để thực hiện giao dịch',
  '65': 'Tài khoản của quý khách đã vượt quá hạn mức giao dịch trong ngày',
  '75': 'Ngân hàng thanh toán đang bảo trì',
  '79': 'Khách hàng nhập sai mật khẩu thanh toán quá số lần quy định',
  '99': 'Giao dịch thất bại do lỗi không xác định',
};

/**
 * Format a Date object into VNPay YYYYMMDDHHmmss format in GMT+7 (Asia/Ho_Chi_Minh).
 */
const formatVNPayDate = (date = new Date()) => {
  const vnOffsetMs = 7 * 60 * 60 * 1000;
  const vnDate = new Date(date.getTime() + vnOffsetMs);
  const pad = (n) => String(n).padStart(2, '0');

  return (
    vnDate.getUTCFullYear() +
    pad(vnDate.getUTCMonth() + 1) +
    pad(vnDate.getUTCDate()) +
    pad(vnDate.getUTCHours()) +
    pad(vnDate.getUTCMinutes()) +
    pad(vnDate.getUTCSeconds())
  );
};

/**
 * Normalize client IP address to IPv4 for VNPay.
 */
const normalizeIpAddress = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  let ip =
    (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
    req.socket?.remoteAddress ||
    req.ip ||
    '127.0.0.1';

  if (ip === '::1' || ip === '::ffff:127.0.0.1') {
    ip = '127.0.0.1';
  } else if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  return ip;
};

/**
 * VNPay official encoding: encodeURIComponent with spaces encoded as '+'.
 */
const encodeVNPayValue = (value) => encodeURIComponent(String(value)).replace(/%20/g, '+');

/**
 * Sort VNPay params alphabetically and produce the canonical query/sign string.
 */
const buildSortedQueryString = (params) => {
  const keys = Object.keys(params)
    .filter(
      (key) =>
        key !== 'vnp_SecureHash' &&
        key !== 'vnp_SecureHashType' &&
        params[key] !== undefined &&
        params[key] !== null &&
        String(params[key]) !== ''
    )
    .sort();

  return keys.map((key) => `${encodeVNPayValue(key)}=${encodeVNPayValue(params[key])}`).join('&');
};

/**
 * Create HMAC-SHA512 signature for VNPay.
 */
const createSecureHash = (signData, secretKey) =>
  crypto.createHmac('sha512', secretKey).update(Buffer.from(signData, 'utf-8')).digest('hex');

/**
 * Read VNPay credentials from environment variables.
 */
const getVNPayConfig = () => {
  const tmnCode = (process.env.VNP_TMN_CODE || '').trim();
  const hashSecret = (process.env.VNP_HASH_SECRET || '').trim();
  const vnpUrl = (process.env.VNP_URL || 'https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html').trim();
  const returnUrl = (process.env.VNP_RETURN_URL || 'http://localhost:5173/').trim();

  if (!tmnCode || !hashSecret) {
    throw new Error('Thiếu cấu hình VNP_TMN_CODE hoặc VNP_HASH_SECRET trong môi trường máy chủ');
  }

  return { tmnCode, hashSecret, vnpUrl, returnUrl };
};

/**
 * Build a signed VNPay 2.1.0 payment redirect URL.
 */
const buildPaymentUrl = ({
  amountVnd,
  txnRef,
  orderInfo,
  ipAddr = '127.0.0.1',
  returnUrl,
  bankCode,
  expireAt,
  locale = 'vn',
}) => {
  const config = getVNPayConfig();
  const now = new Date();
  const defaultExpire = new Date(now.getTime() + 15 * 60 * 1000);
  const effectiveExpire =
    expireAt && new Date(expireAt).getTime() > now.getTime() + 60 * 1000
      ? new Date(expireAt)
      : defaultExpire;

  const vnpParams = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: config.tmnCode,
    vnp_Locale: locale === 'en' ? 'en' : 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: 'other',
    vnp_Amount: Math.round(Number(amountVnd) * 100),
    vnp_ReturnUrl: returnUrl || config.returnUrl,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: formatVNPayDate(now),
    vnp_ExpireDate: formatVNPayDate(effectiveExpire),
  };

  if (bankCode && String(bankCode).trim()) {
    vnpParams.vnp_BankCode = String(bankCode).trim();
  }

  const signData = buildSortedQueryString(vnpParams);
  const secureHash = createSecureHash(signData, config.hashSecret);

  return {
    paymentUrl: `${config.vnpUrl}?${signData}&vnp_SecureHash=${secureHash}`,
    txnRef,
    vnpParams,
  };
};

/**
 * Verify HMAC-SHA512 signature from VNPay Return URL or IPN callback query parameters.
 */
const verifyVNPayParams = (queryParams = {}) => {
  const config = getVNPayConfig();
  const receivedHash = String(queryParams.vnp_SecureHash || '').trim().toLowerCase();

  if (!receivedHash) {
    return { isValid: false, reason: 'MISSING_SIGNATURE' };
  }

  const vnpOnly = {};
  Object.keys(queryParams).forEach((key) => {
    if (key.startsWith('vnp_')) {
      vnpOnly[key] = queryParams[key];
    }
  });

  const signData = buildSortedQueryString(vnpOnly);
  const expectedHash = createSecureHash(signData, config.hashSecret).toLowerCase();

  let isValid = false;
  try {
    const receivedBuf = Buffer.from(receivedHash, 'hex');
    const expectedBuf = Buffer.from(expectedHash, 'hex');
    isValid =
      receivedBuf.length === expectedBuf.length &&
      receivedBuf.length > 0 &&
      crypto.timingSafeEqual(receivedBuf, expectedBuf);
  } catch {
    isValid = false;
  }

  if (isValid && vnpOnly.vnp_TmnCode && vnpOnly.vnp_TmnCode !== config.tmnCode) {
    isValid = false;
  }

  const responseCode = String(vnpOnly.vnp_ResponseCode || '');
  const transactionStatus = String(vnpOnly.vnp_TransactionStatus || '');

  return {
    isValid,
    isSuccess: isValid && responseCode === '00' && (!transactionStatus || transactionStatus === '00'),
    responseCode,
    transactionStatus,
    message: VNP_RESPONSE_MESSAGES[responseCode] || VNP_RESPONSE_MESSAGES['99'],
    txnRef: String(vnpOnly.vnp_TxnRef || ''),
    transactionNo: String(vnpOnly.vnp_TransactionNo || ''),
    amountVnd: Math.round(Number(vnpOnly.vnp_Amount || 0) / 100),
    rawAmount: Number(vnpOnly.vnp_Amount || 0),
    bankCode: String(vnpOnly.vnp_BankCode || ''),
    bankTranNo: String(vnpOnly.vnp_BankTranNo || ''),
    cardType: String(vnpOnly.vnp_CardType || ''),
    payDate: String(vnpOnly.vnp_PayDate || ''),
    orderInfo: String(vnpOnly.vnp_OrderInfo || ''),
  };
};

const getVNPayResponseMessage = (code) =>
  VNP_RESPONSE_MESSAGES[String(code)] || VNP_RESPONSE_MESSAGES['99'];

module.exports = {
  formatVNPayDate,
  normalizeIpAddress,
  buildSortedQueryString,
  createSecureHash,
  buildPaymentUrl,
  verifyVNPayParams,
  getVNPayResponseMessage,
};
