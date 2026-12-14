import React, { useState, useEffect } from 'react';
import { catalogApi, bookingApi, paymentApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Calendar,
  Clock,
  Sparkles,
  Check,
  CheckCircle2,
  AlertCircle,
  Copy,
  ArrowRight,
  ArrowLeft,
  Tag,
  ShieldCheck,
  User,
  Phone,
  Mail,
  CreditCard,
  MapPin,
  Image,
  Shirt,
  Plus,
  Minus,
  Info,
  Camera,
  Lock,
  X,
} from 'lucide-react';
import './booking-flow.css';

function toIsoDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const ADDON_UNIT_LABELS = {
  nguoi: 'người',
  lan: 'lần',
  tam: 'tấm',
  bo: 'bộ',
  gio: 'giờ',
  buoi: 'buổi',
  goi: 'gói',
};

function formatAddonUnit(unit) {
  if (!unit) return 'lần';
  const key = String(unit).trim().toLowerCase();
  return ADDON_UNIT_LABELS[key] || unit;
}

function formatReadableViDate(isoStr) {
  if (!isoStr) return 'Chưa chọn ngày';
  const parts = isoStr.split('-').map(Number);
  if (parts.length !== 3) return isoStr;
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(dateObj.getTime())) return isoStr;
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dateObj);
}

function getNextDayOfWeekIso(targetDay) {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  const currentDay = base.getDay();
  let diff = (targetDay - currentDay + 7) % 7;
  if (diff === 0) diff = 7;
  base.setDate(base.getDate() + diff);
  return toIsoDate(base);
}

function buildDatePresets() {
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const nextWeekDate = new Date();
  nextWeekDate.setDate(nextWeekDate.getDate() + 7);
  return {
    tomorrowStr: toIsoDate(tomorrowDate),
    nextWeekStr: toIsoDate(nextWeekDate),
    nextSatStr: getNextDayOfWeekIso(6),
    nextSunStr: getNextDayOfWeekIso(0),
  };
}

