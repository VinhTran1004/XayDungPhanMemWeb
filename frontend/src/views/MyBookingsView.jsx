import React, { useState, useEffect, useCallback } from 'react';
import { bookingApi, paymentApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Calendar,
  Clock,
  Sparkles,
  AlertCircle,
  Tag,
  RefreshCw,
  XCircle,
  CheckCircle2,
  CreditCard,
  Copy,
  Camera,
  Layers,
  X,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import './booking-flow.css';

const DEFAULT_STUDIO_SLOTS = [
  { khung_gio_id: 1, ca_chup: 'Ca 1 (Sáng)', gio_bat_dau: '08:30', gio_ket_thuc: '10:00', kha_dung: true },
  { khung_gio_id: 2, ca_chup: 'Ca 2 (Trưa)', gio_bat_dau: '10:30', gio_ket_thuc: '12:00', kha_dung: true },
  { khung_gio_id: 3, ca_chup: 'Ca 3 (Chiều sớm)', gio_bat_dau: '13:30', gio_ket_thuc: '15:00', kha_dung: true },
  { khung_gio_id: 4, ca_chup: 'Ca 4 (Chiều muộn)', gio_bat_dau: '15:30', gio_ket_thuc: '17:00', kha_dung: true },
  { khung_gio_id: 5, ca_chup: 'Ca 5 (Tối sớm)', gio_bat_dau: '17:30', gio_ket_thuc: '19:00', kha_dung: true },
  { khung_gio_id: 6, ca_chup: 'Ca 6 (Tối muộn)', gio_bat_dau: '19:30', gio_ket_thuc: '21:00', kha_dung: true },
];

function toTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatVnd(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(amount || 0))} đ`;
}

function getBookingLifecycleIndex(status) {
  switch (status) {
    case 'cho_thanh_toan_coc':
      return 0; // awaiting deposit
    case 'da_coc':
    case 'da_phan_cong':
    case 'dang_chup':
      return 1; // deposit done / shooting
    case 'hoan_thanh':
    case 'da_hoan_thanh':
    case 'da_chup':
    case 'cho_chon_anh':
    case 'da_chot_anh':
    case 'dang_chinh_sua':
      return 3; // all 3 stages done
    default:
      return -1; // cancelled
  }
}

export default function MyBookingsView({ setActiveView }) {
  const { user, isAdmin, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('bookings'); // 'bookings' | 'vouchers'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending_deposit' | 'upcoming' | 'post_prod' | 'cancelled'
  const [bookings, setBookings] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loadedUserId, setLoadedUserId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tomorrowIso] = useState(toTomorrowIso);

  // Reschedule Modal & Live Slot Check
  const [rescheduleModal, setRescheduleModal] = useState({
    open: false,
    booking: null,
    newDate: '',
    newSlotId: '',
    submitting: false,
  });
  const [rescheduleSlots, setRescheduleSlots] = useState(DEFAULT_STUDIO_SLOTS);
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState(false);

  // Cancel Modal
  const [cancelModal, setCancelModal] = useState({
    open: false,
    booking: null,
    phuongAn: 'voucher_100', // 'voucher_100' | 'hoan_tien_50'
    submitting: false,
  });

  // Pay Deposit Modal (VNPay only)
  const [payModal, setPayModal] = useState({
    open: false,
    booking: null,
    loading: false,
  });

  const copyToClipboard = (text, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast(`Đã sao chép ${label}!`, 'info');
  };

  // Fetch customer bookings and deposit vouchers
  const fetchAccountData = useCallback(async (activeUserId) => {
    const [bookingsRes, vouchersRes] = await Promise.all([
      bookingApi.getMyBookings(),
      bookingApi.getMyVouchers(),
    ]);
    return {
      userId: activeUserId,
      bookings:
        bookingsRes.success && Array.isArray(bookingsRes.data) ? bookingsRes.data : [],
      vouchers:
        vouchersRes.success && Array.isArray(vouchersRes.data) ? vouchersRes.data : [],
    };
  }, []);

  const reloadData = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    try {
      const result = await fetchAccountData(user.id);
      setBookings(result.bookings);
      setVouchers(result.vouchers);
      setLoadedUserId(result.userId);
    } catch (err) {
      console.error('Lỗi tải đơn của tôi:', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!user?.id || isAdmin) return undefined;
    let cancelled = false;

    fetchAccountData(user.id)
      .then((result) => {
        if (cancelled) return;
        setBookings(result.bookings);
        setVouchers(result.vouchers);
        setLoadedUserId(result.userId);
      })
      .catch((err) => {
        console.error('Lỗi tải đơn của tôi:', err);
        if (!cancelled) setLoadedUserId(user.id);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, fetchAccountData]);

  // Close active modal on Escape key
  useEffect(() => {
    const anyModalOpen = rescheduleModal.open || cancelModal.open || payModal.open;
    if (!anyModalOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (rescheduleModal.open && !rescheduleModal.submitting) {
          setRescheduleModal({ open: false, booking: null, newDate: '', newSlotId: '', submitting: false });
        }
        if (cancelModal.open && !cancelModal.submitting) {
          setCancelModal({ open: false, booking: null, phuongAn: 'voucher_100', submitting: false });
        }
        if (payModal.open && !payModal.loading) {
          setPayModal({ open: false, booking: null, loading: false });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rescheduleModal.open, rescheduleModal.submitting, cancelModal.open, cancelModal.submitting, payModal.open, payModal.loading]);

  // Real-time availability lookup inside Reschedule Modal
  useEffect(() => {
    async function loadSlotsForReschedule() {
      if (!rescheduleModal.open || !rescheduleModal.newDate) return;
      const conceptId = rescheduleModal.booking?.concept_id || rescheduleModal.booking?.concept?.id;
      if (!conceptId) {
        setRescheduleSlots(DEFAULT_STUDIO_SLOTS);
        return;
      }

      setLoadingRescheduleSlots(true);
      try {
        const res = await bookingApi.checkAvailability(rescheduleModal.newDate, conceptId);
        const slots = res?.data?.slots || (Array.isArray(res?.data) ? res.data : []);
        if (res?.success && slots.length > 0) {
          setRescheduleSlots(slots);
        } else {
          setRescheduleSlots(DEFAULT_STUDIO_SLOTS);
        }
      } catch {
        setRescheduleSlots(DEFAULT_STUDIO_SLOTS);
      } finally {
        setLoadingRescheduleSlots(false);
      }
    }

    loadSlotsForReschedule();
  }, [rescheduleModal.open, rescheduleModal.newDate, rescheduleModal.booking]);

  // Pay 30% deposit via VNPay gateway
  const handlePayWithVNPay = async () => {
    if (!payModal.booking) return;
    setPayModal((prev) => ({ ...prev, loading: true }));
    try {
      const res = await paymentApi.createVNPayUrl(payModal.booking.id);
      if (res.success && res.data?.payment_url) {
        window.location.href = res.data.payment_url;
      } else {
        showToast('Không thể khởi tạo đường dẫn thanh toán VNPay', 'error');
        setPayModal((prev) => ({ ...prev, loading: false }));
      }
    } catch (err) {
      showToast(err.message || 'Lỗi khởi tạo thanh toán VNPay', 'error');
      setPayModal((prev) => ({ ...prev, loading: false }));
    }
  };

  // Submit Reschedule
  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleModal.newDate || !rescheduleModal.newSlotId) {
      showToast('Vui lòng chọn ngày và ca chụp mới', 'warning');
      return;
    }

    setRescheduleModal((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await bookingApi.reschedule(rescheduleModal.booking.id, {
        ngay_chup: rescheduleModal.newDate,
        khung_gio_id: Number(rescheduleModal.newSlotId),
      });

      if (res.success) {
        showToast('Đổi lịch chụp thành công!', 'success');
        setRescheduleModal({ open: false, booking: null, newDate: '', newSlotId: '', submitting: false });
        reloadData();
      }
    } catch (err) {
      showToast(err.message || 'Không thể đổi lịch chụp', 'error');
      setRescheduleModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Submit Cancel
  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    setCancelModal((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await bookingApi.cancelBooking(cancelModal.booking.id, {
        phuong_an: cancelModal.phuongAn,
      });

      if (res.success) {
        showToast('Đã hủy đơn đặt lịch theo yêu cầu', 'success');
        setCancelModal({ open: false, booking: null, phuongAn: 'voucher_100', submitting: false });
        reloadData();
      }
    } catch (err) {
      showToast(err.message || 'Không thể hủy đơn', 'error');
      setCancelModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  if (!user) {
    return (
      <div className="container bf-page">
        <div className="empty-state-box">
          <Calendar size={44} strokeWidth={1.5} color="var(--brand-primary)" aria-hidden="true" />
          <h1 className="font-serif" style={{ fontSize: '1.65rem' }}>Tài Khoản & Lịch Hẹn Studio</h1>
          <p>Vui lòng đăng nhập để theo dõi lịch chụp, đổi ca chụp hoặc sử dụng mã voucher bảo lưu cọc.</p>
          <button type="button" className="btn-primary" onClick={() => openAuthModal('login')}>
            Đăng Nhập Ngay
          </button>
        </div>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="container bf-page">
        <div className="empty-state-box">
          <ShieldCheck size={44} strokeWidth={1.5} color="var(--brand-primary)" aria-hidden="true" />
          <h1 className="font-serif" style={{ fontSize: '1.65rem' }}>Khu Vực Dành Riêng Cho Khách Hàng</h1>
          <p>
            Tài khoản Quản trị viên quản lý toàn bộ đơn đặt lịch và kho voucher trong trang Quản Trị Studio.
          </p>
          <button type="button" className="btn-primary" onClick={() => setActiveView('admin')}>
            Vào Trang Quản Trị Studio
          </button>
        </div>
      </div>
    );
  }

  const renderStatusBadge = (status) => {
    const map = {
      cho_thanh_toan_coc: { label: 'Chờ đặt cọc 30%', className: 'badge-rose', Icon: Clock },
      da_coc: { label: 'Đã cọc · Chờ xếp thợ', className: 'badge-sky', Icon: CheckCircle2 },
      da_phan_cong: { label: 'Đã xếp nhiếp ảnh gia', className: 'badge-emerald', Icon: Camera },
      dang_chup: { label: 'Đang chụp tại studio', className: 'badge-gold', Icon: Camera },
      da_chup: { label: 'Đã hoàn tất buổi chụp', className: 'badge-emerald', Icon: CheckCircle2 },
      cho_chon_anh: { label: 'Đã hoàn tất buổi chụp', className: 'badge-emerald', Icon: CheckCircle2 },
      da_chot_anh: { label: 'Đang xử lý ảnh', className: 'badge-sky', Icon: Sparkles },
      dang_chinh_sua: { label: 'Đang xử lý ảnh', className: 'badge-sky', Icon: Sparkles },
      hoan_thanh: { label: 'Hoàn thành', className: 'badge-emerald', Icon: CheckCircle2 },
      da_hoan_thanh: { label: 'Hoàn thành', className: 'badge-emerald', Icon: CheckCircle2 },
      da_huy_hoan_coc: { label: 'Đã hủy · Bảo lưu/Hoàn', className: 'badge-neutral', Icon: XCircle },
      da_huy_mat_coc: { label: 'Đã hủy · Quá hạn cọc', className: 'badge-rose', Icon: XCircle },
    };
    const meta = map[status] || { label: status, className: 'badge-gold', Icon: Clock };
    const StatusIcon = meta.Icon;

    return (
      <span className={`badge ${meta.className}`}>
        <StatusIcon size={12} strokeWidth={2} aria-hidden="true" />
        {meta.label}
      </span>
    );
  };

  const pendingDepositCount = bookings.filter((b) => b.trang_thai_don === 'cho_thanh_toan_coc').length;
  const upcomingCount = bookings.filter((b) =>
    ['da_coc', 'da_phan_cong', 'dang_chup'].includes(b.trang_thai_don)
  ).length;
  const completedCount = bookings.filter((b) =>
    ['hoan_thanh', 'da_hoan_thanh', 'da_chup', 'cho_chon_anh', 'da_chot_anh', 'dang_chinh_sua'].includes(
      b.trang_thai_don
    )
  ).length;
  const cancelledCount = bookings.filter((b) =>
    ['da_huy_hoan_coc', 'da_huy_mat_coc'].includes(b.trang_thai_don)
  ).length;
  const activeVouchersCount = vouchers.filter((v) => Boolean(v.trang_thai)).length;

  const filteredBookings = bookings.filter((b) => {
    if (statusFilter === 'pending_deposit') return b.trang_thai_don === 'cho_thanh_toan_coc';
    if (statusFilter === 'upcoming') {
      return ['da_coc', 'da_phan_cong', 'dang_chup'].includes(b.trang_thai_don);
    }
    if (statusFilter === 'completed') {
      return ['hoan_thanh', 'da_hoan_thanh', 'da_chup', 'cho_chon_anh', 'da_chot_anh', 'dang_chinh_sua'].includes(
        b.trang_thai_don
      );
    }
    if (statusFilter === 'cancelled') {
      return ['da_huy_hoan_coc', 'da_huy_mat_coc'].includes(b.trang_thai_don);
    }
    return true;
  });

  const lifecycleStages = ['1. Đặt cọc', '2. Lịch chụp', '3. Hoàn thành'];
  const loading = refreshing || loadedUserId !== user.id;

  return (
    <div className="container bf-page">
      {/* EDITORIAL ACCOUNT HEADER */}
      <header className="bf-header bf-header-split">
        <div className="bf-header-copy">
          <div className="studio-eyebrow">
            <Calendar size={14} strokeWidth={1.75} aria-hidden="true" />
            Sổ Lịch Hẹn Khách Hàng · {user.ho_ten}
          </div>
          <h1 className="bf-title">Lịch Chụp & Kho Voucher Của Tôi</h1>
          <p className="bf-subtitle">
            Quản lý các buổi chụp đã đặt, hoàn tất thanh toán cọc VNPay, chủ động đổi ca chụp trước
            24 giờ hoặc tra cứu mã voucher bảo lưu.
          </p>
        </div>

        <div className="bf-stat-strip" aria-label="Thống kê tài khoản">
          <div className="bf-stat-box">
            <span className="bf-stat-label">Tổng lịch hẹn</span>
            <span className="bf-stat-value">{bookings.length}</span>
          </div>
          <div className="bf-stat-box">
            <span className="bf-stat-label">Sắp diễn ra</span>
            <span className="bf-stat-value bf-stat-value--brand">{upcomingCount}</span>
          </div>
          <div className="bf-stat-box">
            <span className="bf-stat-label">Voucher khả dụng</span>
            <span className="bf-stat-value">{activeVouchersCount}</span>
          </div>
        </div>
      </header>

      {/* TAB BAR + NEW BOOKING SHORTCUT */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
          flexWrap: 'wrap',
          marginBottom: 'var(--space-5)',
        }}
      >
        <div className="bf-tablist" role="tablist" aria-label="Chuyển đổi danh mục quản lý" style={{ marginBottom: 0 }}>
          <button
            type="button"
            role="tab"
            id="bf-tab-bookings"
            aria-selected={activeTab === 'bookings'}
            aria-controls="bf-panel-bookings"
            className={`bf-tab ${activeTab === 'bookings' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            <Calendar size={16} strokeWidth={1.75} aria-hidden="true" />
            Lịch Đặt Chụp ({bookings.length})
          </button>
          <button
            type="button"
            role="tab"
            id="bf-tab-vouchers"
            aria-selected={activeTab === 'vouchers'}
            aria-controls="bf-panel-vouchers"
            className={`bf-tab ${activeTab === 'vouchers' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('vouchers')}
          >
            <Tag size={16} strokeWidth={1.75} aria-hidden="true" />
            Kho Voucher Cọc ({vouchers.length})
          </button>
        </div>

        <button
          type="button"
          className="btn-primary btn-sm"
          style={{ minHeight: '44px' }}
          onClick={() => setActiveView('booking')}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          Đặt Buổi Chụp Mới
        </button>
      </div>

      {/* CONTENT AREA */}
      {loading ? (
        <div className="bf-loading-state" role="status" aria-live="polite">
          <div className="bf-spinner" aria-hidden="true" />
          <p>Đang đồng bộ lịch hẹn và kho voucher...</p>
        </div>
      ) : activeTab === 'bookings' ? (
        <div id="bf-panel-bookings" role="tabpanel" aria-labelledby="bf-tab-bookings">
          {bookings.length === 0 ? (
            <div className="empty-state-box">
              <Calendar size={44} strokeWidth={1.5} color="var(--brand-primary)" aria-hidden="true" />
              <h2 className="font-serif">Chưa Có Lịch Hẹn Chụp Ảnh</h2>
              <p>Bạn chưa khởi tạo buổi chụp nào tại Bơ Photo Studio. Hãy khám phá các concept mới nhất cho mùa này.</p>
              <button type="button" className="btn-primary" onClick={() => setActiveView('booking')}>
                Đặt Lịch Chụp Ngay
              </button>
            </div>
          ) : (
            <>
              {/* STATUS FILTER CHIPS */}
              <div className="bf-chip-row" role="group" aria-label="Lọc đơn đặt lịch theo trạng thái">
                {[
                  { key: 'all', label: 'Tất cả', count: bookings.length },
                  { key: 'pending_deposit', label: 'Chờ đặt cọc', count: pendingDepositCount },
                  { key: 'upcoming', label: 'Sắp chụp', count: upcomingCount },
                  { key: 'completed', label: 'Hoàn thành', count: completedCount },
                  { key: 'cancelled', label: 'Đã hủy', count: cancelledCount },
                ].map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className={`bf-chip ${statusFilter === chip.key ? 'is-active' : ''}`}
                    aria-pressed={statusFilter === chip.key}
                    onClick={() => setStatusFilter(chip.key)}
                  >
                    {chip.label}
                    <span className="bf-chip-count">{chip.count}</span>
                  </button>
                ))}
              </div>

              {filteredBookings.length === 0 ? (
                <div className="empty-state-box">
                  <AlertCircle size={38} strokeWidth={1.5} color="var(--text-tertiary)" aria-hidden="true" />
                  <h2 className="font-serif">Không Có Đơn Trong Nhóm Này</h2>
                  <p>Hiện không có đơn đặt lịch nào khớp với bộ lọc bạn đang chọn.</p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setStatusFilter('all')}
                  >
                    Xem Tất Cả Lịch Hẹn
                  </button>
                </div>
              ) : (
                <div className="bf-bookings-grid">
                  {filteredBookings.map((booking) => {
                    const stageIndex = getBookingLifecycleIndex(booking.trang_thai_don);

                    return (
                      <article key={booking.id} className="bf-booking-card">
                        <div className="bf-booking-top">
                          <div>
                            <div className="bf-booking-code-wrap">
                              <span className="bf-booking-code">#{booking.ma_don}</span>
                              <button
                                type="button"
                                className="bf-copy-btn"
                                onClick={() => copyToClipboard(booking.ma_don, 'Mã đơn')}
                                aria-label={`Sao chép mã đơn ${booking.ma_don}`}
                              >
                                <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                              </button>
                            </div>
                            <div className="bf-booking-created">
                              Tạo ngày:{' '}
                              {booking.ngay_tao || booking.created_at
                                ? new Date(booking.ngay_tao || booking.created_at).toLocaleDateString('vi-VN')
                                : 'Mới tạo'}
                            </div>
                          </div>
                          <div>{renderStatusBadge(booking.trang_thai_don)}</div>
                        </div>

                        {/* 4-Stage Progress Track for active/completed bookings */}
                        {stageIndex >= 0 && (
                          <div className="bf-lifecycle" aria-label="Tiến độ xử lý buổi chụp">
                            {lifecycleStages.map((stageLabel, idx) => {
                              const isDone = stageIndex > idx;
                              const isCurrent = stageIndex === idx;
                              return (
                                <div
                                  key={stageLabel}
                                  className={`bf-lifecycle-stage ${
                                    isDone ? 'is-done' : isCurrent ? 'is-current' : ''
                                  }`}
                                >
                                  <span className="bf-lifecycle-bar" aria-hidden="true" />
                                  <span className="bf-lifecycle-label">{stageLabel}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="bf-booking-specs">
                          <div className="bf-spec-row">
                            <span className="bf-spec-label">
                              <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
                              Concept
                            </span>
                            <strong className="bf-spec-val">
                              {booking.concept?.ten_concept || 'Concept Studio'}
                            </strong>
                          </div>

                          <div className="bf-spec-row">
                            <span className="bf-spec-label">
                              <Layers size={14} strokeWidth={1.75} aria-hidden="true" />
                              Gói dịch vụ
                            </span>
                            <span className="bf-spec-val">
                              {booking.goi_dich_vu?.ten_goi || 'Gói Chụp Studio'}
                            </span>
                          </div>

                          <div className="bf-spec-row">
                            <span className="bf-spec-label">
                              <Clock size={14} strokeWidth={1.75} aria-hidden="true" />
                              Lịch hẹn
                            </span>
                            <span className="bf-spec-val bf-spec-val--accent">
                              {(() => {
                                const slot = booking.khung_gio_chup || booking.khung_gio;
                                const start = slot?.gio_bat_dau?.slice(0, 5);
                                const end = slot?.gio_ket_thuc?.slice(0, 5);
                                return slot
                                  ? `${booking.ngay_chup} · ${slot.ca_chup || 'Ca chụp'}${start && end ? ` (${start} – ${end})` : ''}`
                                  : booking.ngay_chup;
                              })()}
                            </span>
                          </div>

                          {booking.tho_chup && (
                            <div className="bf-spec-row">
                              <span className="bf-spec-label">
                                <Camera size={14} strokeWidth={1.75} aria-hidden="true" />
                                Nhiếp ảnh gia
                              </span>
                              <span className="bf-spec-val">{booking.tho_chup.ho_ten}</span>
                            </div>
                          )}
                        </div>

                        <div className="bf-finance-band">
                          <div className="bf-finance-col">
                            <span className="bf-finance-label">Tổng chi phí</span>
                            <span className="bf-finance-val">{formatVnd(booking.tong_tien)}</span>
                          </div>
                          <div className="bf-finance-col">
                            <span className="bf-finance-label">Tiền cọc (30%)</span>
                            <span className="bf-finance-val bf-finance-val--brand">
                              {formatVnd(booking.tien_coc)}
                            </span>
                          </div>
                          <div className="bf-finance-col">
                            <span className="bf-finance-label">Còn lại (70%)</span>
                            <span className="bf-finance-val">
                              {formatVnd(booking.tien_con_lai)}
                            </span>
                          </div>
                        </div>

                        <div className="bf-booking-actions">
                          {booking.trang_thai_don === 'cho_thanh_toan_coc' && (
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() =>
                                setPayModal({
                                  open: true,
                                  booking,
                                  loading: false,
                                })
                              }
                            >
                              <CreditCard size={15} strokeWidth={1.75} aria-hidden="true" />
                              Tiếp Tục Đặt Cọc
                            </button>
                          )}

                          {['da_coc', 'da_phan_cong'].includes(booking.trang_thai_don) && (
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() =>
                                setRescheduleModal({
                                  open: true,
                                  booking,
                                  newDate: booking.ngay_chup >= tomorrowIso ? booking.ngay_chup : tomorrowIso,
                                  newSlotId: '',
                                  submitting: false,
                                })
                              }
                            >
                              <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                              Đổi Lịch (24h)
                            </button>
                          )}

                          {['cho_thanh_toan_coc', 'da_coc', 'da_phan_cong'].includes(
                            booking.trang_thai_don
                          ) && (
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() =>
                                setCancelModal({
                                  open: true,
                                  booking,
                                  phuongAn: 'voucher_100',
                                  submitting: false,
                                })
                              }
                            >
                              <XCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                              Hủy Lịch
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        /* VOUCHER WALLET TAB */
        <div id="bf-panel-vouchers" role="tabpanel" aria-labelledby="bf-tab-vouchers">
          {vouchers.length === 0 ? (
            <div className="empty-state-box">
              <Tag size={44} strokeWidth={1.5} color="var(--brand-primary)" aria-hidden="true" />
              <h2 className="font-serif">Kho Voucher Đang Trống</h2>
              <p>
                Khi bạn chủ động hủy lịch chụp trước 48 giờ và chọn phương án bảo lưu, mã voucher
                100% tiền cọc (hiệu lực 6 tháng) sẽ được lưu trữ tự động tại đây.
              </p>
            </div>
          ) : (
            <div className="bf-vouchers-grid">
              {vouchers.map((v) => {
                const isActive = Boolean(v.trang_thai);
                return (
                  <article
                    key={v.id}
                    className={`bf-voucher-ticket ${!isActive ? 'is-used' : ''}`}
                  >
                    <div className="bf-voucher-stub" aria-hidden="true">
                      <Tag size={22} strokeWidth={1.75} />
                      <span className="bf-voucher-stub-text">VOUCHER</span>
                    </div>

                    <div className="bf-voucher-body">
                      <div className="bf-voucher-head">
                        <span className="bf-voucher-code">{v.ma_voucher}</span>
                        <span className={`badge ${isActive ? 'badge-emerald' : 'badge-neutral'}`}>
                          {isActive ? 'Khả dụng' : 'Đã sử dụng'}
                        </span>
                      </div>

                      <div className="bf-voucher-value">
                        Giảm {new Intl.NumberFormat('vi-VN').format(v.gia_tri_giam)} VNĐ
                      </div>

                      {v.mo_ta && <p className="bf-voucher-desc">{v.mo_ta}</p>}

                      <div className="bf-voucher-foot">
                        <span className="bf-voucher-expiry">
                          Hạn dùng: {new Date(v.ngay_het_han).toLocaleDateString('vi-VN')}
                        </span>

                        {isActive && (
                          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              style={{ minHeight: '44px' }}
                              onClick={() => copyToClipboard(v.ma_voucher, 'Mã voucher')}
                            >
                              <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                              Sao chép
                            </button>
                            <button
                              type="button"
                              className="btn-outline-gold btn-sm"
                              style={{ minHeight: '44px' }}
                              onClick={() => {
                                navigator.clipboard?.writeText(v.ma_voucher);
                                showToast(`Đã chép mã ${v.ma_voucher}. Hãy dán vào Bước 3 đặt lịch!`, 'info');
                                setActiveView('booking');
                              }}
                            >
                              Dùng ngay
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== RESCHEDULE MODAL ==================== */}
      {rescheduleModal.open && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!rescheduleModal.submitting) {
              setRescheduleModal({ open: false, booking: null, newDate: '', newSlotId: '', submitting: false });
            }
          }}
        >
          <div
            className="modal-content bf-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bf-reschedule-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="bf-modal-close"
              aria-label="Đóng hộp thoại đổi lịch"
              onClick={() =>
                setRescheduleModal({ open: false, booking: null, newDate: '', newSlotId: '', submitting: false })
              }
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>

            <h2 id="bf-reschedule-title" className="bf-modal-title">
              Đổi Ngày & Ca Chụp Mới
            </h2>
            <p className="bf-modal-desc">
              Đơn đặt lịch <strong className="font-mono">#{rescheduleModal.booking?.ma_don}</strong>.
              Quý khách được hỗ trợ đổi lịch miễn phí khi thực hiện trước giờ chụp tối thiểu 24 giờ.
            </p>

            <form onSubmit={handleRescheduleSubmit}>
              <div className="form-group">
                <label htmlFor="bf-reschedule-date">Chọn ngày chụp mới</label>
                <input
                  id="bf-reschedule-date"
                  type="date"
                  required
                  min={tomorrowIso}
                  value={rescheduleModal.newDate}
                  onChange={(e) =>
                    setRescheduleModal({
                      ...rescheduleModal,
                      newDate: e.target.value,
                      newSlotId: '',
                    })
                  }
                  className="form-control form-control-no-icon"
                />
              </div>

              <div className="form-group">
                <label htmlFor="bf-reschedule-slot">
                  Chọn khung giờ chụp mới
                  {loadingRescheduleSlots && ' (đang kiểm tra phòng trống...)'}
                </label>
                <select
                  id="bf-reschedule-slot"
                  required
                  className="form-control form-control-no-icon"
                  value={rescheduleModal.newSlotId}
                  onChange={(e) =>
                    setRescheduleModal({ ...rescheduleModal, newSlotId: e.target.value })
                  }
                >
                  <option value="">-- Chọn Ca Chụp --</option>
                  {rescheduleSlots.map((slot) => {
                    const slotId = slot.khung_gio_id || slot.id;
                    const available = slot.kha_dung !== false;
                    return (
                      <option key={slotId} value={slotId} disabled={!available}>
                        {slot.ca_chup}: {slot.gio_bat_dau?.slice(0, 5)} –{' '}
                        {slot.gio_ket_thuc?.slice(0, 5)}
                        {available ? ' (Còn trống)' : ' (Kín lịch)'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="bf-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={rescheduleModal.submitting}
                  onClick={() =>
                    setRescheduleModal({ open: false, booking: null, newDate: '', newSlotId: '', submitting: false })
                  }
                >
                  Giữ Lịch Cũ
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={rescheduleModal.submitting}
                >
                  {rescheduleModal.submitting ? 'Đang Cập Nhật...' : 'Xác Nhận Đổi Lịch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== CANCEL MODAL ==================== */}
      {cancelModal.open && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!cancelModal.submitting) {
              setCancelModal({ open: false, booking: null, phuongAn: 'voucher_100', submitting: false });
            }
          }}
        >
          <div
            className="modal-content bf-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bf-cancel-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="bf-modal-close"
              aria-label="Đóng hộp thoại hủy lịch"
              onClick={() =>
                setCancelModal({ open: false, booking: null, phuongAn: 'voucher_100', submitting: false })
              }
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>

            <h2 id="bf-cancel-title" className="bf-modal-title bf-modal-title--danger">
              Xác Nhận Hủy Lịch Đặt Chụp
            </h2>
            {cancelModal.booking?.trang_thai_don === 'cho_thanh_toan_coc' ? (
              <p className="bf-modal-desc">
                Đơn hàng <strong className="font-mono">#{cancelModal.booking?.ma_don}</strong> hiện
                chưa thanh toán đặt cọc. Hủy đơn sẽ giải phóng ngay khung giờ chụp này cho khách hàng
                khác và không phát sinh chi phí.
              </p>
            ) : (
              <p className="bf-modal-desc">
                Đơn hàng <strong className="font-mono">#{cancelModal.booking?.ma_don}</strong> · Khoản
                cọc: <strong className="tabular-nums">{formatVnd(cancelModal.booking?.tien_coc)}</strong>.
                Vui lòng chọn phương án xử lý tiền cọc theo chính sách hủy trước 48 giờ:
              </p>
            )}

            <form onSubmit={handleCancelSubmit}>
              {cancelModal.booking?.trang_thai_don !== 'cho_thanh_toan_coc' && (
                <div className="bf-choice-list" role="radiogroup" aria-label="Phương án hoàn/bảo lưu cọc">
                  <label
                    className={`bf-choice-card ${
                      cancelModal.phuongAn === 'voucher_100' ? 'is-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="cancel_option"
                      value="voucher_100"
                      checked={cancelModal.phuongAn === 'voucher_100'}
                      onChange={() => setCancelModal({ ...cancelModal, phuongAn: 'voucher_100' })}
                    />
                    <span>
                      <span className="bf-choice-title">
                        Nhận Voucher Bảo Lưu 100% Tiền Cọc (Khuyên dùng)
                      </span>
                      <span className="bf-choice-sub">
                        Cấp mã voucher nguyên giá trị cọc vào tài khoản ngay lập tức, thời hạn sử dụng 6 tháng cho mọi concept.
                      </span>
                    </span>
                  </label>

                  <label
                    className={`bf-choice-card ${
                      cancelModal.phuongAn === 'hoan_tien_50' ? 'is-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="cancel_option"
                      value="hoan_tien_50"
                      checked={cancelModal.phuongAn === 'hoan_tien_50'}
                      onChange={() => setCancelModal({ ...cancelModal, phuongAn: 'hoan_tien_50' })}
                    />
                    <span>
                      <span className="bf-choice-title">Hoàn Tiền 50% Khoản Đặt Cọc</span>
                      <span className="bf-choice-sub">
                        Bộ phận kế toán Studio sẽ liên hệ hoàn trả 50% tiền cọc qua tài khoản ngân hàng của bạn.
                      </span>
                    </span>
                  </label>
                </div>
              )}

              <div className="bf-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={cancelModal.submitting}
                  onClick={() =>
                    setCancelModal({ open: false, booking: null, phuongAn: 'voucher_100', submitting: false })
                  }
                >
                  Giữ Lại Lịch Hẹn
                </button>
                <button
                  type="submit"
                  className="btn-danger"
                  disabled={cancelModal.submitting}
                >
                  {cancelModal.submitting ? 'Đang Xử Lý...' : 'Đồng Ý Hủy Đơn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== PAY DEPOSIT MODAL (VNPAY ONLY) ==================== */}
      {payModal.open && payModal.booking && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!payModal.loading) {
              setPayModal({ open: false, booking: null, loading: false });
            }
          }}
        >
          <div
            className="modal-content bf-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bf-pay-vnpay-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="bf-modal-close"
              aria-label="Đóng hộp thoại thanh toán VNPay"
              disabled={payModal.loading}
              onClick={() => setPayModal({ open: false, booking: null, loading: false })}
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>

            <div style={{ marginBottom: 'var(--space-2)' }}>
              <span className="badge badge-sky">
                <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                Cổng thanh toán VNPay
              </span>
            </div>

            <h2 id="bf-pay-vnpay-title" className="bf-modal-title">
              Thanh Toán Đặt Cọc 30% Qua VNPay
            </h2>
            <p className="bf-modal-desc">
              Quý khách sẽ được chuyển hướng sang cổng thanh toán <strong>VNPay</strong> an toàn để
              hoàn tất tiền cọc giữ chỗ cho buổi chụp.
            </p>

            <div className="bf-ledger" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="bf-ledger-row">
                <span className="bf-ledger-label">Mã đơn đặt lịch</span>
                <div className="bf-ledger-val">
                  <span className="font-mono">{payModal.booking.ma_don}</span>
                  <button
                    type="button"
                    className="bf-copy-btn"
                    onClick={() => copyToClipboard(payModal.booking.ma_don, 'Mã đơn')}
                    aria-label="Sao chép mã đơn"
                  >
                    <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="bf-ledger-row">
                <span className="bf-ledger-label">Cổng thanh toán</span>
                <span className="bf-ledger-val">VNPay (VNPAY-QR / ATM / Quốc tế)</span>
              </div>

              <div className="bf-ledger-row">
                <span className="bf-ledger-label">Đơn vị thụ hưởng</span>
                <span className="bf-ledger-val font-mono">BO PHOTO STUDIO</span>
              </div>

              <div className="bf-ledger-row">
                <span className="bf-ledger-label">Nội dung thanh toán</span>
                <span className="bf-ledger-val font-mono">{payModal.booking.ma_don}</span>
              </div>

              <div className="bf-ledger-row">
                <span className="bf-ledger-label">Số tiền cọc (30%)</span>
                <span className="bf-ledger-amount">
                  {new Intl.NumberFormat('vi-VN').format(payModal.booking.tien_coc)} VNĐ
                </span>
              </div>
            </div>

            <div className="bf-modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPayModal({ open: false, booking: null, loading: false })}
                disabled={payModal.loading}
              >
                Đóng
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handlePayWithVNPay}
                disabled={payModal.loading}
              >
                <CreditCard size={16} strokeWidth={1.75} aria-hidden="true" />
                {payModal.loading ? 'Đang Chuyển Sang VNPay...' : 'Thanh Toán Qua VNPay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
