import React, { useEffect } from 'react';
import { CheckCircle2, XCircle, Loader2, Calendar, Home, X } from 'lucide-react';

export default function VNPayReturnModal({ state, onClose, onGoToBookings, onGoHome }) {
  const isOpen = Boolean(state?.open);
  const loading = Boolean(state?.loading);

  useEffect(() => {
    if (!isOpen || loading) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const { result, error } = state;
  const isSuccess = Boolean(result?.verified && result?.paid);

  const formatVnd = (amount) =>
    `${new Intl.NumberFormat('vi-VN').format(Number(amount || 0))} VNĐ`;

  return (
    <div
      className="modal-backdrop"
      onClick={loading ? undefined : onClose}
      role="presentation"
    >
      <div
        className="modal-content vnpay-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vnpay-modal-title"
        aria-live="polite"
        onClick={(e) => e.stopPropagation()}
      >
        {!loading && (
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Đóng thông báo thanh toán"
          >
            <X size={19} aria-hidden="true" />
          </button>
        )}

        {loading ? (
          <div>
            <div className="vnpay-state-icon loading" aria-hidden="true">
              <Loader2 size={30} className="vnpay-spin" />
            </div>
            <h3 id="vnpay-modal-title" className="font-serif">
              Đang Xác Thực Giao Dịch VNPay
            </h3>
            <p className="vnpay-desc" style={{ marginBottom: 0 }}>
              Hệ thống đang đối chiếu chữ ký bảo mật và cập nhật trạng thái đặt cọc cho lịch chụp của bạn.
            </p>
          </div>
        ) : isSuccess ? (
          <div>
            <div className="vnpay-state-icon success" aria-hidden="true">
              <CheckCircle2 size={32} strokeWidth={1.85} />
            </div>
            <h2 id="vnpay-modal-title" className="font-serif">
              Thanh Toán VNPay Thành Công
            </h2>
            <p className="vnpay-desc">
              {result.message || 'Đơn đặt lịch của bạn đã được xác nhận đặt cọc 30% và giữ khung giờ chụp.'}
            </p>

            <div className="vnpay-receipt">
              {result.ma_don && (
                <div className="vnpay-receipt-row">
                  <span className="vnpay-receipt-label">Mã đơn đặt lịch</span>
                  <span className="vnpay-receipt-value font-mono">{result.ma_don}</span>
                </div>
              )}
              {result.so_tien > 0 && (
                <div className="vnpay-receipt-row">
                  <span className="vnpay-receipt-label">Số tiền cọc đã thanh toán</span>
                  <span className="vnpay-receipt-value vnpay-receipt-amount tabular-nums">
                    {formatVnd(result.so_tien)}
                  </span>
                </div>
              )}
              {result.ma_giao_dich && (
                <div className="vnpay-receipt-row">
                  <span className="vnpay-receipt-label">Mã giao dịch VNPay</span>
                  <span className="vnpay-receipt-value font-mono">{result.ma_giao_dich}</span>
                </div>
              )}
              {result.ngan_hang && (
                <div className="vnpay-receipt-row">
                  <span className="vnpay-receipt-label">Ngân hàng</span>
                  <span className="vnpay-receipt-value">{result.ngan_hang}</span>
                </div>
              )}
            </div>

            <div className="vnpay-actions">
              <button type="button" className="btn-primary" onClick={onGoToBookings}>
                <Calendar size={16} aria-hidden="true" />
                <span>Xem Lịch Hẹn Của Tôi</span>
              </button>
              <button type="button" className="btn-secondary" onClick={onGoHome}>
                <Home size={16} aria-hidden="true" />
                <span>Trang Chủ</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="vnpay-state-icon error" aria-hidden="true">
              <XCircle size={32} strokeWidth={1.85} />
            </div>
            <h2 id="vnpay-modal-title" className="font-serif">
              Thanh Toán Chưa Hoàn Tất
            </h2>
            <p className="vnpay-desc">
              {error || result?.message || 'Giao dịch VNPay đã bị hủy hoặc chưa thể hoàn tất.'}
            </p>

            {result?.ma_don && (
              <div className="vnpay-receipt">
                <div className="vnpay-receipt-row">
                  <span className="vnpay-receipt-label">Mã đơn đặt lịch</span>
                  <span className="vnpay-receipt-value font-mono">{result.ma_don}</span>
                </div>
                {result.response_code && (
                  <div className="vnpay-receipt-row">
                    <span className="vnpay-receipt-label">Mã phản hồi VNPay</span>
                    <span className="vnpay-receipt-value font-mono">{result.response_code}</span>
                  </div>
                )}
              </div>
            )}

            <div className="vnpay-actions">
              <button type="button" className="btn-primary" onClick={onGoToBookings}>
                <Calendar size={16} aria-hidden="true" />
                <span>Thử Thanh Toán Lại</span>
              </button>
              <button type="button" className="btn-secondary" onClick={onClose}>
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