function formatVnd(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(amount || 0))} đ`;
}

export default function BookingView({
  initialConcept,
  setActiveView,
  onBookingSuccess,
}) {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1); // 1: Concept & Package -> 2: Date & Slot -> 3: Customer Info -> 4: VNPay Deposit
  const [loading, setLoading] = useState(false);
  const [vnpayLoading, setVnpayLoading] = useState(false);

  // Master catalog data
  const [concepts, setConcepts] = useState([]);
  const [packages, setPackages] = useState([]);
  const [addons, setAddons] = useState([]);
  const [, setTimeSlots] = useState([]);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all');

  // Selections
  const [selectedConcept, setSelectedConcept] = useState(initialConcept || null);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState({}); // { [addonId]: quantity }

  // Date & Slot (lazily initialized once for render purity)
  const [datePresets] = useState(buildDatePresets);
  const { tomorrowStr, nextWeekStr, nextSatStr, nextSunStr } = datePresets;

  const [ngayChup, setNgayChup] = useState(() => buildDatePresets().tomorrowStr);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [availabilityList, setAvailabilityList] = useState([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);

  // Customer info edits (falls back cleanly to logged-in user fields without cascading effects)
  const [customerEdits, setCustomerEdits] = useState({
    ho_ten: null,
    so_dien_thoai: null,
    email: null,
    ghi_chu_khach_hang: '',
  });
  const customerInfo = {
    ho_ten: customerEdits.ho_ten ?? user?.ho_ten ?? '',
    so_dien_thoai: customerEdits.so_dien_thoai ?? user?.so_dien_thoai ?? '',
    email: customerEdits.email ?? user?.email ?? '',
    ghi_chu_khach_hang: customerEdits.ghi_chu_khach_hang,
  };
  const [fieldErrors, setFieldErrors] = useState({});
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherDiscount, setVoucherDiscount] = useState(0);

  // Price calculation
  const [pricingSummary, setPricingSummary] = useState({
    gia_goi: 0,
    tong_tien_dich_vu_them: 0,
    tien_giam_voucher: 0,
    tong_tien: 0,
    tien_coc: 0,
    tien_con_lai: 0,
  });

  // Created booking & VNPay Payment
  const [createdBooking, setCreatedBooking] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [isDepositPaid, setIsDepositPaid] = useState(false);

  // Step navigation helper with smooth scroll
  const goToStep = (nextStep) => {
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load initial catalog in parallel
  useEffect(() => {
    async function loadCatalog() {
      try {
        const [conceptsRes, pkgsRes, addonsRes, slotsRes] = await Promise.all([
          catalogApi.getConcepts(),
          catalogApi.getPackages(),
          catalogApi.getAddons(),
          catalogApi.getTimeSlots(),
        ]);

        if (conceptsRes.success) setConcepts(conceptsRes.data);
        if (pkgsRes.success) {
          setPackages(pkgsRes.data);
          const standardPkg = pkgsRes.data.find((p) => p.ma_goi === 'standard') || pkgsRes.data[0];
          setSelectedPackage(standardPkg);
        }
        if (addonsRes.success) setAddons(addonsRes.data);
        if (slotsRes.success) setTimeSlots(slotsRes.data);

        if (initialConcept) {
          setSelectedConcept(initialConcept);
        } else if (conceptsRes.success && conceptsRes.data.length > 0) {
          setSelectedConcept(conceptsRes.data[0]);
        }
      } catch (err) {
        console.error('Lỗi tải dữ liệu đặt lịch:', err);
      }
    }
    loadCatalog();
  }, [initialConcept]);

  // Check real-time availability for selected concept & shoot date
  useEffect(() => {
    async function checkSlots() {
      if (!selectedConcept || !ngayChup) return;
      setLoadingAvailability(true);
      try {
        const res = await bookingApi.checkAvailability(ngayChup, selectedConcept.id);
        if (res.success && res.data) {
          const slots = res.data.slots || (Array.isArray(res.data) ? res.data : []);
          setAvailabilityList(slots);
        }
      } catch (err) {
        console.warn('Lỗi kiểm tra ca trống:', err.message);
        setAvailabilityList([]);
      } finally {
        setLoadingAvailability(false);
      }
    }

    if (step >= 2) {
      checkSlots();
    }
  }, [ngayChup, selectedConcept, step]);

  // Calculate price & 30% deposit in real time
  useEffect(() => {
    async function calcPrice() {
      if (!selectedPackage) return;

      const formattedAddons = Object.entries(selectedAddons)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({
          dich_vu_cong_them_id: Number(id),
          so_luong: qty,
        }));

      try {
        const res = await bookingApi.calculatePrice({
          goi_dich_vu_id: selectedPackage.id,
          dich_vu_them: formattedAddons,
          ma_voucher: voucherCode || undefined,
        });

        if (res.success && res.data) {
          setPricingSummary(res.data);
          setVoucherDiscount(res.data.tien_giam_voucher || 0);
        }
      } catch {
        const basePrice = selectedPackage.gia_co_ban || 0;
        let addonsTotal = 0;
        addons.forEach((a) => {
          if (selectedAddons[a.id]) {
            addonsTotal += a.gia * selectedAddons[a.id];
          }
        });
        const total = Math.max(0, basePrice + addonsTotal - voucherDiscount);
        const deposit = Math.round(total * 0.3);
        setPricingSummary({
          gia_goi: basePrice,
          tong_tien_dich_vu_them: addonsTotal,
          tien_giam_voucher: voucherDiscount,
          tong_tien: total,
          tien_coc: deposit,
          tien_con_lai: total - deposit,
        });
      }
    }

    calcPrice();
  }, [selectedPackage, selectedAddons, voucherCode, voucherDiscount, addons]);

  // Forgiving inline field validation (clears immediately once corrected)
  const validateSingleField = (fieldName, rawValue) => {
    const val = String(rawValue || '').trim();
    if (!val) return '';

    if (fieldName === 'so_dien_thoai') {
      const normalizedDigits = val.replace(/[\s().+-]/g, '');
      if (!/^\d{9,12}$/.test(normalizedDigits)) {
        return 'Số điện thoại cần gồm 9–11 chữ số (ví dụ: 0912 345 678).';
      }
    }

    if (fieldName === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        return 'Vui lòng nhập đúng định dạng email (ví dụ: ten@domain.com).';
      }
    }

    return '';
  };

  const handleCustomerFieldChange = (field, value) => {
    setCustomerEdits((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      const nextErr = validateSingleField(field, value);
      if (!nextErr) {
        setFieldErrors((prev) => {
          const copy = { ...prev };
          delete copy[field];
          return copy;
        });
      }
    }
  };

  const handleCustomerFieldBlur = (field) => {
    const err = validateSingleField(field, customerInfo[field]);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  // Addon quantity toggle
  const handleAddonQty = (addonId, delta) => {
    setSelectedAddons((prev) => {
      const current = prev[addonId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[addonId];
        return copy;
      }
      return { ...prev, [addonId]: next };
    });
  };

  // Apply Voucher
  const handleApplyVoucher = async () => {
    const trimmed = voucherCode.trim();
    if (!trimmed) {
      showToast('Vui lòng nhập mã voucher trước khi áp dụng', 'warning');
      return;
    }
    if (!selectedPackage) return;

    setLoading(true);
    try {
      const formattedAddons = Object.entries(selectedAddons)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({
          dich_vu_cong_them_id: Number(id),
          so_luong: qty,
        }));

      const res = await bookingApi.calculatePrice({
        goi_dich_vu_id: selectedPackage.id,
        dich_vu_them: formattedAddons,
        ma_voucher: trimmed,
      });

      if (res.success && res.data) {
        if (res.data.tien_giam_voucher > 0) {
          showToast(
            `Áp dụng thành công! Giảm ${new Intl.NumberFormat('vi-VN').format(res.data.tien_giam_voucher)} đ`,
            'success'
          );
          setPricingSummary(res.data);
          setVoucherDiscount(res.data.tien_giam_voucher);
        } else {
          showToast('Mã voucher hợp lệ nhưng chưa đủ điều kiện giảm cho gói này', 'info');
        }
      }
    } catch (err) {
      showToast(err.message || 'Mã voucher không hợp lệ hoặc đã hết hạn', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleClearVoucher = () => {
    setVoucherCode('');
    setVoucherDiscount(0);
  };

  // Submit booking order to backend
  const handleCreateBooking = async () => {
    if (!user) {
      showToast('Vui lòng đăng nhập để hệ thống lưu đơn đặt lịch vào tài khoản của bạn', 'info');
      openAuthModal('login');
      return;
    }

    if (!selectedConcept || !selectedPackage || !selectedSlot || !ngayChup) {
      showToast('Vui lòng chọn đầy đủ Concept, Gói chụp, Ngày và Khung giờ chụp', 'warning');
      return;
    }

    const phoneErr = validateSingleField('so_dien_thoai', customerInfo.so_dien_thoai);
    const emailErr = validateSingleField('email', customerInfo.email);
    if (phoneErr || emailErr) {
      setFieldErrors({
        ...(phoneErr ? { so_dien_thoai: phoneErr } : {}),
        ...(emailErr ? { email: emailErr } : {}),
      });
      showToast('Vui lòng kiểm tra lại định dạng thông tin liên hệ', 'warning');
      return;
    }

    setLoading(true);
    try {
      const formattedAddons = Object.entries(selectedAddons)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({
          dich_vu_cong_them_id: Number(id),
          so_luong: qty,
        }));

      const payload = {
        concept_id: selectedConcept.id,
        goi_dich_vu_id: selectedPackage.id,
        khung_gio_id: selectedSlot.khung_gio_id || selectedSlot.id,
        ngay_chup: ngayChup,
        dich_vu_them: formattedAddons,
        ma_voucher: voucherCode.trim() || undefined,
        ghi_chu_khach_hang: customerInfo.ghi_chu_khach_hang.trim() || undefined,
      };

      const res = await bookingApi.createBooking(payload);

      if (res.success && res.data) {
        const bookingData = res.data.booking || res.data.don_dat_lich || res.data;
        setCreatedBooking(bookingData);
        setPaymentInfo(res.data.thong_tin_thanh_toan || res.data.thong_tin_chuyen_khoan || null);
        if (bookingData?.trang_thai_don === 'da_coc') {
          setIsDepositPaid(true);
        }
        if (onBookingSuccess) {
          onBookingSuccess(bookingData);
        }
        showToast('Tạo đơn đặt lịch thành công! Vui lòng thanh toán cọc 30% qua VNPay để giữ chỗ.', 'success');
        goToStep(4);
      }
    } catch (err) {
      showToast(err.message || 'Không thể tạo đơn đặt lịch. Vui lòng thử lại.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Pay 30% deposit via VNPay only
  const handlePayWithVNPay = async () => {
    let targetBooking = createdBooking;

    if (!targetBooking?.id && (paymentInfo?.ma_don || paymentInfo?.noi_dung_thanh_toan)) {
      const code = paymentInfo.ma_don || paymentInfo.noi_dung_thanh_toan;
      try {
        const myRes = await bookingApi.getMyBookings();
        if (myRes.success && Array.isArray(myRes.data)) {
          const found = myRes.data.find((b) => b.ma_don === code);
          if (found) {
            targetBooking = found;
            setCreatedBooking(found);
          }
        }
      } catch (e) {
        console.warn('Lỗi tra cứu đơn:', e);
      }
    }

    if (!targetBooking?.id) {
      showToast('Chưa tìm thấy mã đơn đặt lịch để thanh toán VNPay', 'warning');
      return;
    }

    setVnpayLoading(true);
    try {
      const res = await paymentApi.createVNPayUrl(targetBooking.id);
      if (res.success && res.data?.payment_url) {
        window.location.href = res.data.payment_url;
      } else {
        showToast('Không thể khởi tạo liên kết thanh toán VNPay', 'error');
        setVnpayLoading(false);
      }
    } catch (err) {
      showToast(err.message || 'Lỗi khởi tạo thanh toán VNPay', 'error');
      setVnpayLoading(false);
    }
  };

  const copyToClipboard = (text, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast(`Đã sao chép ${label}!`, 'info');
  };

  // Derived UI collections
  const categoryNames = Array.from(
    new Set(concepts.map((c) => c.danh_muc_dich_vu?.ten_danh_muc).filter(Boolean))
  );
  const filteredConcepts =
    activeCategoryFilter === 'all'
      ? concepts
      : concepts.filter((c) => c.danh_muc_dich_vu?.ten_danh_muc === activeCategoryFilter);

  const selectedAddonEntries = addons
    .filter((a) => (selectedAddons[a.id] || 0) > 0)
    .map((a) => ({
      ...a,
      qty: selectedAddons[a.id],
      lineTotal: a.gia * selectedAddons[a.id],
    }));

  const safeSlots = Array.isArray(availabilityList) ? availabilityList : [];
  const availableSlotsCount = safeSlots.filter((s) => s.kha_dung).length;

  const stepsMeta = [
    { num: 1, kicker: 'Bước 01', label: 'Concept & Gói Chụp' },
    { num: 2, kicker: 'Bước 02', label: 'Ngày & Ca Trống' },
    { num: 3, kicker: 'Bước 03', label: 'Thông Tin & Ưu Đãi' },
    { num: 4, kicker: 'Bước 04', label: 'Đặt Cọc VNPay (30%)' },
  ];

  const bookingCode = createdBooking?.ma_don || paymentInfo?.ma_don || '';

  return (
    <div className="container bf-page">
      {/* EDITORIAL PAGE HEADER */}
      <header className="bf-header">
        <div className="studio-eyebrow">
          <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
          Đặt Lịch Chụp Trực Tuyến · Bơ Photo Studio
        </div>
        <h1 className="bf-title">Khởi Tạo Buổi Chụp Của Riêng Bạn</h1>
        <p className="bf-subtitle">
          Chọn bối cảnh, gói dịch vụ, kiểm tra phòng và nhiếp ảnh gia còn trống theo thời gian thực,
          sau đó giữ lịch tức thì với khoản đặt cọc 30% qua cổng VNPay.
        </p>
      </header>

      {/* 4-STEP PROGRESS RAIL */}
      <nav className="bf-stepper-nav" aria-label="Các bước đặt lịch chụp">
        <ol className="bf-stepper">
          {stepsMeta.map((item) => {
            const isActive = step === item.num;
            const isCompleted = step > item.num;
            const canNavigateBack = step < 4 && item.num < step;

            return (
              <li
                key={item.num}
                className={`bf-step-item ${isActive ? 'is-active' : ''} ${isCompleted ? 'is-completed' : ''}`}
              >
                <button
                  type="button"
                  className="bf-step-trigger"
                  disabled={!canNavigateBack}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => {
                    if (canNavigateBack) goToStep(item.num);
                  }}
                >
                  <span className="bf-step-index" aria-hidden="true">
                    {isCompleted ? <Check size={14} strokeWidth={2.25} /> : `0${item.num}`}
                  </span>
                  <span className="bf-step-text">
                    <span className="bf-step-kicker">{item.kicker}</span>
                    <span className="bf-step-name">{item.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* STEPS 1 - 3: TWO-COLUMN WORKSPACE WITH STICKY LIVE FOLIO */}
      {step < 4 && (
        <div className="bf-workspace">
          <div className="bf-main-col">
            {/* ==================== STEP 1 ==================== */}
            {step === 1 && (
              <>
                <section className="bf-panel" aria-labelledby="bf-step-1-1">
                  <div className="bf-panel-head">
                    <div className="bf-panel-title-group">
                      <span className="bf-panel-step-tag">Mục 01 / 03</span>
                      <h2 id="bf-step-1-1" className="bf-panel-title">
                        Chọn Concept & Bối Cảnh Phòng Chụp
                      </h2>
                      <p className="bf-panel-desc">
                        Mỗi concept gắn liền với một phòng studio chuyên biệt và hệ thống ánh sáng thiết kế riêng.
                      </p>
                    </div>
                  </div>

                  {categoryNames.length > 1 && (
                    <div className="bf-chip-row" role="group" aria-label="Lọc concept theo danh mục">
                      <button
                        type="button"
                        className={`bf-chip ${activeCategoryFilter === 'all' ? 'is-active' : ''}`}
                        aria-pressed={activeCategoryFilter === 'all'}
                        onClick={() => setActiveCategoryFilter('all')}
                      >
                        Tất cả
                        <span className="bf-chip-count">{concepts.length}</span>
                      </button>
                      {categoryNames.map((cat) => {
                        const count = concepts.filter(
                          (c) => c.danh_muc_dich_vu?.ten_danh_muc === cat
                        ).length;
                        const active = activeCategoryFilter === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            className={`bf-chip ${active ? 'is-active' : ''}`}
                            aria-pressed={active}
                            onClick={() => setActiveCategoryFilter(cat)}
                          >
                            {cat}
                            <span className="bf-chip-count">{count}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="bf-concepts-grid">
                    {filteredConcepts.map((concept) => {
                      const isSelected = selectedConcept?.id === concept.id;
                      const roomLabel = concept.phong_chup?.ten_phong
                        ? concept.phong_chup.ten_phong.split(' - ')[0]
                        : null;

                      return (
                        <button
                          key={concept.id}
                          type="button"
                          className={`bf-concept-card ${isSelected ? 'is-selected' : ''}`}
                          aria-pressed={isSelected}
                          onClick={() => {
                            if (selectedConcept?.id !== concept.id) {
                              setSelectedConcept(concept);
                              setSelectedSlot(null);
                            }
                          }}
                        >
                          <div className="bf-concept-media">
                            <img
                              src={concept.hinh_dai_dien}
                              alt={concept.ten_concept}
                              loading="lazy"
                            />
                            {isSelected && (
                              <span className="bf-concept-check" aria-hidden="true">
                                <Check size={15} strokeWidth={2.25} />
                              </span>
                            )}
                          </div>
                          <div className="bf-concept-body">
                            {concept.danh_muc_dich_vu?.ten_danh_muc && (
                              <span className="bf-concept-cat">
                                {concept.danh_muc_dich_vu.ten_danh_muc}
                              </span>
                            )}
                            <span className="bf-concept-name">{concept.ten_concept}</span>
                            {roomLabel && (
                              <span className="bf-concept-room">
                                <MapPin size={13} strokeWidth={1.75} aria-hidden="true" />
                                {roomLabel}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="bf-panel" aria-labelledby="bf-step-1-2">
                  <div className="bf-panel-head">
                    <div className="bf-panel-title-group">
                      <span className="bf-panel-step-tag">Mục 02 / 03</span>
                      <h2 id="bf-step-1-2" className="bf-panel-title">
                        Chọn Gói Quy Mô Buổi Chụp
                      </h2>
                      <p className="bf-panel-desc">
                        Tất cả các gói đều bao gồm hướng dẫn tạo dáng 1-1 và setup ánh sáng chuyên nghiệp theo concept.
                      </p>
                    </div>
                  </div>

                  <div className="bf-packages-grid">
                    {packages.map((pkg) => {
                      const isSelected = selectedPackage?.id === pkg.id;
                      const isPopular = pkg.ma_goi === 'standard';

                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          className={`bf-pkg-card ${isSelected ? 'is-selected' : ''}`}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedPackage(pkg)}
                        >
                          <div className="bf-pkg-top">
                            <span className="bf-pkg-name">{pkg.ten_goi}</span>
                            {isPopular && <span className="badge badge-gold">Phổ biến</span>}
                          </div>
                          <div className="bf-pkg-price tabular-nums">
                            {formatVnd(pkg.gia_co_ban)}
                          </div>
                          <ul className="bf-pkg-specs">
                            <li>
                              <Clock size={15} strokeWidth={1.75} aria-hidden="true" />
                              <span>Thời lượng chụp: {pkg.thoi_luong_phut} phút</span>
                            </li>
                            <li>
                              <Image size={15} strokeWidth={1.75} aria-hidden="true" />
                              <span>Chỉnh sửa hậu kỳ: {pkg.so_anh_chinh_sua} ảnh</span>
                            </li>
                            <li>
                              <Shirt size={15} strokeWidth={1.75} aria-hidden="true" />
                              <span>Tối đa: {pkg.so_trang_phuc_toi_da} bộ trang phục</span>
                            </li>
                          </ul>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="bf-panel" aria-labelledby="bf-step-1-3">
                  <div className="bf-panel-head">
                    <div className="bf-panel-title-group">
                      <span className="bf-panel-step-tag">Mục 03 / 03 · Tùy Chọn</span>
                      <h2 id="bf-step-1-3" className="bf-panel-title">
                        Dịch Vụ Cộng Thêm Tại Studio
                      </h2>
                      <p className="bf-panel-desc">
                        Thêm trang điểm chuyên nghiệp, giao toàn bộ file gốc hoặc in photobook lưu niệm.
                      </p>
                    </div>
                  </div>

                  <div className="bf-addons-list">
                    {addons.map((addon) => {
                      const qty = selectedAddons[addon.id] || 0;
                      return (
                        <div
                          key={addon.id}
                          className={`bf-addon-row ${qty > 0 ? 'is-active' : ''}`}
                        >
                          <div className="bf-addon-info">
                            <div className="bf-addon-title">{addon.ten_dich_vu}</div>
                            {addon.mo_ta && <p className="bf-addon-desc">{addon.mo_ta}</p>}
                            <div className="bf-addon-price">
                              +{formatVnd(addon.gia)} / {formatAddonUnit(addon.don_vi_tinh)}
                            </div>
                          </div>

                          <div className="bf-qty-control" role="group" aria-label={addon.ten_dich_vu}>
                            <button
                              type="button"
                              className="bf-qty-btn"
                              onClick={() => handleAddonQty(addon.id, -1)}
                              disabled={qty === 0}
                              aria-label={`Giảm ${addon.ten_dich_vu}`}
                            >
                              <Minus size={16} strokeWidth={2} aria-hidden="true" />
                            </button>
                            <span className="bf-qty-val" aria-live="polite">
                              {qty}
                            </span>
                            <button
                              type="button"
                              className="bf-qty-btn"
                              onClick={() => handleAddonQty(addon.id, 1)}
                              aria-label={`Thêm ${addon.ten_dich_vu}`}
                            >
                              <Plus size={16} strokeWidth={2} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <div className="bf-step-actions">
                  <span />
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={!selectedConcept || !selectedPackage}
                    onClick={() => goToStep(2)}
                  >
                    Tiếp Tục Chọn Ngày & Ca Chụp
                    <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </>
            )}

            {/* ==================== STEP 2 ==================== */}
            {step === 2 && (
              <>
                <section className="bf-panel" aria-labelledby="bf-step-2-1">
                  <div className="bf-panel-head">
                    <div className="bf-panel-title-group">
                      <span className="bf-panel-step-tag">Bước 02 · Lịch Phòng & Nhiếp Ảnh Gia</span>
                      <h2 id="bf-step-2-1" className="bf-panel-title">
                        Chọn Ngày Chụp Mong Muốn
                      </h2>
                      <p className="bf-panel-desc">
                        Đang xem lịch cho concept <strong>{selectedConcept?.ten_concept}</strong> —{' '}
                        <span className="tabular-nums">{formatReadableViDate(ngayChup)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="bf-date-controls">
                    <div className="bf-date-field">
                      <label htmlFor="bf-shoot-date" className="bf-field-label">
                        Ngày chụp dự kiến
                      </label>
                      <input
                        id="bf-shoot-date"
                        type="date"
                        min={tomorrowStr}
                        value={ngayChup}
                        onChange={(e) => {
                          setNgayChup(e.target.value);
                          setSelectedSlot(null);
                        }}
                        className="bf-date-input"
                      />
                    </div>

                    <div className="bf-quick-dates" role="group" aria-label="Chọn nhanh ngày chụp">
                      {[
                        { label: 'Ngày mai', iso: tomorrowStr },
                        { label: 'Thứ Bảy tới', iso: nextSatStr },
                        { label: 'Chủ Nhật tới', iso: nextSunStr },
                        { label: '+7 ngày', iso: nextWeekStr },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          className={`bf-chip ${ngayChup === preset.iso ? 'is-active' : ''}`}
                          aria-pressed={ngayChup === preset.iso}
                          onClick={() => {
                            setNgayChup(preset.iso);
                            setSelectedSlot(null);
                          }}
                        >
                          <Calendar size={14} strokeWidth={1.75} aria-hidden="true" />
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bf-date-callout">
                    <Info size={17} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      Hệ thống đối chiếu đồng thời lịch phòng chụp của concept{' '}
                      <strong>{selectedConcept?.ten_concept}</strong> và số nhiếp ảnh gia trực ca
                      để đảm bảo mỗi khung giờ chỉ phục vụ riêng một ekip khách hàng.
                    </span>
                  </div>
                </section>

                <section className="bf-panel" aria-labelledby="bf-step-2-2">
                  <div className="bf-panel-head">
                    <div className="bf-panel-title-group">
                      <span className="bf-panel-step-tag">Khung Giờ Hoạt Động 08:30 – 21:00</span>
                      <h2 id="bf-step-2-2" className="bf-panel-title">
                        Chọn Ca Chụp Còn Trống
                      </h2>
                    </div>

                    {!loadingAvailability && safeSlots.length > 0 && (
                      <span className="badge badge-brand" role="status" aria-live="polite">
                        Còn {availableSlotsCount} / {safeSlots.length} ca trống
                      </span>
                    )}
                  </div>

                  {loadingAvailability ? (
                    <div className="bf-loading-state" role="status" aria-live="polite">
                      <div className="bf-spinner" aria-hidden="true" />
                      <p>Đang kiểm tra lịch trống phòng studio và nhiếp ảnh gia...</p>
                    </div>
                  ) : safeSlots.length === 0 ? (
                    <div className="bf-date-callout">
                      <AlertCircle size={17} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        Không tìm thấy dữ liệu ca chụp cho ngày này. Vui lòng thử chọn ngày khác.
                      </span>
                    </div>
                  ) : (
                    <div className="bf-slots-grid">
                      {safeSlots.map((slot) => {
                        const isAvailable = Boolean(slot.kha_dung);
                        const isSelected = selectedSlot?.khung_gio_id === slot.khung_gio_id;

                        return (
                          <button
                            key={slot.khung_gio_id}
                            type="button"
                            disabled={!isAvailable}
                            aria-pressed={isSelected}
                            className={`bf-slot-card ${
                              isAvailable ? 'is-available' : 'is-unavailable'
                            } ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => {
                              if (isAvailable) setSelectedSlot(slot);
                            }}
                          >
                            <div className="bf-slot-top">
                              <span className="bf-slot-shift">{slot.ca_chup}</span>
                              {isAvailable ? (
                                <span className="badge badge-emerald">
                                  <CheckCircle2 size={12} strokeWidth={2} aria-hidden="true" />
                                  Còn trống
                                </span>
                              ) : (
                                <span className="badge badge-rose">
                                  <Lock size={12} strokeWidth={2} aria-hidden="true" />
                                  Kín lịch
                                </span>
                              )}
                            </div>

                            <div className="bf-slot-time">
                              {slot.gio_bat_dau?.slice(0, 5)} – {slot.gio_ket_thuc?.slice(0, 5)}
                            </div>

                            {isAvailable ? (
                              <div className="bf-slot-meta">
                                <Camera size={14} strokeWidth={1.75} aria-hidden="true" />
                                <span>
                                  {slot.so_tho_ranh !== undefined
                                    ? `${slot.so_tho_ranh} nhiếp ảnh gia sẵn sàng`
                                    : 'Sẵn sàng đón khách'}
                                </span>
                              </div>
                            ) : (
                              <div className="bf-slot-reason">
                                <AlertCircle size={14} strokeWidth={1.75} aria-hidden="true" />
                                <span>{slot.ly_do_het_cho || 'Đã có lịch đặt trước'}</span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>

                <div className="bf-step-actions">
                  <button type="button" className="btn-secondary" onClick={() => goToStep(1)}>
                    <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                    Quay Lại Concept & Gói
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={!selectedSlot}
                    onClick={() => goToStep(3)}
                  >
                    Tiếp Tục Thông Tin Liên Hệ
                    <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </>
            )}

            {/* ==================== STEP 3 ==================== */}
            {step === 3 && (
              <>
                <section className="bf-panel" aria-labelledby="bf-step-3-1">
                  <div className="bf-panel-head">
                    <div className="bf-panel-title-group">
                      <span className="bf-panel-step-tag">Bước 03 · Hồ Sơ Buổi Chụp</span>
                      <h2 id="bf-step-3-1" className="bf-panel-title">
                        Thông Tin Khách Hàng & Ghi Chú Ekip
                      </h2>
                      <p className="bf-panel-desc">
                        Studio sử dụng thông tin này để gửi xác nhận lịch chụp và liên hệ nhắc lịch trước buổi chụp.
                      </p>
                    </div>
                  </div>

                  {!user && (
                    <div className="bf-auth-banner" role="region" aria-label="Yêu cầu đăng nhập">
                      <div className="bf-auth-banner-copy">
                        <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          Bạn cần đăng nhập tài khoản để lưu lịch hẹn, thanh toán cọc VNPay và quản lý đơn đặt lịch.
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-outline-gold btn-sm"
                        onClick={() => openAuthModal('login')}
                      >
                        Đăng Nhập / Đăng Ký
                      </button>
                    </div>
                  )}

                  <div className="bf-form-grid">
                    <div className="form-group">
                      <label htmlFor="bf-customer-name">
                        Họ và tên khách hàng
                        <span className="bf-required" aria-hidden="true">*</span>
                      </label>
                      <div className="input-with-icon">
                        <User size={17} strokeWidth={1.75} className="input-icon" aria-hidden="true" />
                        <input
                          id="bf-customer-name"
                          type="text"
                          autoComplete="name"
                          placeholder="Ví dụ: Nguyễn Minh Anh"
                          value={customerInfo.ho_ten}
                          onChange={(e) => handleCustomerFieldChange('ho_ten', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="bf-customer-phone">
                        Số điện thoại liên hệ
                        <span className="bf-required" aria-hidden="true">*</span>
                      </label>
                      <div className="input-with-icon">
                        <Phone size={17} strokeWidth={1.75} className="input-icon" aria-hidden="true" />
                        <input
                          id="bf-customer-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder="0912 345 678"
                          value={customerInfo.so_dien_thoai}
                          aria-invalid={Boolean(fieldErrors.so_dien_thoai)}
                          aria-describedby={
                            fieldErrors.so_dien_thoai ? 'bf-phone-error' : 'bf-phone-hint'
                          }
                          className={fieldErrors.so_dien_thoai ? 'bf-input-invalid' : ''}
                          onChange={(e) =>
                            handleCustomerFieldChange('so_dien_thoai', e.target.value)
                          }
                          onBlur={() => handleCustomerFieldBlur('so_dien_thoai')}
                        />
                      </div>
                      {fieldErrors.so_dien_thoai ? (
                        <p id="bf-phone-error" className="bf-field-error" role="alert">
                          <AlertCircle size={14} strokeWidth={1.75} aria-hidden="true" />
                          {fieldErrors.so_dien_thoai}
                        </p>
                      ) : (
                        <p id="bf-phone-hint" className="bf-field-hint">
                          Nhận thông báo xác nhận và nhắc lịch trước buổi chụp.
                        </p>
                      )}
                    </div>

                    <div className="form-group bf-form-full">
                      <label htmlFor="bf-customer-email">
                        Địa chỉ Email
                        <span className="bf-required" aria-hidden="true">*</span>
                      </label>
                      <div className="input-with-icon">
                        <Mail size={17} strokeWidth={1.75} className="input-icon" aria-hidden="true" />
                        <input
                          id="bf-customer-email"
                          type="email"
                          autoComplete="email"
                          placeholder="minhanh@example.com"
                          value={customerInfo.email}
                          aria-invalid={Boolean(fieldErrors.email)}
                          aria-describedby={fieldErrors.email ? 'bf-email-error' : undefined}
                          className={fieldErrors.email ? 'bf-input-invalid' : ''}
                          onChange={(e) => handleCustomerFieldChange('email', e.target.value)}
                          onBlur={() => handleCustomerFieldBlur('email')}
                        />
                      </div>
                      {fieldErrors.email && (
                        <p id="bf-email-error" className="bf-field-error" role="alert">
                          <AlertCircle size={14} strokeWidth={1.75} aria-hidden="true" />
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    <div className="form-group bf-form-full" style={{ marginBottom: 0 }}>
                      <label htmlFor="bf-customer-note">
                        Ghi chú gửi ekip & stylist (tùy chọn)
                      </label>
                      <textarea
                        id="bf-customer-note"
                        className="form-control form-control-no-icon"
                        rows={3}
                        placeholder="Ví dụ: Mong muốn tone makeup trong trẻo tự nhiên, chuẩn bị sẵn hoa tươi hoặc đi cùng thú cưng..."
                        value={customerInfo.ghi_chu_khach_hang}
                        onChange={(e) =>
                          handleCustomerFieldChange('ghi_chu_khach_hang', e.target.value)
                        }
                      />
                    </div>
                  </div>

                  {/* VOUCHER BOX */}
                  <div className="bf-voucher-box">
                    <label htmlFor="bf-voucher-code" className="bf-field-label">
                      <Tag
                        size={14}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        style={{ verticalAlign: '-2px', marginRight: '6px' }}
                      />
                      Mã Voucher Ưu Đãi hoặc Bảo Lưu Cọc
                    </label>
                    <div className="bf-voucher-row">
                      <input
                        id="bf-voucher-code"
                        type="text"
                        className="bf-voucher-input"
                        placeholder="NHẬP MÃ (VD: STUDIO50K, BAOLUU...)"
                        value={voucherCode}
                        onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={handleApplyVoucher}
                        disabled={loading}
                      >
                        Áp Dụng Mã
                      </button>
                    </div>

                    {voucherDiscount > 0 && (
                      <div className="bf-voucher-applied" role="status">
                        <span>
                          <CheckCircle2
                            size={15}
                            strokeWidth={2}
                            aria-hidden="true"
                            style={{ verticalAlign: '-3px', marginRight: '6px' }}
                          />
                          Đã áp dụng giảm <strong>{formatVnd(voucherDiscount)}</strong>
                        </span>
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          style={{ minHeight: '44px' }}
                          onClick={handleClearVoucher}
                          aria-label="Gỡ mã voucher"
                        >
                          <X size={14} strokeWidth={1.75} aria-hidden="true" /> Gỡ mã
                        </button>
                      </div>
                    )}
                  </div>
                </section>

                <div className="bf-step-actions">
                  <button type="button" className="btn-secondary" onClick={() => goToStep(2)}>
                    <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                    Quay Lại Chọn Ca
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleCreateBooking}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-inline" aria-hidden="true" />
                        Đang Khởi Tạo Đơn...
                      </>
                    ) : (
                      <>
                        Xác Nhận & Đặt Cọc 30% Qua VNPay
                        <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* STICKY LIVE STUDIO FOLIO SUMMARY */}
          <aside className="bf-aside-col" aria-label="Tóm tắt chi phí đặt lịch">
            <div className="bf-folio-card">
              <div className="bf-folio-head">
                <h2 className="bf-folio-title">Phiếu Đặt Lịch</h2>
                <span className="bf-folio-step tabular-nums">BƯỚC 0{step}/04</span>
              </div>

              {selectedConcept && (
                <div className="bf-folio-concept">
                  {selectedConcept.hinh_dai_dien && (
                    <img
                      src={selectedConcept.hinh_dai_dien}
                      alt={selectedConcept.ten_concept}
                      className="bf-folio-thumb"
                    />
                  )}
                  <div className="bf-folio-concept-meta">
                    <div className="bf-folio-concept-cat">
                      {selectedConcept.danh_muc_dich_vu?.ten_danh_muc || 'Concept Studio'}
                    </div>
                    <div className="bf-folio-concept-name">{selectedConcept.ten_concept}</div>
                  </div>
                </div>
              )}

              <div className="bf-folio-rows">
                <div className="bf-folio-row">
                  <span>Gói dịch vụ</span>
                  <span className="bf-folio-val">{selectedPackage?.ten_goi || '—'}</span>
                </div>
                <div className="bf-folio-row">
                  <span>Ngày chụp</span>
                  <span className="bf-folio-val">{ngayChup || '—'}</span>
                </div>
                <div className="bf-folio-row">
                  <span>Khung giờ</span>
                  <span className="bf-folio-val">
                    {selectedSlot
                      ? `${selectedSlot.ca_chup} (${selectedSlot.gio_bat_dau?.slice(0, 5)} – ${selectedSlot.gio_ket_thuc?.slice(0, 5)})`
                      : 'Chọn ở Bước 02'}
                  </span>
                </div>

                {selectedAddonEntries.length > 0 && (
                  <>
                    <div className="bf-folio-divider" />
                    {selectedAddonEntries.map((item) => (
                      <div key={item.id} className="bf-folio-row">
                        <span>
                          {item.ten_dich_vu} × {item.qty}
                        </span>
                        <span className="bf-folio-val">+{formatVnd(item.lineTotal)}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>

              <div className="bf-folio-divider" />

              <div className="bf-folio-rows">
                <div className="bf-folio-row">
                  <span>Giá gói cơ bản</span>
                  <span className="bf-folio-val">{formatVnd(pricingSummary.gia_goi)}</span>
                </div>

                {pricingSummary.tong_tien_dich_vu_them > 0 && (
                  <div className="bf-folio-row">
                    <span>Dịch vụ cộng thêm</span>
                    <span className="bf-folio-val">
                      +{formatVnd(pricingSummary.tong_tien_dich_vu_them)}
                    </span>
                  </div>
                )}

                {voucherDiscount > 0 && (
                  <div className="bf-folio-row">
                    <span>Voucher giảm giá</span>
                    <span className="bf-folio-val bf-folio-val--discount">
                      -{formatVnd(voucherDiscount)}
                    </span>
                  </div>
                )}
              </div>

              <div className="bf-folio-divider" />

              <div className="bf-folio-total">
                <span className="bf-folio-total-label">Tổng chi phí</span>
                <span className="bf-folio-total-amount">
                  {formatVnd(pricingSummary.tong_tien)}
                </span>
              </div>

              <div className="bf-deposit-callout">
                <div className="bf-deposit-main">
                  <span>Cọc giữ lịch (30%)</span>
                  <span className="bf-deposit-num">{formatVnd(pricingSummary.tien_coc)}</span>
                </div>
                <div className="bf-deposit-rest">
                  <span>Thanh toán tại Studio (70%)</span>
                  <span>{formatVnd(pricingSummary.tien_con_lai)}</span>
                </div>
              </div>

              <p className="bf-folio-note">
                <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
                Thanh toán cọc trực tuyến qua cổng VNPay
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== STEP 4: VNPAY DEPOSIT CHECKOUT ==================== */}
      {step === 4 && (
        <div className="bf-checkout-wrap">
          {!isDepositPaid ? (
            <section className="bf-checkout-sheet" aria-labelledby="bf-vnpay-heading">
              <div className="bf-checkout-top">
                <div className="bf-checkout-badges">
                  <span className="badge badge-gold">
                    <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                    Tạm giữ slot 15 phút
                  </span>
                  <span className="badge badge-sky">
                    <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
                    Cổng thanh toán VNPay
                  </span>
                </div>
                <h2 id="bf-vnpay-heading" className="bf-checkout-title">
                  Thanh Toán Đặt Cọc 30% Qua VNPay
                </h2>
                <p className="bf-checkout-lead">
                  Đơn đặt lịch đã được ghi nhận. Quý khách vui lòng hoàn tất thanh toán cọc qua cổng{' '}
                  <strong>VNPay</strong> (hỗ trợ VNPAY-QR, thẻ ATM nội địa và thẻ quốc tế) để chính thức khóa lịch phòng chụp.
                </p>
              </div>

              <div className="bf-ledger">
                <div className="bf-ledger-row">
                  <span className="bf-ledger-label">Mã đơn đặt lịch</span>
                  <div className="bf-ledger-val">
                    <span className="font-mono">{bookingCode}</span>
                    {bookingCode && (
                      <button
                        type="button"
                        className="bf-copy-btn"
                        onClick={() => copyToClipboard(bookingCode, 'Mã đơn đặt lịch')}
                        aria-label="Sao chép mã đơn đặt lịch"
                      >
                        <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="bf-ledger-row">
                  <span className="bf-ledger-label">Concept & Gói chụp</span>
                  <span className="bf-ledger-val">
                    {selectedConcept?.ten_concept} · {selectedPackage?.ten_goi}
                  </span>
                </div>

                <div className="bf-ledger-row">
                  <span className="bf-ledger-label">Lịch chụp đã giữ</span>
                  <span className="bf-ledger-val tabular-nums">
                    {ngayChup} · {selectedSlot?.ca_chup} ({selectedSlot?.gio_bat_dau?.slice(0, 5)} –{' '}
                    {selectedSlot?.gio_ket_thuc?.slice(0, 5)})
                  </span>
                </div>

                <div className="bf-ledger-row">
                  <span className="bf-ledger-label">Cổng thanh toán</span>
                  <span className="bf-ledger-val">
                    <span className="badge badge-sky">VNPay Chính Thức</span>
                  </span>
                </div>

                <div className="bf-ledger-row">
                  <span className="bf-ledger-label">Đơn vị thụ hưởng</span>
                  <span className="bf-ledger-val font-mono">BO PHOTO STUDIO</span>
                </div>

                <div className="bf-ledger-row">
                  <span className="bf-ledger-label">Nội dung giao dịch</span>
                  <span className="bf-ledger-val font-mono">
                    Thanh toan coc 30% don dat lich {bookingCode}
                  </span>
                </div>

                <div className="bf-ledger-row">
                  <span className="bf-ledger-label">Số tiền đặt cọc (30%)</span>
                  <span className="bf-ledger-amount">
                    {new Intl.NumberFormat('vi-VN').format(
                      paymentInfo?.so_tien_coc || pricingSummary.tien_coc
                    )}{' '}
                    VNĐ
                  </span>
                </div>
              </div>

              <div className="bf-checkout-actions">
                <button
                  type="button"
                  className="btn-primary bf-checkout-cta"
                  onClick={handlePayWithVNPay}
                  disabled={vnpayLoading || loading}
                >
                  {vnpayLoading ? (
                    <>
                      <span className="spinner-inline" aria-hidden="true" />
                      Đang Chuyển Hướng Cổng VNPay...
                    </>
                  ) : (
                    <>
                      <CreditCard size={17} strokeWidth={1.75} aria-hidden="true" />
                      Thanh Toán Cọc Ngay Qua VNPay
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setActiveView('my-bookings')}
                >
                  Xem Lịch Hẹn Của Tôi
                </button>
              </div>

              <p className="bf-checkout-trust">
                <ShieldCheck size={15} strokeWidth={1.75} aria-hidden="true" />
                70% chi phí còn lại chỉ thanh toán trực tiếp tại Studio sau khi hoàn tất buổi chụp.
              </p>
            </section>
          ) : (
            <section className="bf-success-sheet" aria-labelledby="bf-paid-heading">
              <div className="bf-success-icon" aria-hidden="true">
                <CheckCircle2 size={38} strokeWidth={1.75} />
              </div>
              <h2 id="bf-paid-heading" className="bf-checkout-title">
                Đặt Lịch & Xác Nhận Cọc Thành Công
              </h2>
              <p className="bf-checkout-lead" style={{ marginBottom: 'var(--space-6)' }}>
                Cảm ơn bạn đã tin chọn Bơ Photo Studio. Mã đơn của bạn là{' '}
                <strong className="font-mono">{bookingCode}</strong>. Ekip đã khóa lịch phòng chụp và
                sẽ liên hệ tư vấn trang phục trước ngày hẹn.
              </p>

              <div className="bf-checkout-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setActiveView('my-bookings')}
                >
                  Quản Lý Đơn Đặt Lịch Của Tôi
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setActiveView('home')}
                >
                  Trở Về Trang Chủ
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
