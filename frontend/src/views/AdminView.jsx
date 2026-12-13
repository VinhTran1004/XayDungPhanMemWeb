import React, { useState, useEffect } from 'react';
import { adminApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Camera,
  LayoutDashboard,
  ClipboardList,
  Image,
  Sparkles,
  UserCheck,
  Users,
  LogOut,
  DollarSign,
  ClipboardCheck,
  Search,
  RefreshCw,
  X,
  Plus,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ArrowUpRight,
  Edit,
  Trash2,
  Upload,
  CreditCard,
  Tag,
  Palette,
  User,
  Menu,
  ShieldCheck,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';
import './admin.css';

const TAB_LABELS = {
  'tong-quan': 'Tổng quan vận hành',
  'don-dat-lich': 'Đơn đặt lịch',
  'goi-dich-vu': 'Gói dịch vụ & Phụ phí',
  'quan-ly-concept': 'Quản lý Concept',
  'nhiep-anh-gia': 'Đội ngũ Nhiếp ảnh gia',
  'nguoi-dung': 'Người dùng & Khách hàng',
  'voucher-giao-dich': 'Voucher & Giao dịch',
};

const DONUT_COLORS = ['#2e4a24', '#9a6332', '#0e6ba8', '#446b36', '#b8a792'];

function formatVnd(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(amount || 0))} đ`;
}

function formatShortVnd(amount) {
  const n = Number(amount || 0);
  if (n >= 1000000) return `${(n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1)}tr`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return `${n}`;
}

function buildRevenueSeries(bookings, paidStatuses, referenceDate) {
  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: `T${d.getMonth() + 1}`,
      total: 0,
    });
  }
  const bucketMap = new Map(months.map((m) => [m.key, m]));
  for (const b of bookings) {
    if (!paidStatuses.includes(b.trang_thai_don)) continue;
    const rawDate = b.ngay_chup || b.ngay_tao;
    if (!rawDate) continue;
    const dt = new Date(rawDate);
    if (Number.isNaN(dt.getTime())) continue;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.total += Number(b.tong_tien || b.tien_coc || 0);
    }
  }
  const maxVal = Math.max(...months.map((m) => m.total), 1000000);
  const total6m = months.reduce((s, m) => s + m.total, 0);
  const chartLeft = 52;
  const chartRight = 478;
  const chartTop = 26;
  const chartBottom = 178;
  const stepX = (chartRight - chartLeft) / Math.max(1, months.length - 1);
  const points = months.map((m, idx) => {
    const x = chartLeft + idx * stepX;
    const y = chartBottom - (m.total / maxVal) * (chartBottom - chartTop);
    return { ...m, x, y };
  });
  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${chartRight} ${chartBottom} L ${chartLeft} ${chartBottom} Z`;
  return { points, linePath, areaPath, maxVal, total6m };
}

function buildPackageDistribution(bookings) {
  const counts = new Map();
  for (const b of bookings) {
    const name = b.goi_dich_vu?.ten_goi || b.concept?.ten_concept || 'Gói Studio';
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const sorted = Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const total = sorted.reduce((s, item) => s + item.count, 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const { segments } = sorted.reduce(
    (acc, item, idx) => {
      const ratio = total > 0 ? item.count / total : 0;
      const length = ratio * circumference;
      acc.segments.push({
        ...item,
        pct: total > 0 ? Math.round(ratio * 100) : 0,
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
        dasharray: `${length.toFixed(2)} ${(circumference - length).toFixed(2)}`,
        dashoffset: (-acc.offset).toFixed(2),
      });
      return { offset: acc.offset + length, segments: acc.segments };
    },
    { offset: 0, segments: [] }
  );
  return { segments, total, radius, circumference };
}

export default function AdminView({ setActiveView }) {
  const { user, isAdmin, logout } = useAuth();
  const { showToast } = useToast();

  // Active Tab & Responsive Sidebar Drawer
  const [activeTab, setActiveTab] = useState('tong-quan');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chartNow] = useState(() => new Date());

  // Core Data States
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [photographers, setPhotographers] = useState([]);
  const [concepts, setConcepts] = useState([]);
  const [packages, setPackages] = useState([]);
  const [addons, setAddons] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [categories, setCategories] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sub-tab toggles
  const [pricingSubTab, setPricingSubTab] = useState('packages'); // 'packages' | 'addons'
  const [logsSubTab, setLogsSubTab] = useState('vouchers'); // 'vouchers' | 'payments'

  // Booking filters & search
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Concept filters (mirrors customer ConceptsView)
  const [conceptSearch, setConceptSearch] = useState('');
  const [conceptCategory, setConceptCategory] = useState('all');
  const [conceptRoom, setConceptRoom] = useState('all');

  // =========================================================================
  // MODALS STATE FOR CRUD OPERATIONS
  // =========================================================================
  // 1. Assign Photographer Modal
  const [assignModal, setAssignModal] = useState({
    open: false,
    booking: null,
    photographerId: '',
  });

  // 2. Booking Modal (Create at counter or Edit booking)
  const [bookingModal, setBookingModal] = useState({
    open: false,
    isEdit: false,
    id: null,
    khach_hang_id: '',
    concept_id: '',
    goi_dich_vu_id: '',
    khung_gio_id: '',
    ngay_chup: '',
    tho_chup_id: '',
    da_thu_coc: false,
    trang_thai_don: 'cho_thanh_toan_coc',
    ghi_chu_noi_bo: '',
  });

  // 3. Catalog Item Modal (Concepts, Packages, Addons)
  const [catalogModal, setCatalogModal] = useState({
    open: false,
    resource: 'concepts', // 'concepts' | 'packages' | 'addons'
    isEdit: false,
    id: null,
    data: {},
  });
  const [uploadingConceptImage, setUploadingConceptImage] = useState(false);

  // 4. User / Photographer Modal
  const [userModal, setUserModal] = useState({
    open: false,
    isPhotographer: false,
    isEdit: false,
    id: null,
    ho_ten: '',
    email: '',
    so_dien_thoai: '',
    mat_khau: '',
    vai_tro: 'khach_hang',
    anh_dai_dien: '',
  });

  // 5. Voucher Modal (Cấp hoặc chỉnh sửa voucher)
  const [voucherModal, setVoucherModal] = useState({
    open: false,
    isEdit: false,
    id: null,
    khach_hang_id: '',
    gia_tri: 267000,
    ma_voucher: '',
    so_thang_hieu_luc: 6,
    han_su_dung: '',
    da_su_dung: false,
  });

  // 6. Booking Detail Modal (xem chi tiết & thao tác nhanh không nhồi nhét vào bảng)
  const [detailBookingId, setDetailBookingId] = useState(null);

  // =========================================================================
  // LOAD ALL ADMIN DATA
  // =========================================================================
  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        adminApi.getStats(),
        adminApi.getBookings({ limit: 100 }),
        adminApi.getPhotographers(),
        adminApi.getCatalogResource('concepts'),
        adminApi.getCatalogResource('packages'),
        adminApi.getCatalogResource('addons'),
        adminApi.getCatalogResource('rooms'),
        adminApi.getCatalogResource('categories'),
        adminApi.getUsers({ limit: 100 }),
        adminApi.getVouchers(),
        adminApi.getPayments(),
        adminApi.getCatalogResource('time-slots'),
      ]);

      const val = (idx) =>
        results[idx].status === 'fulfilled' && results[idx].value?.success
          ? results[idx].value.data
          : null;

      if (val(0)) setStats(val(0));
      if (val(1)) setBookings(Array.isArray(val(1)) ? val(1) : []);
      if (val(2)) setPhotographers(Array.isArray(val(2)) ? val(2) : []);
      if (val(3)) setConcepts(Array.isArray(val(3)) ? val(3) : []);
      if (val(4)) setPackages(Array.isArray(val(4)) ? val(4) : []);
      if (val(5)) setAddons(Array.isArray(val(5)) ? val(5) : []);
      if (val(6)) setRooms(Array.isArray(val(6)) ? val(6) : []);
      if (val(7)) setCategories(Array.isArray(val(7)) ? val(7) : []);
      if (val(8)) setUsersList(Array.isArray(val(8)) ? val(8) : []);
      if (val(9)) setVouchers(Array.isArray(val(9)) ? val(9) : []);
      if (val(10)) setPayments(Array.isArray(val(10)) ? val(10) : []);
      if (val(11)) setTimeSlots(Array.isArray(val(11)) ? val(11) : []);
    } catch (err) {
      showToast(err.message || 'Lỗi tải dữ liệu quản trị', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [isAdmin]);

  // Escape-to-close for modals & mobile drawer
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (assignModal.open) setAssignModal({ open: false, booking: null, photographerId: '' });
      else if (bookingModal.open) setBookingModal((prev) => ({ ...prev, open: false }));
      else if (catalogModal.open) setCatalogModal((prev) => ({ ...prev, open: false }));
      else if (userModal.open) setUserModal((prev) => ({ ...prev, open: false }));
      else if (voucherModal.open) setVoucherModal((prev) => ({ ...prev, open: false }));
      else if (detailBookingId) setDetailBookingId(null);
      else if (sidebarOpen) setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    assignModal.open,
    bookingModal.open,
    catalogModal.open,
    userModal.open,
    voucherModal.open,
    detailBookingId,
    sidebarOpen,
  ]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
  };

  // =========================================================================
  // BOOKINGS CRUD HANDLERS
  // =========================================================================
  const handleConfirmDeposit = async (bookingId) => {
    try {
      const res = await adminApi.confirmDeposit(bookingId);
      if (res.success) {
        showToast('Đã xác nhận duyệt cọc 30% cho khách hàng!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi duyệt cọc', 'error');
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModal.photographerId) {
      showToast('Vui lòng chọn thợ chụp', 'warning');
      return;
    }
    try {
      const res = await adminApi.assignPhotographer(
        assignModal.booking.id,
        Number(assignModal.photographerId)
      );
      if (res.success) {
        showToast('Đã phân công thợ chụp thành công!', 'success');
        setAssignModal({ open: false, booking: null, photographerId: '' });
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi phân công thợ', 'error');
    }
  };

  const handleUpdateStatus = async (bookingId, status) => {
    try {
      const res = await adminApi.updateStatus(bookingId, status);
      if (res.success) {
        showToast('Cập nhật trạng thái đơn thành công!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi cập nhật trạng thái', 'error');
    }
  };

  const handleFinalPayment = async (bookingId) => {
    try {
      const res = await adminApi.finalPayment(bookingId, 'chuyen_khoan');
      if (res.success) {
        showToast('Đã ghi nhận tất toán 70% còn lại!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi tất toán', 'error');
    }
  };

  const handleDeleteBooking = async (booking) => {
    const isCancelled = ['da_huy_hoan_coc', 'da_huy_mat_coc'].includes(booking.trang_thai_don);
    const confirmMsg = isCancelled
      ? `Xóa vĩnh viễn đơn đã hủy #${booking.ma_don}? Hành động này không thể hoàn tác.`
      : `Bạn có chắc muốn hủy đơn đặt lịch #${booking.ma_don}?`;
    if (!window.confirm(confirmMsg)) return;
    try {
      const res = await adminApi.deleteBooking(booking.id, isCancelled);
      if (res.success) {
        showToast(
          isCancelled ? 'Đã xóa vĩnh viễn đơn đặt lịch!' : 'Đã hủy đơn đặt lịch thành công!',
          'success'
        );
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Không thể xử lý đơn đặt lịch', 'error');
    }
  };

  const handleSaveBookingModal = async (e) => {
    e.preventDefault();
    try {
      if (bookingModal.isEdit) {
        const payload = {
          ngay_chup: bookingModal.ngay_chup || undefined,
          khung_gio_id: bookingModal.khung_gio_id ? Number(bookingModal.khung_gio_id) : undefined,
          tho_chup_id: bookingModal.tho_chup_id ? Number(bookingModal.tho_chup_id) : null,
          trang_thai_don: bookingModal.trang_thai_don,
          ghi_chu_noi_bo: bookingModal.ghi_chu_noi_bo?.trim() || null,
        };
        const res = await adminApi.updateBooking(bookingModal.id, payload);
        if (res.success) {
          showToast('Đã cập nhật đơn đặt lịch thành công!', 'success');
          setBookingModal({ ...bookingModal, open: false });
          loadAdminData();
        }
      } else {
        const payload = {
          khach_hang_id: Number(bookingModal.khach_hang_id),
          concept_id: Number(bookingModal.concept_id),
          goi_dich_vu_id: Number(bookingModal.goi_dich_vu_id),
          khung_gio_id: Number(bookingModal.khung_gio_id),
          ngay_chup: bookingModal.ngay_chup,
          tho_chup_id: bookingModal.tho_chup_id ? Number(bookingModal.tho_chup_id) : undefined,
          da_thu_coc: Boolean(bookingModal.da_thu_coc),
          ghi_chu_khach_hang: 'Tạo trực tiếp tại quầy studio',
        };
        const res = await adminApi.createBooking(payload);
        if (res.success) {
          showToast('Tạo đơn đặt lịch tại quầy thành công!', 'success');
          setBookingModal({ ...bookingModal, open: false });
          loadAdminData();
        }
      }
    } catch (err) {
      showToast(err.message || 'Lỗi lưu thông tin đơn đặt lịch', 'error');
    }
  };

  // =========================================================================
  // CATALOG (CONCEPTS / PACKAGES / ADDONS) CRUD HANDLERS
  // =========================================================================
  const handleSaveCatalogItem = async (e) => {
    e.preventDefault();
    const { resource, isEdit, id, data } = catalogModal;

    const cleanPayload = { ...data };
    delete cleanPayload.id;
    delete cleanPayload.danh_muc_dich_vu;
    delete cleanPayload.phong_chup;
    if (typeof cleanPayload.ma_goi === 'string' && !cleanPayload.ma_goi.trim()) {
      delete cleanPayload.ma_goi;
    }
    if (typeof cleanPayload.duong_dan_concept === 'string' && !cleanPayload.duong_dan_concept.trim()) {
      delete cleanPayload.duong_dan_concept;
    }

    try {
      if (isEdit) {
        const res = await adminApi.updateCatalogResource(resource, id, cleanPayload);
        if (res.success) {
          showToast('Cập nhật danh mục thành công!', 'success');
          setCatalogModal({ ...catalogModal, open: false });
          loadAdminData();
        }
      } else {
        const res = await adminApi.createCatalogResource(resource, cleanPayload);
        if (res.success) {
          showToast('Thêm mới thành công!', 'success');
          setCatalogModal({ ...catalogModal, open: false });
          loadAdminData();
        }
      }
    } catch (err) {
      showToast(err.message || 'Lỗi lưu dữ liệu', 'error');
    }
  };

  const handleToggleCatalogStatus = async (resource, item, name) => {
    const nextStatus = item.trang_thai === false;
    try {
      const res = await adminApi.updateCatalogResource(resource, item.id, {
        trang_thai: nextStatus,
      });
      if (res.success) {
        showToast(
          nextStatus ? `Đã hiển thị lại "${name}"!` : `Đã ẩn "${name}" khỏi trang khách hàng!`,
          'success'
        );
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Không thể cập nhật trạng thái', 'error');
    }
  };

  const handleDeleteCatalogItem = async (resource, id, name) => {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa vĩnh viễn "${name}"? (Nếu mục này đã phát sinh đơn đặt lịch, hãy dùng nút Ẩn thay vì xóa hẳn.)`
      )
    ) {
      return;
    }
    try {
      const res = await adminApi.deleteCatalogResource(resource, id, true);
      if (res.success) {
        showToast(`Đã xóa vĩnh viễn "${name}" thành công!`, 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Không thể xóa mục này', 'error');
    }
  };

  const handleUploadConceptImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP', 'warning');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast('Dung lượng ảnh tối đa 20MB', 'warning');
      return;
    }

    setUploadingConceptImage(true);
    try {
      const res = await adminApi.uploadImage(file, 'concepts');
      if (res.success && res.data?.url) {
        setCatalogModal((prev) => ({
          ...prev,
          data: { ...prev.data, hinh_dai_dien: res.data.url },
        }));
        showToast('Đã tải ảnh đại diện Concept lên thành công!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Không thể tải ảnh lên', 'error');
    } finally {
      setUploadingConceptImage(false);
    }
  };

  // =========================================================================
  // USERS & PHOTOGRAPHERS CRUD HANDLERS
  // =========================================================================
  const handleSaveUserModal = async (e) => {
    e.preventDefault();
    const { isPhotographer, isEdit, id, ho_ten, email, so_dien_thoai, mat_khau, vai_tro, anh_dai_dien } = userModal;
    const trimmedPhone = (so_dien_thoai || '').trim();
    const trimmedPassword = (mat_khau || '').trim();
    const trimmedAvatar = (anh_dai_dien || '').trim();

    try {
      if (isEdit) {
        const payload = {
          ho_ten: ho_ten.trim(),
          email: email.trim(),
          ...(trimmedPhone ? { so_dien_thoai: trimmedPhone } : {}),
          ...(trimmedPassword ? { mat_khau: trimmedPassword } : {}),
          vai_tro: isPhotographer ? 'tho_chup' : vai_tro,
          ...(trimmedAvatar ? { anh_dai_dien: trimmedAvatar } : {}),
        };
        const res = isPhotographer
          ? await adminApi.updatePhotographer(id, payload)
          : await adminApi.updateUser(id, payload);

        if (res.success) {
          showToast('Cập nhật tài khoản thành công!', 'success');
          setUserModal({ ...userModal, open: false });
          loadAdminData();
        }
      } else {
        const payload = {
          ho_ten: ho_ten.trim(),
          email: email.trim(),
          so_dien_thoai: trimmedPhone,
          mat_khau: trimmedPassword || '123456',
          vai_tro: isPhotographer ? 'tho_chup' : vai_tro,
          ...(trimmedAvatar ? { anh_dai_dien: trimmedAvatar } : {}),
        };
        const res = isPhotographer
          ? await adminApi.createPhotographer(payload)
          : await adminApi.createUser(payload);

        if (res.success) {
          showToast('Tạo tài khoản mới thành công!', 'success');
          setUserModal({ ...userModal, open: false });
          loadAdminData();
        }
      }
    } catch (err) {
      showToast(err.message || 'Lỗi lưu tài khoản', 'error');
    }
  };

  const handleToggleUserStatus = async (account, isPhotographer) => {
    const nextStatus = account.trang_thai === false;
    try {
      const res = isPhotographer
        ? await adminApi.updatePhotographer(account.id, { trang_thai: nextStatus })
        : await adminApi.updateUser(account.id, { trang_thai: nextStatus });
      if (res.success) {
        showToast(
          nextStatus
            ? `Đã mở khóa tài khoản "${account.ho_ten}"!`
            : `Đã khóa tài khoản "${account.ho_ten}"!`,
          'success'
        );
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi thay đổi trạng thái tài khoản', 'error');
    }
  };

  const handleDeleteUser = async (id, name, isPhotographer) => {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa vĩnh viễn tài khoản "${name}"? (Nếu tài khoản đã có đơn đặt lịch, hãy dùng nút Khóa thay vì xóa hẳn.)`
      )
    ) {
      return;
    }
    try {
      const res = isPhotographer
        ? await adminApi.deletePhotographer(id, true)
        : await adminApi.deleteUser(id, true);
      if (res.success) {
        showToast('Đã xóa vĩnh viễn tài khoản thành công!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi xóa tài khoản', 'error');
    }
  };

  // =========================================================================
  // VOUCHER & PAYMENT CRUD HANDLERS
  // =========================================================================
  const handleSaveVoucherSubmit = async (e) => {
    e.preventDefault();
    try {
      if (voucherModal.isEdit) {
        const payload = {
          gia_tri: Number(voucherModal.gia_tri),
          da_su_dung: Boolean(voucherModal.da_su_dung),
          ...(voucherModal.han_su_dung
            ? { han_su_dung: new Date(`${voucherModal.han_su_dung}T23:59:59+07:00`).toISOString() }
            : {}),
        };
        const res = await adminApi.updateVoucher(voucherModal.id, payload);
        if (res.success) {
          showToast('Đã cập nhật voucher thành công!', 'success');
          setVoucherModal((prev) => ({ ...prev, open: false }));
          loadAdminData();
        }
      } else {
        const payload = {
          khach_hang_id: Number(voucherModal.khach_hang_id),
          gia_tri: Number(voucherModal.gia_tri),
          ma_voucher: voucherModal.ma_voucher?.trim() || undefined,
          so_thang_hieu_luc: Number(voucherModal.so_thang_hieu_luc),
        };
        const res = await adminApi.createVoucher(payload);
        if (res.success) {
          showToast('Đã cấp mã voucher thành công cho khách hàng!', 'success');
          setVoucherModal((prev) => ({ ...prev, open: false }));
          loadAdminData();
        }
      }
    } catch (err) {
      showToast(err.message || 'Lỗi lưu voucher', 'error');
    }
  };

  const handleDeleteVoucher = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa voucher này?')) return;
    try {
      const res = await adminApi.deleteVoucher(id);
      if (res.success) {
        showToast('Đã xóa voucher thành công!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi xóa voucher', 'error');
    }
  };

  const handleDeletePayment = async (pm) => {
    if (!window.confirm(`Bạn có chắc muốn xóa bản ghi giao dịch ${pm.ma_giao_dich || `#${pm.id}`}?`)) {
      return;
    }
    try {
      const res = await adminApi.deletePayment(pm.id);
      if (res.success) {
        showToast('Đã xóa bản ghi giao dịch!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi xóa giao dịch', 'error');
    }
  };

  // =========================================================================
  // KPIs, REAL ANALYTICS CHARTS & FILTER CALCULATIONS
  // =========================================================================
  const paidStatuses = [
    'da_coc',
    'da_phan_cong',
    'dang_chup',
    'da_chup',
    'cho_chon_anh',
    'da_chot_anh',
    'dang_chinh_sua',
    'hoan_thanh',
    'da_hoan_thanh',
  ];

  const totalDepositRevenue = bookings
    .filter((b) => paidStatuses.includes(b.trang_thai_don))
    .reduce((sum, b) => sum + (Number(b.tien_coc) || 0), 0);

  const displayedDepositRevenue =
    typeof stats?.doanh_thu_coc === 'number' ? stats.doanh_thu_coc : totalDepositRevenue;

  const pendingDepositCount = bookings.filter(
    (b) => b.trang_thai_don === 'cho_thanh_toan_coc'
  ).length;

  const upcomingShootCount = bookings.filter((b) =>
    ['da_coc', 'da_phan_cong', 'dang_chup'].includes(b.trang_thai_don)
  ).length;

  const completedBookingCount = bookings.filter((b) =>
    ['hoan_thanh', 'da_hoan_thanh'].includes(b.trang_thai_don)
  ).length;

  const depositedCount = bookings.filter((b) =>
    ['da_coc', 'da_phan_cong'].includes(b.trang_thai_don)
  ).length;

  const shootingCount = bookings.filter((b) => b.trang_thai_don === 'dang_chup').length;

  const cancelledBookingCount = bookings.filter((b) =>
    ['da_huy', 'da_huy_hoan_coc', 'da_huy_mat_coc'].includes(b.trang_thai_don)
  ).length;

  // Real 6-month revenue series & package distribution from actual bookings
  const revenueSeries = buildRevenueSeries(bookings, paidStatuses, chartNow);
  const packageDistribution = buildPackageDistribution(bookings);

  const adminInitial = (user?.ho_ten || user?.email || 'A').trim().charAt(0).toUpperCase();

  const filteredBookings = bookings.filter((b) => {
    let matchStatus = true;
    if (filterStatus === 'da_coc') {
      matchStatus = ['da_coc', 'da_phan_cong'].includes(b.trang_thai_don);
    } else if (filterStatus === 'hoan_thanh') {
      matchStatus = ['hoan_thanh', 'da_hoan_thanh'].includes(b.trang_thai_don);
    } else if (filterStatus === 'cancelled') {
      matchStatus = ['da_huy', 'da_huy_hoan_coc', 'da_huy_mat_coc'].includes(b.trang_thai_don);
    } else if (filterStatus !== 'all') {
      matchStatus = b.trang_thai_don === filterStatus;
    }
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      b.ma_don?.toLowerCase().includes(q) ||
      b.khach_hang?.ho_ten?.toLowerCase().includes(q) ||
      b.khach_hang?.so_dien_thoai?.includes(q) ||
      b.concept?.ten_concept?.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const detailBooking = detailBookingId
    ? bookings.find((b) => b.id === detailBookingId) || null
    : null;

  const formatDateVn = (isoDate) => {
    if (!isoDate) return '—';
    const parts = String(isoDate).slice(0, 10).split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
  };

  const normalizedConceptSearch = conceptSearch.trim().toLowerCase();
  const filteredAdminConcepts = concepts.filter((c) => {
    const matchCat =
      conceptCategory === 'all' ||
      c.danh_muc_id === Number(conceptCategory) ||
      c.danh_muc_dich_vu?.id === Number(conceptCategory);
    const matchRoom =
      conceptRoom === 'all' ||
      c.phong_chup_id === Number(conceptRoom) ||
      c.phong_chup?.id === Number(conceptRoom);
    const matchSearch =
      !normalizedConceptSearch ||
      c.ten_concept?.toLowerCase().includes(normalizedConceptSearch) ||
      (c.mo_ta && c.mo_ta.toLowerCase().includes(normalizedConceptSearch));
    return matchCat && matchRoom && matchSearch;
  });

  const customerUsers = (() => {
    const onlyCustomers = usersList.filter((u) => u.vai_tro === 'khach_hang');
    return onlyCustomers.length > 0 ? onlyCustomers : usersList;
  })();

  const getStatusBadge = (status) => {
    const map = {
      cho_thanh_toan_coc: { label: 'Chờ thanh toán cọc', class: 'badge-rose' },
      da_coc: { label: 'Đã cọc (Chờ xếp thợ)', class: 'badge-sky' },
      da_phan_cong: { label: 'Đã phân công thợ', class: 'badge-emerald' },
      dang_chup: { label: 'Đang chụp', class: 'badge-gold' },
      da_chup: { label: 'Đã chụp', class: 'badge-gold' },
      cho_chon_anh: { label: 'Đã chụp', class: 'badge-gold' },
      da_chot_anh: { label: 'Đang xử lý', class: 'badge-sky' },
      dang_chinh_sua: { label: 'Đang xử lý', class: 'badge-sky' },
      hoan_thanh: { label: 'Hoàn thành', class: 'badge-emerald' },
      da_hoan_thanh: { label: 'Hoàn thành', class: 'badge-emerald' },
      da_huy: { label: 'Đã hủy', class: 'badge-rose' },
      da_huy_hoan_coc: { label: 'Đã hủy (Bảo lưu)', class: 'badge-rose' },
      da_huy_mat_coc: { label: 'Đã hủy (Mất cọc)', class: 'badge-rose' },
    };
    const s = map[status] || { label: status || 'Không rõ', class: 'badge-gold' };
    return <span className={`badge ${s.class}`}>{s.label}</span>;
  };

  if (!isAdmin) {
    return (
      <div className="container" style={{ padding: '120px 20px', textAlign: 'center' }}>
        <h2 style={{ color: '#173c35', marginBottom: '12px' }}>Không Có Quyền Truy Cập</h2>
        <p style={{ color: '#556b5d', marginBottom: '24px' }}>
          Khu vực Quản trị chỉ dành riêng cho tài khoản Quản trị viên Bơ Photo Studio.
        </p>
        <button className="btn-primary" onClick={() => setActiveView('home')}>
          Quay về Trang Chủ
        </button>
      </div>
    );
  }

  return (
    <div className="admin-layout-root">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* =========================================================================
          1. SIDEBAR QUẢN TRỊ (BOTANICAL STUDIO RAIL)
          ========================================================================= */}
      <aside
        className={`admin-custom-sidebar ${sidebarOpen ? 'is-open' : ''}`}
        aria-label="Điều hướng quản trị"
      >
        {/* Brand Header */}
        <div className="admin-brand-header">
          <div className="admin-brand-icon" aria-hidden="true">
            <Camera size={20} strokeWidth={1.75} />
          </div>
          <div className="admin-brand-text">
            <div className="admin-brand-name">Bơ Studio</div>
            <div className="admin-brand-role">STUDIO CONSOLE</div>
          </div>
          <button
            type="button"
            className="admin-sidebar-close"
            aria-label="Đóng thanh điều hướng"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Sidebar Nav Items */}
        <nav className="admin-sidebar-nav">
          <div className="admin-nav-section-label">Vận hành</div>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'tong-quan' ? 'active' : ''}`}
            aria-current={activeTab === 'tong-quan' ? 'page' : undefined}
            onClick={() => handleSelectTab('tong-quan')}
          >
            <LayoutDashboard size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Tổng quan</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'don-dat-lich' ? 'active' : ''}`}
            aria-current={activeTab === 'don-dat-lich' ? 'page' : undefined}
            onClick={() => handleSelectTab('don-dat-lich')}
          >
            <ClipboardList size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Đơn đặt lịch</span>
            {pendingDepositCount > 0 && (
              <span className="sidebar-count-badge" aria-label={`${pendingDepositCount} đơn chờ cọc`}>
                {pendingDepositCount}
              </span>
            )}
          </button>

          <div className="admin-nav-section-label">Danh mục & Nhân sự</div>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'goi-dich-vu' ? 'active' : ''}`}
            aria-current={activeTab === 'goi-dich-vu' ? 'page' : undefined}
            onClick={() => handleSelectTab('goi-dich-vu')}
          >
            <Sparkles size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Gói dịch vụ</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'quan-ly-concept' ? 'active' : ''}`}
            aria-current={activeTab === 'quan-ly-concept' ? 'page' : undefined}
            onClick={() => handleSelectTab('quan-ly-concept')}
          >
            <Palette size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Quản lý Concept</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'nhiep-anh-gia' ? 'active' : ''}`}
            aria-current={activeTab === 'nhiep-anh-gia' ? 'page' : undefined}
            onClick={() => handleSelectTab('nhiep-anh-gia')}
          >
            <UserCheck size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Nhiếp ảnh gia</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'nguoi-dung' ? 'active' : ''}`}
            aria-current={activeTab === 'nguoi-dung' ? 'page' : undefined}
            onClick={() => handleSelectTab('nguoi-dung')}
          >
            <Users size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Người dùng</span>
          </button>

          <div className="admin-nav-section-label">Tài chính</div>

          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'voucher-giao-dich' ? 'active' : ''}`}
            aria-current={activeTab === 'voucher-giao-dich' ? 'page' : undefined}
            onClick={() => handleSelectTab('voucher-giao-dich')}
          >
            <Tag size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Voucher & Giao dịch</span>
          </button>
        </nav>

        {/* Sidebar Footer Buttons */}
        <div className="admin-sidebar-footer">
          <button
            type="button"
            className="admin-footer-btn"
            onClick={() => setActiveView('home')}
            title="Quay lại giao diện website khách hàng"
          >
            <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Xem trang khách hàng</span>
          </button>

          <button
            type="button"
            className="admin-footer-btn logout"
            onClick={() => {
              logout();
              setActiveView('home');
            }}
            title="Đăng xuất khỏi hệ thống"
          >
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* =========================================================================
          2. MAIN CONTENT WRAPPER
          ========================================================================= */}
      <div className="admin-main-wrapper">
        {/* Top Header Bar */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-btn"
              aria-label="Mở thanh điều hướng"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>

            <div className="admin-breadcrumb" aria-label="Vị trí hiện tại">
              <span className="admin-breadcrumb-root">Bơ Photo Studio</span>
              <ChevronRight size={14} className="admin-breadcrumb-sep" aria-hidden="true" />
              <span className="admin-breadcrumb-current">
                {TAB_LABELS[activeTab] || 'Tổng quan'}
              </span>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="admin-profile-pill">
              <div className="admin-avatar-circle" aria-hidden="true">
                {adminInitial}
              </div>
              <div className="admin-profile-info">
                <div className="admin-profile-name">
                  {user?.ho_ten || 'Quản trị viên'}
                </div>
                <div className="admin-profile-email">
                  {user?.email || 'admin@bostudio.vn'}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Body Content */}
        <main className="admin-content-body">
          {/* TAB 1: TỔNG QUAN */}
          {activeTab === 'tong-quan' && (
            <div className="admin-tab-tongquan">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">DASHBOARD QUẢN TRỊ</div>
                  <h1 className="dashboard-main-title font-serif">
                    Tổng Quan Hoạt Động Studio
                  </h1>
                </div>
                <div className="admin-header-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleSelectTab('don-dat-lich')}
                  >
                    <ClipboardList size={16} strokeWidth={1.75} aria-hidden="true" />
                    Quản Lý Đơn Chụp
                  </button>
                </div>
              </div>

              {/* 4 KPI CARDS */}
              <div className="admin-kpi-row">
                <div className="kpi-card">
                  <div className="kpi-card-header">
                    <span className="kpi-label">Doanh thu cọc đã nhận</span>
                    <div className="kpi-icon-circle green" aria-hidden="true">
                      <DollarSign size={17} strokeWidth={1.75} />
                    </div>
                  </div>
                  <div className="kpi-number tabular-nums">
                    {formatVnd(displayedDepositRevenue)}
                  </div>
                  <div className="kpi-subtext">
                    Tổng cọc 30% đã xác nhận từ {bookings.length} đơn
                  </div>
                </div>

                <div className="kpi-card kpi-card--warning">
                  <div className="kpi-card-header">
                    <span className="kpi-label">Đơn chờ xác nhận cọc</span>
                    <div className="kpi-icon-circle amber" aria-hidden="true">
                      <ClipboardCheck size={17} strokeWidth={1.75} />
                    </div>
                  </div>
                  <div className="kpi-number tabular-nums">{pendingDepositCount} đơn</div>
                  <button
                    type="button"
                    className="kpi-action-link amber"
                    onClick={() => {
                      setFilterStatus('cho_thanh_toan_coc');
                      handleSelectTab('don-dat-lich');
                    }}
                  >
                    <span>Xem và duyệt cọc</span>
                    <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>

                <div className="kpi-card kpi-card--info">
                  <div className="kpi-card-header">
                    <span className="kpi-label">Lịch chụp sắp tới</span>
                    <div className="kpi-icon-circle blue" aria-hidden="true">
                      <Camera size={17} strokeWidth={1.75} />
                    </div>
                  </div>
                  <div className="kpi-number tabular-nums">{upcomingShootCount} ca chụp</div>
                  <div className="kpi-subtext">
                    Đã cọc hoặc đã phân công nhiếp ảnh gia
                  </div>
                </div>

                <div className="kpi-card kpi-card--warm">
                  <div className="kpi-card-header">
                    <span className="kpi-label">Đơn đã hoàn thành</span>
                    <div className="kpi-icon-circle warm" aria-hidden="true">
                      <ShieldCheck size={17} strokeWidth={1.75} />
                    </div>
                  </div>
                  <div className="kpi-number tabular-nums">{completedBookingCount} đơn</div>
                  <button
                    type="button"
                    className="kpi-action-link warm"
                    onClick={() => {
                      setFilterStatus('hoan_thanh');
                      handleSelectTab('don-dat-lich');
                    }}
                  >
                    <span>Xem đơn hoàn thành</span>
                    <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* 2 BIỂU ĐỒ DỮ LIỆU THỰC TỪ HỆ THỐNG */}
              <div className="admin-charts-row">
                <div className="chart-panel-card">
                  <div className="chart-panel-head">
                    <div>
                      <h2 className="chart-panel-title">Doanh Thu 6 Tháng Gần Nhất</h2>
                      <div className="chart-panel-subtitle">
                        Tính theo tổng giá trị các đơn đã xác nhận cọc (VNĐ)
                      </div>
                    </div>
                    <span className="chart-total-chip">{formatVnd(revenueSeries.total6m)}</span>
                  </div>

                  <div className="svg-chart-container">
                    <svg
                      viewBox="0 0 500 212"
                      className="chart-svg"
                      role="img"
                      aria-label="Biểu đồ doanh thu 6 tháng gần nhất"
                    >
                      <defs>
                        <linearGradient id="avocadoGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2e4a24" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#2e4a24" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {[1, 0.66, 0.33, 0].map((ratio) => {
                        const y = 178 - ratio * (178 - 26);
                        return (
                          <g key={ratio}>
                            <line
                              x1="52"
                              y1={y}
                              x2="478"
                              y2={y}
                              stroke={ratio === 0 ? '#d5c8b6' : '#e6ddd0'}
                              strokeDasharray={ratio === 0 ? undefined : '3 4'}
                            />
                            <text x="44" y={y + 4} className="chart-label" textAnchor="end">
                              {formatShortVnd(Math.round(revenueSeries.maxVal * ratio))}
                            </text>
                          </g>
                        );
                      })}

                      <path d={revenueSeries.areaPath} fill="url(#avocadoGradient)" />
                      <path
                        d={revenueSeries.linePath}
                        fill="none"
                        stroke="#2e4a24"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />

                      {revenueSeries.points.map((pt) => (
                        <g key={pt.key}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="4.5"
                            fill="#ffffff"
                            stroke="#2e4a24"
                            strokeWidth="2.5"
                          >
                            <title>{`${pt.label}: ${formatVnd(pt.total)}`}</title>
                          </circle>
                          <text x={pt.x} y="202" className="chart-label" textAnchor="middle">
                            {pt.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>

                <div className="chart-panel-card">
                  <div className="chart-panel-head">
                    <div>
                      <h2 className="chart-panel-title">Tỷ Trọng Gói Chụp</h2>
                      <div className="chart-panel-subtitle">
                        Phân bổ số lượt đặt theo dịch vụ thực tế
                      </div>
                    </div>
                  </div>

                  <div className="donut-chart-container">
                    <svg
                      viewBox="0 0 180 180"
                      className="donut-svg"
                      role="img"
                      aria-label={`Biểu đồ tỷ trọng gói chụp trên tổng ${packageDistribution.total} đơn`}
                    >
                      <circle
                        cx="90"
                        cy="90"
                        r={packageDistribution.radius}
                        fill="transparent"
                        stroke="#f2ece1"
                        strokeWidth="22"
                      />
                      {packageDistribution.segments.map((seg) => (
                        <circle
                          key={seg.name}
                          cx="90"
                          cy="90"
                          r={packageDistribution.radius}
                          fill="transparent"
                          stroke={seg.color}
                          strokeWidth="22"
                          strokeDasharray={seg.dasharray}
                          strokeDashoffset={seg.dashoffset}
                          transform="rotate(-90 90 90)"
                        >
                          <title>{`${seg.name}: ${seg.count} đơn (${seg.pct}%)`}</title>
                        </circle>
                      ))}
                      <text x="90" y="84" textAnchor="middle" className="donut-center-value">
                        {packageDistribution.total}
                      </text>
                      <text x="90" y="106" textAnchor="middle" className="donut-center-label">
                        Đơn
                      </text>
                    </svg>

                    <div className="donut-legend-row">
                      {packageDistribution.segments.length > 0 ? (
                        packageDistribution.segments.map((seg) => (
                          <div key={seg.name} className="legend-item">
                            <div className="legend-item-left">
                              <span
                                className="dot"
                                style={{ backgroundColor: seg.color }}
                                aria-hidden="true"
                              />
                              <span className="legend-item-name" title={seg.name}>
                                {seg.name}
                              </span>
                            </div>
                            <span className="legend-item-val">
                              {seg.count} ({seg.pct}%)
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="admin-cell-sub">Chưa có dữ liệu đơn đặt lịch để thống kê.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Đơn đặt lịch mới nhất */}
              <div className="admin-recent-box">
                <div className="recent-header">
                  <h3>Đơn Đặt Lịch Mới Nhất</h3>
                  <button
                    type="button"
                    className="admin-link-btn"
                    onClick={() => handleSelectTab('don-dat-lich')}
                  >
                    <span>Xem tất cả ({bookings.length})</span>
                    <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>

                {bookings.length === 0 ? (
                  <div className="admin-table-empty">
                    <ClipboardList size={32} strokeWidth={1.5} aria-hidden="true" />
                    <p>Hiện chưa có đơn đặt lịch nào trong hệ thống.</p>
                  </div>
                ) : (
                  bookings.slice(0, 5).map((b) => (
                    <div key={b.id} className="recent-row">
                      <div className="recent-info">
                        <span className="recent-code">#{b.ma_don}</span> ·{' '}
                        <strong>{b.khach_hang?.ho_ten || 'Khách vãng lai'}</strong>
                        {b.khach_hang?.so_dien_thoai ? ` (${b.khach_hang.so_dien_thoai})` : ''}
                        <div className="recent-sub">
                          {b.concept?.ten_concept || 'Concept Studio'} · Ngày chụp: {b.ngay_chup}
                        </div>
                      </div>
                      <div className="recent-status">{getStatusBadge(b.trang_thai_don)}</div>
                      <div className="recent-action">
                        {b.trang_thai_don === 'cho_thanh_toan_coc' && (
                          <button
                            type="button"
                            className="btn-primary btn-xs"
                            onClick={() => handleConfirmDeposit(b.id)}
                          >
                            Duyệt Cọc
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ĐƠN ĐẶT LỊCH (FULL CRUD) */}
          {activeTab === 'don-dat-lich' && (
            <div className="admin-tab-bookings">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">QUẢN LÝ LỊCH HẸN TOÀN DIỆN</div>
                  <h1 className="dashboard-main-title font-serif">Danh Sách Đơn Đặt Lịch</h1>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    className="btn-primary"
                    onClick={() =>
                      setBookingModal({
                        open: true,
                        isEdit: false,
                        id: null,
                        khach_hang_id: customerUsers[0]?.id || '',
                        concept_id: concepts[0]?.id || '',
                        goi_dich_vu_id: packages[0]?.id || '',
                        khung_gio_id: timeSlots[0]?.id || '1',
                        ngay_chup: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                        tho_chup_id: '',
                        da_thu_coc: false,
                        trang_thai_don: 'cho_thanh_toan_coc',
                        ghi_chu_noi_bo: '',
                      })
                    }
                  >
                    <Plus size={16} /> Tạo Đơn Tại Quầy
                  </button>
                  <button className="btn-secondary" onClick={loadAdminData}>
                    <RefreshCw size={14} /> Làm Mới
                  </button>
                </div>
              </div>

              {/* Toolbar: Search + Quick Status Filter Pills */}
              <div className="booking-toolbar">
                <div className="booking-toolbar-top">
                  <div className="search-input-box">
                    <Search size={16} aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="Tìm theo mã đơn, tên khách, SĐT hoặc concept..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <span className="booking-result-hint tabular-nums">
                    Hiển thị <strong>{filteredBookings.length}</strong> / {bookings.length} đơn
                  </span>
                </div>

                <div className="booking-filter-pills" role="group" aria-label="Lọc theo trạng thái đơn">
                  {[
                    { key: 'all', label: 'Tất cả', count: bookings.length },
                    { key: 'cho_thanh_toan_coc', label: 'Chờ cọc', count: pendingDepositCount },
                    { key: 'da_coc', label: 'Đã cọc', count: depositedCount },
                    { key: 'dang_chup', label: 'Đang chụp', count: shootingCount },
                    { key: 'hoan_thanh', label: 'Hoàn thành', count: completedBookingCount },
                    { key: 'cancelled', label: 'Đã hủy', count: cancelledBookingCount },
                  ].map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      className={`booking-pill ${filterStatus === pill.key ? 'is-active' : ''}`}
                      aria-pressed={filterStatus === pill.key}
                      onClick={() => setFilterStatus(pill.key)}
                    >
                      <span>{pill.label}</span>
                      <span className="booking-pill-count">{pill.count}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Table (6 airy columns) */}
              <div className="admin-table-card">
                <div className="admin-table-scroll">
                  <table className="admin-data-table admin-data-table--bookings">
                    <thead>
                      <tr>
                        <th>Đơn &amp; Khách Hàng</th>
                        <th>Buổi Chụp</th>
                        <th>Lịch Hẹn</th>
                        <th>Thanh Toán</th>
                        <th>Trạng Thái</th>
                        <th style={{ textAlign: 'right' }}>Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.length === 0 ? (
                        <tr>
                          <td colSpan={6}>
                            <div className="admin-table-empty">
                              <ClipboardList size={30} strokeWidth={1.5} aria-hidden="true" />
                              <p>Không tìm thấy đơn đặt lịch nào khớp với bộ lọc hiện tại.</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredBookings.map((b) => {
                          const isCancelled = ['da_huy', 'da_huy_hoan_coc', 'da_huy_mat_coc'].includes(
                            b.trang_thai_don
                          );
                          const payStatusClass =
                            b.trang_thai_thanh_toan === 'da_thanh_toan_du'
                              ? 'is-full'
                              : b.trang_thai_thanh_toan === 'da_thanh_toan_coc'
                              ? 'is-deposit'
                              : 'is-unpaid';
                          const payStatusText =
                            b.trang_thai_thanh_toan === 'da_thanh_toan_du'
                              ? 'Đã tất toán 100%'
                              : b.trang_thai_thanh_toan === 'da_thanh_toan_coc'
                              ? `Đã cọc ${formatVnd(b.tien_coc)}`
                              : `Chưa cọc (${formatVnd(b.tien_coc)})`;

                          return (
                            <tr key={b.id}>
                              <td>
                                <div className="booking-identity-cell">
                                  <button
                                    type="button"
                                    className="booking-code-btn"
                                    onClick={() => setDetailBookingId(b.id)}
                                    title="Xem chi tiết đơn"
                                  >
                                    #{b.ma_don}
                                  </button>
                                  <div className="booking-customer-name">
                                    {b.khach_hang?.ho_ten || 'Khách vãng lai'}
                                  </div>
                                  {b.khach_hang?.so_dien_thoai && (
                                    <div className="admin-cell-sub tabular-nums">
                                      {b.khach_hang.so_dien_thoai}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td>
                                <div className="booking-shoot-cell">
                                  <div className="booking-concept-title">
                                    {b.concept?.ten_concept || 'Concept Studio'}
                                  </div>
                                  <div className="admin-cell-sub">
                                    {b.goi_dich_vu?.ten_goi || 'Gói tiêu chuẩn'}
                                  </div>
                                  <div
                                    className={`booking-photographer-inline ${
                                      b.tho_chup ? '' : 'is-empty'
                                    }`}
                                  >
                                    <UserCheck size={12} aria-hidden="true" />
                                    <span>
                                      {b.tho_chup ? b.tho_chup.ho_ten : 'Chưa gán nhiếp ảnh gia'}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div className="booking-schedule-cell tabular-nums">
                                  <div className="booking-date-main">{formatDateVn(b.ngay_chup)}</div>
                                  <div className="admin-cell-sub">
                                    {b.khung_gio?.ca_chup || 'Ca chụp'}
                                    {b.khung_gio?.gio_bat_dau
                                      ? ` · ${String(b.khung_gio.gio_bat_dau).slice(0, 5)}`
                                      : ''}
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div className="booking-payment-cell">
                                  <div className="admin-money">{formatVnd(b.tong_tien)}</div>
                                  <div className={`booking-pay-sub tabular-nums ${payStatusClass}`}>
                                    {payStatusText}
                                  </div>
                                </div>
                              </td>
                              <td>{getStatusBadge(b.trang_thai_don)}</td>
                              <td>
                                <div className="booking-row-actions">
                                  {b.trang_thai_don === 'cho_thanh_toan_coc' && (
                                    <button
                                      type="button"
                                      className="btn-primary btn-xs"
                                      onClick={() => handleConfirmDeposit(b.id)}
                                      title="Xác nhận khách đã cọc 30%"
                                    >
                                      Duyệt Cọc
                                    </button>
                                  )}
                                  {b.trang_thai_don === 'da_coc' && !b.tho_chup && (
                                    <button
                                      type="button"
                                      className="btn-outline-gold btn-xs"
                                      onClick={() =>
                                        setAssignModal({ open: true, booking: b, photographerId: '' })
                                      }
                                    >
                                      Gán Thợ
                                    </button>
                                  )}
                                  {b.trang_thai_don === 'da_coc' && b.tho_chup && (
                                    <button
                                      type="button"
                                      className="btn-secondary btn-xs"
                                      onClick={() => handleUpdateStatus(b.id, 'dang_chup')}
                                    >
                                      Bắt Đầu Chụp
                                    </button>
                                  )}
                                  {b.trang_thai_don === 'dang_chup' && (
                                    <button
                                      type="button"
                                      className="btn-primary btn-xs"
                                      onClick={() => handleUpdateStatus(b.id, 'hoan_thanh')}
                                    >
                                      Hoàn Thành
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="btn-icon-xs"
                                    aria-label={`Xem chi tiết đơn #${b.ma_don}`}
                                    title="Xem chi tiết & tất toán"
                                    onClick={() => setDetailBookingId(b.id)}
                                  >
                                    <Eye size={14} aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icon-xs"
                                    aria-label={`Chỉnh sửa đơn #${b.ma_don}`}
                                    title="Chỉnh sửa đơn"
                                    onClick={() =>
                                      setBookingModal({
                                        open: true,
                                        isEdit: true,
                                        id: b.id,
                                        khach_hang_id: b.khach_hang_id,
                                        concept_id: b.concept_id,
                                        goi_dich_vu_id: b.goi_dich_vu_id,
                                        khung_gio_id: b.khung_gio_id,
                                        ngay_chup: b.ngay_chup,
                                        tho_chup_id: b.tho_chup_id || '',
                                        da_thu_coc: b.trang_thai_don !== 'cho_thanh_toan_coc',
                                        trang_thai_don: b.trang_thai_don,
                                        ghi_chu_noi_bo: b.ghi_chu_noi_bo || '',
                                      })
                                    }
                                  >
                                    <Edit size={14} aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icon-xs danger"
                                    aria-label={`Xóa hoặc hủy đơn #${b.ma_don}`}
                                    title={isCancelled ? 'Xóa vĩnh viễn đơn đã hủy' : 'Hủy đơn đặt lịch'}
                                    onClick={() => handleDeleteBooking(b)}
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GÓI DỊCH VỤ & DỊCH VỤ CỘNG THÊM (CRUD) */}
          {activeTab === 'goi-dich-vu' && (
            <div className="admin-tab-packages">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">BẢNG GIÁ & DỊCH VỤ</div>
                  <h1 className="dashboard-main-title font-serif">Quản Lý Gói Chụp & Phụ Phí</h1>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <div className="subtab-pills">
                    <button
                      className={`subtab-pill ${pricingSubTab === 'packages' ? 'active' : ''}`}
                      onClick={() => setPricingSubTab('packages')}
                    >
                      Gói Chụp ({packages.length})
                    </button>
                    <button
                      className={`subtab-pill ${pricingSubTab === 'addons' ? 'active' : ''}`}
                      onClick={() => setPricingSubTab('addons')}
                    >
                      Dịch Vụ Thêm ({addons.length})
                    </button>
                  </div>

                  {pricingSubTab === 'packages' ? (
                    <button
                      className="btn-primary"
                      onClick={() =>
                        setCatalogModal({
                          open: true,
                          resource: 'packages',
                          isEdit: false,
                          id: null,
                          data: {
                            ten_goi: '',
                            ma_goi: '',
                            gia_co_ban: 890000,
                            thoi_luong_phut: 90,
                            so_anh_chinh_sua: 15,
                            so_trang_phuc_toi_da: 2,
                            mo_ta: '',
                          },
                        })
                      }
                    >
                      <Plus size={16} /> Thêm Gói Mới
                    </button>
                  ) : (
                    <button
                      className="btn-primary"
                      onClick={() =>
                        setCatalogModal({
                          open: true,
                          resource: 'addons',
                          isEdit: false,
                          id: null,
                          data: {
                            ten_dich_vu: '',
                            gia: 350000,
                            don_vi_tinh: 'nguoi',
                            mo_ta: '',
                          },
                        })
                      }
                    >
                      <Plus size={16} /> Thêm Dịch Vụ
                    </button>
                  )}
                </div>
              </div>

              {pricingSubTab === 'packages' ? (
                <div className="admin-table-card">
                  <div className="admin-table-scroll">
                    <table className="admin-data-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Tên Gói &amp; Mã</th>
                          <th>Giá Cơ Bản / Cọc 30%</th>
                          <th>Thời Lượng</th>
                          <th>Ảnh Photoshop</th>
                          <th>Trang Phục</th>
                          <th>Trạng Thái</th>
                          <th>Hành Động</th>
                        </tr>
                      </thead>
                      <tbody>
                        {packages.length === 0 ? (
                          <tr>
                            <td colSpan={8}>
                              <div className="admin-table-empty">
                                <Sparkles size={28} strokeWidth={1.5} aria-hidden="true" />
                                <p>Chưa có gói dịch vụ nào.</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          packages.map((pkg) => {
                            const depositAmount = Math.round((Number(pkg.gia_co_ban) || 0) * 0.3);
                            return (
                              <tr key={pkg.id}>
                                <td>
                                  <span className="admin-mono-code">#{pkg.id}</span>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <strong>{pkg.ten_goi}</strong>
                                    {pkg.ma_goi && (
                                      <span className="badge badge-gold">
                                        {String(pkg.ma_goi).toUpperCase()}
                                      </span>
                                    )}
                                  </div>
                                  {pkg.mo_ta && (
                                    <div className="admin-cell-sub admin-cell-clamp" title={pkg.mo_ta}>
                                      {pkg.mo_ta}
                                    </div>
                                  )}
                                </td>
                                <td>
                                  <div className="admin-money">{formatVnd(pkg.gia_co_ban)}</div>
                                  <div className="admin-cell-sub admin-money--brand">
                                    Cọc: {formatVnd(depositAmount)}
                                  </div>
                                </td>
                                <td className="tabular-nums">{pkg.thoi_luong_phut} phút</td>
                                <td className="tabular-nums">
                                  <span className="badge badge-sky">
                                    {pkg.so_anh_chinh_sua} ảnh
                                  </span>
                                </td>
                                <td className="tabular-nums">
                                  {pkg.so_trang_phuc_toi_da} bộ
                                </td>
                                <td>
                                  {pkg.trang_thai !== false ? (
                                    <span className="badge badge-emerald">Đang hiển thị</span>
                                  ) : (
                                    <span className="badge badge-rose">Đã ẩn</span>
                                  )}
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: '6px' }}>
                                    <button
                                      type="button"
                                      className="btn-icon-xs"
                                      aria-label={`Chỉnh sửa gói ${pkg.ten_goi}`}
                                      title="Chỉnh sửa gói"
                                      onClick={() =>
                                        setCatalogModal({
                                          open: true,
                                          resource: 'packages',
                                          isEdit: true,
                                          id: pkg.id,
                                          data: { ...pkg },
                                        })
                                      }
                                    >
                                      <Edit size={14} aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-icon-xs"
                                      aria-label={pkg.trang_thai !== false ? `Ẩn gói ${pkg.ten_goi}` : `Hiện gói ${pkg.ten_goi}`}
                                      title={pkg.trang_thai !== false ? 'Ẩn khỏi trang khách' : 'Hiển thị lại'}
                                      onClick={() =>
                                        handleToggleCatalogStatus('packages', pkg, pkg.ten_goi)
                                      }
                                    >
                                      {pkg.trang_thai !== false ? (
                                        <EyeOff size={14} aria-hidden="true" />
                                      ) : (
                                        <Eye size={14} aria-hidden="true" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-icon-xs danger"
                                      aria-label={`Xóa gói ${pkg.ten_goi}`}
                                      title="Xóa vĩnh viễn gói"
                                      onClick={() =>
                                        handleDeleteCatalogItem('packages', pkg.id, pkg.ten_goi)
                                      }
                                    >
                                      <Trash2 size={14} aria-hidden="true" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="admin-table-card">
                  <div className="admin-table-scroll">
                    <table className="admin-data-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Tên Dịch Vụ</th>
                          <th>Mô Tả</th>
                          <th>Đơn Giá</th>
                          <th>Đơn Vị Tính</th>
                          <th>Trạng Thái</th>
                          <th>Hành Động</th>
                        </tr>
                      </thead>
                      <tbody>
                        {addons.length === 0 ? (
                          <tr>
                            <td colSpan={7}>
                              <div className="admin-table-empty">
                                <Sparkles size={28} strokeWidth={1.5} aria-hidden="true" />
                                <p>Chưa có dịch vụ cộng thêm nào.</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          addons.map((add) => (
                            <tr key={add.id}>
                              <td>
                                <span className="admin-mono-code">#{add.id}</span>
                              </td>
                              <td>
                                <strong>{add.ten_dich_vu}</strong>
                              </td>
                              <td>
                                <div className="admin-cell-clamp" title={add.mo_ta || ''}>
                                  {add.mo_ta || '—'}
                                </div>
                              </td>
                              <td className="admin-money admin-money--brand">
                                +{formatVnd(add.gia)}
                              </td>
                              <td>
                                <span className="badge badge-sky">/ {add.don_vi_tinh}</span>
                              </td>
                              <td>
                                {add.trang_thai !== false ? (
                                  <span className="badge badge-emerald">Đang hiển thị</span>
                                ) : (
                                  <span className="badge badge-rose">Đã ẩn</span>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    className="btn-icon-xs"
                                    aria-label={`Chỉnh sửa dịch vụ ${add.ten_dich_vu}`}
                                    title="Chỉnh sửa dịch vụ"
                                    onClick={() =>
                                      setCatalogModal({
                                        open: true,
                                        resource: 'addons',
                                        isEdit: true,
                                        id: add.id,
                                        data: { ...add },
                                      })
                                    }
                                  >
                                    <Edit size={14} aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icon-xs"
                                    aria-label={add.trang_thai !== false ? `Ẩn dịch vụ ${add.ten_dich_vu}` : `Hiện dịch vụ ${add.ten_dich_vu}`}
                                    title={add.trang_thai !== false ? 'Ẩn khỏi trang khách' : 'Hiển thị lại'}
                                    onClick={() =>
                                      handleToggleCatalogStatus('addons', add, add.ten_dich_vu)
                                    }
                                  >
                                    {add.trang_thai !== false ? (
                                      <EyeOff size={14} aria-hidden="true" />
                                    ) : (
                                      <Eye size={14} aria-hidden="true" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icon-xs danger"
                                    aria-label={`Xóa dịch vụ ${add.ten_dich_vu}`}
                                    title="Xóa vĩnh viễn dịch vụ"
                                    onClick={() =>
                                      handleDeleteCatalogItem('addons', add.id, add.ten_dich_vu)
                                    }
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: QUẢN LÝ CONCEPT (TABLE LAYOUT ĐỒNG BỘ) */}
          {activeTab === 'quan-ly-concept' && (
            <div className="admin-tab-concepts">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">BỘ SƯU TẬP CONCEPT</div>
                  <h1 className="dashboard-main-title font-serif">
                    Danh Sách Concept Chụp Ảnh ({concepts.length})
                  </h1>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    setCatalogModal({
                      open: true,
                      resource: 'concepts',
                      isEdit: false,
                      id: null,
                      data: {
                        ten_concept: '',
                        danh_muc_id: categories[0]?.id || 1,
                        phong_chup_id: rooms[0]?.id || 1,
                        hinh_dai_dien: '/images/hero/hero-portrait.jpg',
                        mo_ta: '',
                        goi_y_trang_phuc: 'Váy trắng, trang phục dạ hội',
                        trang_thai: true,
                      },
                    })
                  }
                >
                  <Plus size={16} strokeWidth={1.75} aria-hidden="true" /> Thêm Concept Mới
                </button>
              </div>

              <div className="table-controls-bar">
                <div className="search-input-box">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="text"
                    placeholder="Tìm theo tên concept, mô tả..."
                    value={conceptSearch}
                    onChange={(e) => setConceptSearch(e.target.value)}
                  />
                </div>

                <div className="filter-select-box">
                  <select
                    value={conceptCategory}
                    onChange={(e) => setConceptCategory(e.target.value)}
                    aria-label="Lọc theo danh mục"
                  >
                    <option value="all">Tất Cả Danh Mục ({categories.length})</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.ten_danh_muc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="filter-select-box">
                  <select
                    value={conceptRoom}
                    onChange={(e) => setConceptRoom(e.target.value)}
                    aria-label="Lọc theo phòng chụp"
                  >
                    <option value="all">Tất Cả Phòng Chụp ({rooms.length})</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.ten_phong}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-table-card">
                <div className="admin-table-scroll">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Concept</th>
                        <th>Danh Mục</th>
                        <th>Phòng Chụp</th>
                        <th>Gợi Ý Trang Phục</th>
                        <th>Trạng Thái</th>
                        <th>Hành Động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAdminConcepts.length === 0 ? (
                        <tr>
                          <td colSpan={7}>
                            <div className="admin-table-empty">
                              <Palette size={28} strokeWidth={1.5} aria-hidden="true" />
                              <p>Không tìm thấy concept nào khớp với bộ lọc hiện tại.</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredAdminConcepts.map((c) => (
                          <tr key={c.id}>
                            <td>
                              <span className="admin-mono-code">#{c.id}</span>
                            </td>
                            <td>
                              <div className="admin-table-concept-cell">
                                <img
                                  src={c.hinh_dai_dien}
                                  alt={c.ten_concept}
                                  className="admin-table-thumb"
                                  loading="lazy"
                                />
                                <div style={{ minWidth: 0 }}>
                                  <strong>{c.ten_concept}</strong>
                                  {c.mo_ta && (
                                    <div className="admin-cell-sub admin-cell-clamp" title={c.mo_ta}>
                                      {c.mo_ta}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="badge badge-sky">
                                {c.danh_muc_dich_vu?.ten_danh_muc || 'Danh mục'}
                              </span>
                            </td>
                            <td>
                              <span className="badge badge-gold">
                                {c.phong_chup?.ten_phong || `Phòng 0${c.phong_chup_id}`}
                              </span>
                            </td>
                            <td>
                              <div className="admin-cell-clamp" title={c.goi_y_trang_phuc || ''}>
                                {c.goi_y_trang_phuc || '—'}
                              </div>
                            </td>
                            <td>
                              {c.trang_thai !== false ? (
                                <span className="badge badge-emerald">Đang hiển thị</span>
                              ) : (
                                <span className="badge badge-rose">Đã ẩn</span>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  type="button"
                                  className="btn-icon-xs"
                                  aria-label={`Chỉnh sửa concept ${c.ten_concept}`}
                                  title="Chỉnh sửa concept"
                                  onClick={() =>
                                    setCatalogModal({
                                      open: true,
                                      resource: 'concepts',
                                      isEdit: true,
                                      id: c.id,
                                      data: { ...c },
                                    })
                                  }
                                >
                                  <Edit size={14} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className="btn-icon-xs"
                                  aria-label={c.trang_thai !== false ? `Ẩn concept ${c.ten_concept}` : `Hiện concept ${c.ten_concept}`}
                                  title={c.trang_thai !== false ? 'Ẩn khỏi trang khách' : 'Hiển thị lại'}
                                  onClick={() =>
                                    handleToggleCatalogStatus('concepts', c, c.ten_concept)
                                  }
                                >
                                  {c.trang_thai !== false ? (
                                    <EyeOff size={14} aria-hidden="true" />
                                  ) : (
                                    <Eye size={14} aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  className="btn-icon-xs danger"
                                  aria-label={`Xóa concept ${c.ten_concept}`}
                                  title="Xóa vĩnh viễn concept"
                                  onClick={() =>
                                    handleDeleteCatalogItem('concepts', c.id, c.ten_concept)
                                  }
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: NHIẾP ẢNH GIA (TABLE LAYOUT ĐỒNG BỘ) */}
          {activeTab === 'nhiep-anh-gia' && (
            <div className="admin-tab-photographers">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">ĐỘI NGŨ NHÂN SỰ STUDIO</div>
                  <h1 className="dashboard-main-title font-serif">
                    Đội Ngũ Nhiếp Ảnh Gia ({photographers.length})
                  </h1>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    setUserModal({
                      open: true,
                      isPhotographer: true,
                      isEdit: false,
                      id: null,
                      ho_ten: '',
                      email: '',
                      so_dien_thoai: '',
                      mat_khau: '123456',
                      vai_tro: 'tho_chup',
                      anh_dai_dien: '',
                    })
                  }
                >
                  <Plus size={16} strokeWidth={1.75} aria-hidden="true" /> Thêm Nhiếp Ảnh Gia
                </button>
              </div>

              <div className="admin-table-card">
                <div className="admin-table-scroll">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Họ Tên</th>
                        <th>Email</th>
                        <th>Số Điện Thoại</th>
                        <th>Lịch Đã Nhận</th>
                        <th>Trạng Thái</th>
                        <th>Hành Động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {photographers.length === 0 ? (
                        <tr>
                          <td colSpan={7}>
                            <div className="admin-table-empty">
                              <UserCheck size={28} strokeWidth={1.5} aria-hidden="true" />
                              <p>Chưa có nhiếp ảnh gia nào trong hệ thống.</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        photographers.map((p) => {
                          const assignedCount = bookings.filter((b) => b.tho_chup_id === p.id).length;
                          return (
                            <tr key={p.id}>
                              <td>
                                <span className="admin-mono-code">#{p.id}</span>
                              </td>
                              <td>
                                <strong>{p.ho_ten}</strong>
                              </td>
                              <td>{p.email}</td>
                              <td className="tabular-nums">
                                {p.so_dien_thoai || 'Chưa cập nhật'}
                              </td>
                              <td className="tabular-nums">
                                <strong>{assignedCount}</strong> ca chụp
                              </td>
                              <td>
                                {p.trang_thai !== false ? (
                                  <span className="badge badge-emerald">
                                    <Camera size={12} aria-hidden="true" /> Sẵn Sàng Nhận Lịch
                                  </span>
                                ) : (
                                  <span className="badge badge-rose">
                                    <Lock size={12} aria-hidden="true" /> Đã Tạm Khóa
                                  </span>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    className="btn-icon-xs"
                                    aria-label={`Chỉnh sửa nhiếp ảnh gia ${p.ho_ten}`}
                                    title="Chỉnh sửa thông tin"
                                    onClick={() =>
                                      setUserModal({
                                        open: true,
                                        isPhotographer: true,
                                        isEdit: true,
                                        id: p.id,
                                        ho_ten: p.ho_ten,
                                        email: p.email,
                                        so_dien_thoai: p.so_dien_thoai || '',
                                        mat_khau: '',
                                        vai_tro: 'tho_chup',
                                        anh_dai_dien: p.anh_dai_dien || '',
                                      })
                                    }
                                  >
                                    <Edit size={14} aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icon-xs"
                                    aria-label={p.trang_thai !== false ? `Khóa nhiếp ảnh gia ${p.ho_ten}` : `Mở khóa nhiếp ảnh gia ${p.ho_ten}`}
                                    title={p.trang_thai !== false ? 'Tạm khóa tài khoản' : 'Mở khóa tài khoản'}
                                    onClick={() => handleToggleUserStatus(p, true)}
                                  >
                                    {p.trang_thai !== false ? (
                                      <Lock size={14} aria-hidden="true" />
                                    ) : (
                                      <Unlock size={14} aria-hidden="true" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-icon-xs danger"
                                    aria-label={`Xóa nhiếp ảnh gia ${p.ho_ten}`}
                                    title="Xóa vĩnh viễn nhiếp ảnh gia"
                                    onClick={() => handleDeleteUser(p.id, p.ho_ten, true)}
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: NGƯỜI DÙNG (CRUD) */}
          {activeTab === 'nguoi-dung' && (
            <div className="admin-tab-users">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">TÀI KHOẢN HỆ THỐNG</div>
                  <h1 className="dashboard-main-title font-serif">Quản Lý Người Dùng & Khách Hàng</h1>
                </div>
                <button
                  className="btn-primary"
                  onClick={() =>
                    setUserModal({
                      open: true,
                      isPhotographer: false,
                      isEdit: false,
                      id: null,
                      ho_ten: '',
                      email: '',
                      so_dien_thoai: '',
                      mat_khau: '123456',
                      vai_tro: 'khach_hang',
                      anh_dai_dien: '',
                    })
                  }
                >
                  <Plus size={16} /> Tạo Tài Khoản
                </button>
              </div>

              <div className="admin-table-card">
                <div className="admin-table-scroll">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Họ Tên</th>
                        <th>Email</th>
                        <th>Số Điện Thoại</th>
                        <th>Vai Trò</th>
                        <th>Trạng Thái</th>
                        <th>Hành Động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersList.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <span className="admin-mono-code">#{u.id}</span>
                          </td>
                          <td>
                            <strong>{u.ho_ten}</strong>
                          </td>
                          <td>{u.email}</td>
                          <td className="tabular-nums">{u.so_dien_thoai || 'Chưa cập nhật'}</td>
                          <td>
                            <span
                              className={`badge ${
                                u.vai_tro === 'quan_tri_vien'
                                  ? 'badge-gold'
                                  : u.vai_tro === 'tho_chup'
                                  ? 'badge-emerald'
                                  : 'badge-sky'
                              }`}
                            >
                              {u.vai_tro === 'quan_tri_vien' ? (
                                <>
                                  <ShieldCheck size={12} aria-hidden="true" /> Quản Trị Viên
                                </>
                              ) : u.vai_tro === 'tho_chup' ? (
                                <>
                                  <Camera size={12} aria-hidden="true" /> Nhiếp Ảnh Gia
                                </>
                              ) : (
                                <>
                                  <User size={12} aria-hidden="true" /> Khách Hàng
                                </>
                              )}
                            </span>
                          </td>
                          <td>
                            {u.trang_thai !== false ? (
                              <span className="badge badge-emerald">Hoạt động</span>
                            ) : (
                              <span className="badge badge-rose">Đã khóa</span>
                            )}
                          </td>
                          <td>
                            {u.vai_tro === 'quan_tri_vien' ? (
                              <span className="badge badge-gold" title="Tài khoản Quản trị viên được bảo vệ, không thể chỉnh sửa hoặc xóa">
                                <Lock size={12} aria-hidden="true" /> Được bảo vệ
                              </span>
                            ) : (
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  type="button"
                                  className="btn-icon-xs"
                                  aria-label={`Chỉnh sửa tài khoản ${u.ho_ten}`}
                                  title="Chỉnh sửa tài khoản"
                                  onClick={() =>
                                    setUserModal({
                                      open: true,
                                      isPhotographer: false,
                                      isEdit: true,
                                      id: u.id,
                                      ho_ten: u.ho_ten,
                                      email: u.email,
                                      so_dien_thoai: u.so_dien_thoai || '',
                                      mat_khau: '',
                                      vai_tro: u.vai_tro,
                                      anh_dai_dien: u.anh_dai_dien || '',
                                    })
                                  }
                                >
                                  <Edit size={14} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className="btn-icon-xs"
                                  aria-label={u.trang_thai !== false ? `Khóa tài khoản ${u.ho_ten}` : `Mở khóa tài khoản ${u.ho_ten}`}
                                  title={u.trang_thai !== false ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                                  onClick={() => handleToggleUserStatus(u, false)}
                                >
                                  {u.trang_thai !== false ? (
                                    <Lock size={14} aria-hidden="true" />
                                  ) : (
                                    <Unlock size={14} aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  className="btn-icon-xs danger"
                                  aria-label={`Xóa tài khoản ${u.ho_ten}`}
                                  title="Xóa vĩnh viễn tài khoản"
                                  onClick={() => handleDeleteUser(u.id, u.ho_ten, false)}
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: VOUCHER & THANH TOÁN */}
          {activeTab === 'voucher-giao-dich' && (
            <div className="admin-tab-logs">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">TÀI CHÍNH & ƯU ĐÃI</div>
                  <h1 className="dashboard-main-title font-serif">Quản Lý Voucher & Giao Dịch</h1>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <div className="subtab-pills">
                    <button
                      className={`subtab-pill ${logsSubTab === 'vouchers' ? 'active' : ''}`}
                      onClick={() => setLogsSubTab('vouchers')}
                    >
                      Kho Voucher ({vouchers.length})
                    </button>
                    <button
                      className={`subtab-pill ${logsSubTab === 'payments' ? 'active' : ''}`}
                      onClick={() => setLogsSubTab('payments')}
                    >
                      Giao Dịch ({payments.length})
                    </button>
                  </div>

                  {logsSubTab === 'vouchers' && (
                    <button
                      className="btn-primary"
                      onClick={() =>
                        setVoucherModal({
                          open: true,
                          isEdit: false,
                          id: null,
                          khach_hang_id: customerUsers[0]?.id || '',
                          gia_tri: 267000,
                          ma_voucher: `VCH-${Date.now().toString().slice(-6)}`,
                          so_thang_hieu_luc: 6,
                          han_su_dung: '',
                          da_su_dung: false,
                        })
                      }
                    >
                      <Plus size={16} /> Cấp Voucher
                    </button>
                  )}
                </div>
              </div>

              {logsSubTab === 'vouchers' && (
                <div className="admin-table-card">
                  <div className="admin-table-scroll">
                    <table className="admin-data-table">
                      <thead>
                        <tr>
                          <th>Mã Voucher</th>
                          <th>Khách Hàng</th>
                          <th>Giá Trị</th>
                          <th>Hạn Dùng</th>
                          <th>Trạng Thái</th>
                          <th>Hành Động</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vouchers.length === 0 ? (
                          <tr>
                            <td colSpan={6}>
                              <div className="admin-table-empty">
                                <Tag size={28} strokeWidth={1.5} aria-hidden="true" />
                                <p>Chưa có mã voucher nào được cấp.</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          vouchers.map((v) => {
                            const expDate = v.han_su_dung || v.ngay_het_han;
                            return (
                              <tr key={v.id}>
                                <td>
                                  <span className="admin-mono-code">{v.ma_voucher}</span>
                                </td>
                                <td>{v.khach_hang?.ho_ten || `Khách #${v.khach_hang_id}`}</td>
                                <td className="admin-money admin-money--brand">
                                  {formatVnd(v.gia_tri)}
                                </td>
                                <td className="tabular-nums">
                                  {expDate ? new Date(expDate).toLocaleDateString('vi-VN') : '—'}
                                </td>
                                <td>
                                  {v.da_su_dung ? (
                                    <span className="badge badge-rose">Đã dùng</span>
                                  ) : (
                                    <span className="badge badge-emerald">Còn hiệu lực</span>
                                  )}
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: '6px' }}>
                                    <button
                                      type="button"
                                      className="btn-icon-xs"
                                      aria-label={`Chỉnh sửa voucher ${v.ma_voucher}`}
                                      title="Chỉnh sửa voucher"
                                      onClick={() =>
                                        setVoucherModal({
                                          open: true,
                                          isEdit: true,
                                          id: v.id,
                                          khach_hang_id: v.khach_hang_id || '',
                                          gia_tri: Number(v.gia_tri || 0),
                                          ma_voucher: v.ma_voucher || '',
                                          so_thang_hieu_luc: 6,
                                          han_su_dung: expDate ? new Date(expDate).toISOString().slice(0, 10) : '',
                                          da_su_dung: Boolean(v.da_su_dung),
                                        })
                                      }
                                    >
                                      <Edit size={14} aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-icon-xs danger"
                                      aria-label={`Xóa voucher ${v.ma_voucher}`}
                                      title="Xóa voucher"
                                      onClick={() => handleDeleteVoucher(v.id)}
                                    >
                                      <Trash2 size={14} aria-hidden="true" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {logsSubTab === 'payments' && (
                <div className="admin-table-card">
                  <div className="admin-table-scroll">
                    <table className="admin-data-table">
                      <thead>
                        <tr>
                          <th>Mã GD</th>
                          <th>Đơn Đặt</th>
                          <th>Loại Thanh Toán</th>
                          <th>Số Tiền</th>
                          <th>Hình Thức</th>
                          <th>Thời Gian</th>
                          <th>Hành Động</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.length === 0 ? (
                          <tr>
                            <td colSpan={7}>
                              <div className="admin-table-empty">
                                <CreditCard size={28} strokeWidth={1.5} aria-hidden="true" />
                                <p>Chưa có giao dịch thanh toán nào được ghi nhận.</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          payments.map((pm) => {
                            const paidAt = pm.ngay_thanh_toan || pm.thoi_gian || pm.created_at;
                            const paymentTypeLabel =
                              pm.loai_thanh_toan === 'tien_coc_30'
                                ? 'Đặt cọc 30%'
                                : pm.loai_thanh_toan === 'tat_toan_70'
                                ? 'Tất toán 70%'
                                : pm.loai_thanh_toan;
                            const paymentMethodLabel =
                              pm.hinh_thuc === 'chuyen_khoan'
                                ? 'Chuyển khoản / VNPay'
                                : pm.hinh_thuc === 'tien_mat'
                                ? 'Tiền mặt'
                                : pm.hinh_thuc;
                            return (
                              <tr key={pm.id}>
                                <td>
                                  <span className="admin-mono-code">
                                    {pm.ma_giao_dich || `TXN_${pm.id}`}
                                  </span>
                                </td>
                                <td className="admin-mono-code">
                                  #{pm.don_dat_lich?.ma_don || pm.don_dat_lich_id}
                                </td>
                                <td>
                                  <span className="badge badge-sky">{paymentTypeLabel}</span>
                                </td>
                                <td className="admin-money admin-money--brand">
                                  {formatVnd(pm.so_tien)}
                                </td>
                                <td>{paymentMethodLabel}</td>
                                <td className="tabular-nums">
                                  {paidAt ? new Date(paidAt).toLocaleString('vi-VN') : '—'}
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className="btn-icon-xs danger"
                                    aria-label={`Xóa giao dịch ${pm.ma_giao_dich || pm.id}`}
                                    title="Xóa bản ghi giao dịch"
                                    onClick={() => handleDeletePayment(pm)}
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* =========================================================================
          MODALS CHO CÁC TÍNH NĂNG CRUD
          ========================================================================= */}

      {/* 1. ASSIGN PHOTOGRAPHER MODAL */}
      {assignModal.open && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setAssignModal({ open: false, booking: null, photographerId: '' })}
        >
          <div
            className="admin-modal admin-modal--sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-assign-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <div className="admin-modal-title-group">
                <div className="admin-modal-icon" aria-hidden="true">
                  <UserCheck size={20} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="admin-modal-eyebrow">Phân công nhân sự</div>
                  <h3 id="modal-assign-title" className="admin-modal-title">
                    Gán Nhiếp Ảnh Gia · #{assignModal.booking?.ma_don}
                  </h3>
                  <div className="admin-modal-subtitle">
                    Lịch chụp: {assignModal.booking?.ngay_chup}
                    {assignModal.booking?.khung_gio?.ca_chup
                      ? ` (${assignModal.booking.khung_gio.ca_chup})`
                      : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Đóng hộp thoại phân công"
                onClick={() => setAssignModal({ open: false, booking: null, photographerId: '' })}
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form className="admin-modal-form" onSubmit={handleAssignSubmit}>
              <div className="admin-modal-body">
                <div className="admin-field">
                  <label htmlFor="assign-photographer-select" className="admin-field-label">
                    Chọn Nhiếp Ảnh Gia <span className="admin-field-req">*</span>
                  </label>
                  <select
                    id="assign-photographer-select"
                    required
                    className="admin-select"
                    value={assignModal.photographerId}
                    onChange={(e) =>
                      setAssignModal({ ...assignModal, photographerId: e.target.value })
                    }
                  >
                    <option value="">-- Chọn nhiếp ảnh gia phụ trách --</option>
                    {photographers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.ho_ten} ({p.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setAssignModal({ open: false, booking: null, photographerId: '' })
                  }
                >
                  Đóng
                </button>
                <button type="submit" className="btn-primary">
                  <UserCheck size={16} strokeWidth={1.75} aria-hidden="true" />
                  Lưu Phân Công
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. BOOKING CRUD MODAL (TẠO TẠI QUẦY HOẶC SỬA ĐƠN) */}
      {bookingModal.open && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setBookingModal({ ...bookingModal, open: false })}
        >
          <div
            className="admin-modal admin-modal--lg"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-booking-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <div className="admin-modal-title-group">
                <div className="admin-modal-icon" aria-hidden="true">
                  <ClipboardList size={20} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="admin-modal-eyebrow">Quản lý đơn đặt lịch</div>
                  <h3 id="modal-booking-title" className="admin-modal-title">
                    {bookingModal.isEdit
                      ? `Chỉnh Sửa Đơn Đặt Lịch #${bookingModal.id}`
                      : 'Tạo Đơn Đặt Lịch Tại Quầy'}
                  </h3>
                  <div className="admin-modal-subtitle">
                    {bookingModal.isEdit
                      ? 'Cập nhật lịch chụp, thợ chụp hoặc trạng thái xử lý của đơn.'
                      : 'Khởi tạo nhanh lịch chụp mới cho khách đặt trực tiếp tại Studio.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Đóng hộp thoại đơn đặt lịch"
                onClick={() => setBookingModal({ ...bookingModal, open: false })}
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form className="admin-modal-form" onSubmit={handleSaveBookingModal}>
              <div className="admin-modal-body">
                {!bookingModal.isEdit && (
                  <>
                    <div className="admin-field">
                      <label htmlFor="bk-customer" className="admin-field-label">
                        Khách Hàng <span className="admin-field-req">*</span>
                      </label>
                      <select
                        id="bk-customer"
                        required
                        className="admin-select"
                        value={bookingModal.khach_hang_id}
                        onChange={(e) =>
                          setBookingModal({ ...bookingModal, khach_hang_id: e.target.value })
                        }
                      >
                        <option value="">-- Chọn khách hàng --</option>
                        {customerUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.ho_ten} ({u.email || u.so_dien_thoai})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="admin-form-grid">
                      <div className="admin-field">
                        <label htmlFor="bk-concept" className="admin-field-label">
                          Concept Chụp <span className="admin-field-req">*</span>
                        </label>
                        <select
                          id="bk-concept"
                          required
                          className="admin-select"
                          value={bookingModal.concept_id}
                          onChange={(e) =>
                            setBookingModal({ ...bookingModal, concept_id: e.target.value })
                          }
                        >
                          <option value="">-- Chọn concept --</option>
                          {concepts.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.ten_concept} ({c.phong_chup?.ten_phong || 'Phòng'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="admin-field">
                        <label htmlFor="bk-package" className="admin-field-label">
                          Gói Dịch Vụ <span className="admin-field-req">*</span>
                        </label>
                        <select
                          id="bk-package"
                          required
                          className="admin-select"
                          value={bookingModal.goi_dich_vu_id}
                          onChange={(e) =>
                            setBookingModal({ ...bookingModal, goi_dich_vu_id: e.target.value })
                          }
                        >
                          <option value="">-- Chọn gói dịch vụ --</option>
                          {packages.map((pkg) => (
                            <option key={pkg.id} value={pkg.id}>
                              {pkg.ten_goi} ({formatVnd(pkg.gia_co_ban)})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label htmlFor="bk-date" className="admin-field-label">
                      Ngày Chụp <span className="admin-field-req">*</span>
                    </label>
                    <input
                      id="bk-date"
                      type="date"
                      required
                      className="admin-input tabular-nums"
                      value={bookingModal.ngay_chup}
                      onChange={(e) =>
                        setBookingModal({ ...bookingModal, ngay_chup: e.target.value })
                      }
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="bk-slot" className="admin-field-label">
                      Khung Giờ Chụp <span className="admin-field-req">*</span>
                    </label>
                    <select
                      id="bk-slot"
                      required
                      className="admin-select"
                      value={bookingModal.khung_gio_id}
                      onChange={(e) =>
                        setBookingModal({ ...bookingModal, khung_gio_id: e.target.value })
                      }
                    >
                      {timeSlots.length > 0 ? (
                        timeSlots.map((slot) => (
                          <option key={slot.id} value={slot.id}>
                            {slot.ca_chup}: {String(slot.gio_bat_dau || '').slice(0, 5)} - {String(slot.gio_ket_thuc || '').slice(0, 5)}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="1">Ca 1: 08:30 - 10:00 (Sáng)</option>
                          <option value="2">Ca 2: 10:30 - 12:00 (Trưa)</option>
                          <option value="3">Ca 3: 13:30 - 15:00 (Chiều)</option>
                          <option value="4">Ca 4: 15:30 - 17:00 (Chiều muộn)</option>
                          <option value="5">Ca 5: 17:30 - 19:00 (Tối sớm)</option>
                          <option value="6">Ca 6: 19:30 - 21:00 (Tối)</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div className="admin-field">
                  <label htmlFor="bk-photographer" className="admin-field-label">
                    Nhiếp Ảnh Gia Chỉ Định
                  </label>
                  <select
                    id="bk-photographer"
                    className="admin-select"
                    value={bookingModal.tho_chup_id}
                    onChange={(e) =>
                      setBookingModal({ ...bookingModal, tho_chup_id: e.target.value })
                    }
                  >
                    <option value="">-- Chưa phân công (Xếp lịch sau) --</option>
                    {photographers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.ho_ten} ({p.email})
                      </option>
                    ))}
                  </select>
                </div>

                {bookingModal.isEdit ? (
                  <>
                    <div className="admin-field">
                      <label htmlFor="bk-status" className="admin-field-label">
                        Trạng Thái Đơn
                      </label>
                      <select
                        id="bk-status"
                        className="admin-select"
                        value={bookingModal.trang_thai_don}
                        onChange={(e) =>
                          setBookingModal({ ...bookingModal, trang_thai_don: e.target.value })
                        }
                      >
                        <option value="cho_thanh_toan_coc">Chờ thanh toán cọc</option>
                        <option value="da_coc">Đã cọc 30%</option>
                        <option value="dang_chup">Đang chụp</option>
                        <option value="hoan_thanh">Hoàn thành</option>
                        <option value="da_huy_hoan_coc">Đã hủy (Bảo lưu)</option>
                        <option value="da_huy_mat_coc">Đã hủy (Mất cọc)</option>
                      </select>
                    </div>

                    <div className="admin-field">
                      <label htmlFor="bk-internal-note" className="admin-field-label">
                        Ghi Chú Nội Bộ
                      </label>
                      <textarea
                        id="bk-internal-note"
                        rows={2}
                        placeholder="Ghi chú riêng cho ekip studio (không hiển thị với khách)..."
                        className="admin-textarea"
                        value={bookingModal.ghi_chu_noi_bo || ''}
                        onChange={(e) =>
                          setBookingModal({ ...bookingModal, ghi_chu_noi_bo: e.target.value })
                        }
                      />
                    </div>
                  </>
                ) : (
                  <label
                    htmlFor="chk_thu_coc"
                    className={`admin-check-card ${bookingModal.da_thu_coc ? 'is-checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      id="chk_thu_coc"
                      checked={bookingModal.da_thu_coc}
                      onChange={(e) =>
                        setBookingModal({ ...bookingModal, da_thu_coc: e.target.checked })
                      }
                    />
                    <span>
                      <span className="admin-check-title">
                        Đã thu cọc 30% trực tiếp tại quầy
                      </span>
                      <span className="admin-check-desc">
                        Tự động xác nhận đơn sang trạng thái &ldquo;Đã cọc&rdquo; ngay sau khi tạo.
                      </span>
                    </span>
                  </label>
                )}
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setBookingModal({ ...bookingModal, open: false })}
                >
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn-primary">
                  <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                  {bookingModal.isEdit ? 'Lưu Thay Đổi' : 'Xác Nhận Tạo Đơn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. CATALOG MODAL (CONCEPTS / PACKAGES / ADDONS) */}
      {catalogModal.open && (() => {
        const resourceMeta = {
          concepts: {
            eyebrow: 'Bộ sưu tập Concept',
            noun: 'Concept Chụp Ảnh',
            subtitle: 'Thiết lập tên, phòng chụp, hình đại diện và gợi ý trang phục.',
            icon: <Palette size={20} strokeWidth={1.75} />,
          },
          packages: {
            eyebrow: 'Bảng giá Studio',
            noun: 'Gói Dịch Vụ',
            subtitle: 'Cấu hình giá cơ bản, thời lượng ca chụp và quyền lợi chỉnh sửa ảnh.',
            icon: <Sparkles size={20} strokeWidth={1.75} />,
          },
          addons: {
            eyebrow: 'Dịch vụ bổ sung',
            noun: 'Dịch Vụ Cộng Thêm',
            subtitle: 'Tùy biến đơn giá và đơn vị tính cho phụ phí đi kèm buổi chụp.',
            icon: <Sparkles size={20} strokeWidth={1.75} />,
          },
        }[catalogModal.resource] || {
          eyebrow: 'Danh mục',
          noun: 'Mục Danh Mục',
          subtitle: '',
          icon: <Sparkles size={20} strokeWidth={1.75} />,
        };

        const pkgDepositPreview = Math.round((Number(catalogModal.data.gia_co_ban) || 0) * 0.3);

        return (
          <div
            className="admin-modal-backdrop"
            onClick={() => setCatalogModal({ ...catalogModal, open: false })}
          >
            <div
              className="admin-modal admin-modal--lg"
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-catalog-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal-header">
                <div className="admin-modal-title-group">
                  <div className="admin-modal-icon" aria-hidden="true">
                    {resourceMeta.icon}
                  </div>
                  <div>
                    <div className="admin-modal-eyebrow">{resourceMeta.eyebrow}</div>
                    <h3 id="modal-catalog-title" className="admin-modal-title">
                      {catalogModal.isEdit ? 'Chỉnh Sửa' : 'Thêm Mới'} {resourceMeta.noun}
                    </h3>
                    <div className="admin-modal-subtitle">{resourceMeta.subtitle}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-modal-close"
                  aria-label="Đóng hộp thoại danh mục"
                  onClick={() => setCatalogModal({ ...catalogModal, open: false })}
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              <form className="admin-modal-form" onSubmit={handleSaveCatalogItem}>
                <div className="admin-modal-body">
                  {/* Concept Fields */}
                  {catalogModal.resource === 'concepts' && (
                    <>
                      <div className="admin-field">
                        <label htmlFor="cat-concept-name" className="admin-field-label">
                          Tên Concept <span className="admin-field-req">*</span>
                        </label>
                        <input
                          id="cat-concept-name"
                          type="text"
                          required
                          placeholder="VD: Nàng Thơ Vườn Nắng, Áo Dài Cổ Điển..."
                          className="admin-input"
                          value={catalogModal.data.ten_concept || ''}
                          onChange={(e) =>
                            setCatalogModal({
                              ...catalogModal,
                              data: { ...catalogModal.data, ten_concept: e.target.value },
                            })
                          }
                        />
                      </div>

                      <div className="admin-form-grid">
                        <div className="admin-field">
                          <label htmlFor="cat-concept-cat" className="admin-field-label">
                            Danh Mục <span className="admin-field-req">*</span>
                          </label>
                          <select
                            id="cat-concept-cat"
                            className="admin-select"
                            value={catalogModal.data.danh_muc_id || 1}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: { ...catalogModal.data, danh_muc_id: Number(e.target.value) },
                              })
                            }
                          >
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.ten_danh_muc}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="admin-field">
                          <label htmlFor="cat-concept-room" className="admin-field-label">
                            Phòng Chụp <span className="admin-field-req">*</span>
                          </label>
                          <select
                            id="cat-concept-room"
                            className="admin-select"
                            value={catalogModal.data.phong_chup_id || 1}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: { ...catalogModal.data, phong_chup_id: Number(e.target.value) },
                              })
                            }
                          >
                            {rooms.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.ten_phong}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="admin-field">
                        <label htmlFor="cat-concept-img" className="admin-field-label">
                          Ảnh Đại Diện Concept <span className="admin-field-req">*</span>
                        </label>
                        <div className="admin-upload-card">
                          <div className="admin-upload-preview" aria-hidden="true">
                            {catalogModal.data.hinh_dai_dien ? (
                              <img src={catalogModal.data.hinh_dai_dien} alt="" />
                            ) : (
                              <Image size={24} strokeWidth={1.5} />
                            )}
                          </div>
                          <div className="admin-upload-controls">
                            <div className="admin-upload-actions">
                              <label
                                htmlFor="cat-concept-file-upload"
                                className={`admin-upload-btn ${
                                  uploadingConceptImage ? 'is-disabled' : ''
                                }`}
                              >
                                <Upload size={15} strokeWidth={1.75} aria-hidden="true" />
                                <span>
                                  {uploadingConceptImage
                                    ? 'Đang tải ảnh lên...'
                                    : 'Tải ảnh từ máy tính'}
                                </span>
                                <input
                                  id="cat-concept-file-upload"
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  className="admin-upload-file-input"
                                  disabled={uploadingConceptImage}
                                  onChange={handleUploadConceptImage}
                                />
                              </label>
                              <span className="admin-field-hint">JPG, PNG, WEBP · Tối đa 20MB</span>
                            </div>
                            <input
                              id="cat-concept-img"
                              type="text"
                              required
                              placeholder="Hoặc dán đường dẫn ảnh (/images/... hoặc https://...)"
                              className="admin-input"
                              value={catalogModal.data.hinh_dai_dien || ''}
                              onChange={(e) =>
                                setCatalogModal({
                                  ...catalogModal,
                                  data: { ...catalogModal.data, hinh_dai_dien: e.target.value },
                                })
                              }
                            />
                          </div>
                        </div>
                      </div>

                      <div className="admin-field">
                        <label htmlFor="cat-concept-outfit" className="admin-field-label">
                          Gợi Ý Trang Phục
                        </label>
                        <input
                          id="cat-concept-outfit"
                          type="text"
                          placeholder="VD: Váy lụa màu kem, áo dài pastel, phụ kiện ngọc trai..."
                          className="admin-input"
                          value={catalogModal.data.goi_y_trang_phuc || ''}
                          onChange={(e) =>
                            setCatalogModal({
                              ...catalogModal,
                              data: { ...catalogModal.data, goi_y_trang_phuc: e.target.value },
                            })
                          }
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="cat-concept-desc" className="admin-field-label">
                          Mô Tả Concept
                        </label>
                        <textarea
                          id="cat-concept-desc"
                          rows={3}
                          placeholder="Mô tả phong cách ánh sáng, bối cảnh và cảm xúc của concept..."
                          className="admin-textarea"
                          value={catalogModal.data.mo_ta || ''}
                          onChange={(e) =>
                            setCatalogModal({
                              ...catalogModal,
                              data: { ...catalogModal.data, mo_ta: e.target.value },
                            })
                          }
                        />
                      </div>
                    </>
                  )}

                  {/* Package Fields */}
                  {catalogModal.resource === 'packages' && (
                    <>
                      <div className="admin-form-grid">
                        <div className="admin-field">
                          <label htmlFor="cat-pkg-name" className="admin-field-label">
                            Tên Gói Chụp <span className="admin-field-req">*</span>
                          </label>
                          <input
                            id="cat-pkg-name"
                            type="text"
                            required
                            placeholder="VD: Gói Standard Editorial"
                            className="admin-input"
                            value={catalogModal.data.ten_goi || ''}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: { ...catalogModal.data, ten_goi: e.target.value },
                              })
                            }
                          />
                        </div>

                        <div className="admin-field">
                          <label htmlFor="cat-pkg-code" className="admin-field-label">
                            Mã Gói (Slug)
                          </label>
                          <input
                            id="cat-pkg-code"
                            type="text"
                            placeholder="Để trống để tự tạo (vd: couple-premium)"
                            className="admin-input admin-input--mono"
                            value={catalogModal.data.ma_goi || ''}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: { ...catalogModal.data, ma_goi: e.target.value.toLowerCase() },
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="admin-form-grid">
                        <div className="admin-field">
                          <label htmlFor="cat-pkg-price" className="admin-field-label">
                            Giá Cơ Bản (VNĐ) <span className="admin-field-req">*</span>
                          </label>
                          <input
                            id="cat-pkg-price"
                            type="number"
                            min={0}
                            step={1000}
                            required
                            className="admin-input tabular-nums"
                            value={catalogModal.data.gia_co_ban || ''}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: { ...catalogModal.data, gia_co_ban: Number(e.target.value) },
                              })
                            }
                          />
                        </div>

                        <div className="admin-field">
                          <label htmlFor="cat-pkg-duration" className="admin-field-label">
                            Thời Lượng (Phút) <span className="admin-field-req">*</span>
                          </label>
                          <input
                            id="cat-pkg-duration"
                            type="number"
                            min={15}
                            required
                            className="admin-input tabular-nums"
                            value={catalogModal.data.thoi_luong_phut || ''}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: {
                                  ...catalogModal.data,
                                  thoi_luong_phut: Number(e.target.value),
                                },
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="admin-modal-callout">
                        <span>Mức cọc VNPay 30% tự động tính cho gói này</span>
                        <strong>{formatVnd(pkgDepositPreview)}</strong>
                      </div>

                      <div className="admin-form-grid">
                        <div className="admin-field">
                          <label htmlFor="cat-pkg-photos" className="admin-field-label">
                            Số Ảnh Chỉnh Sửa <span className="admin-field-req">*</span>
                          </label>
                          <input
                            id="cat-pkg-photos"
                            type="number"
                            min={1}
                            required
                            className="admin-input tabular-nums"
                            value={catalogModal.data.so_anh_chinh_sua || ''}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: {
                                  ...catalogModal.data,
                                  so_anh_chinh_sua: Number(e.target.value),
                                },
                              })
                            }
                          />
                        </div>

                        <div className="admin-field">
                          <label htmlFor="cat-pkg-outfits" className="admin-field-label">
                            Số Trang Phục Tối Đa <span className="admin-field-req">*</span>
                          </label>
                          <input
                            id="cat-pkg-outfits"
                            type="number"
                            min={1}
                            required
                            className="admin-input tabular-nums"
                            value={catalogModal.data.so_trang_phuc_toi_da || ''}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: {
                                  ...catalogModal.data,
                                  so_trang_phuc_toi_da: Number(e.target.value),
                                },
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="admin-field">
                        <label htmlFor="cat-pkg-desc" className="admin-field-label">
                          Mô Tả Gói
                        </label>
                        <textarea
                          id="cat-pkg-desc"
                          rows={3}
                          placeholder="Tóm tắt đối tượng phù hợp và điểm nổi bật của gói..."
                          className="admin-textarea"
                          value={catalogModal.data.mo_ta || ''}
                          onChange={(e) =>
                            setCatalogModal({
                              ...catalogModal,
                              data: { ...catalogModal.data, mo_ta: e.target.value },
                            })
                          }
                        />
                      </div>
                    </>
                  )}

                  {/* Addons Fields */}
                  {catalogModal.resource === 'addons' && (
                    <>
                      <div className="admin-field">
                        <label htmlFor="cat-addon-name" className="admin-field-label">
                          Tên Dịch Vụ Thêm <span className="admin-field-req">*</span>
                        </label>
                        <input
                          id="cat-addon-name"
                          type="text"
                          required
                          placeholder="VD: Trang điểm & Làm tóc chuyên nghiệp"
                          className="admin-input"
                          value={catalogModal.data.ten_dich_vu || ''}
                          onChange={(e) =>
                            setCatalogModal({
                              ...catalogModal,
                              data: { ...catalogModal.data, ten_dich_vu: e.target.value },
                            })
                          }
                        />
                      </div>

                      <div className="admin-form-grid">
                        <div className="admin-field">
                          <label htmlFor="cat-addon-price" className="admin-field-label">
                            Đơn Giá (VNĐ) <span className="admin-field-req">*</span>
                          </label>
                          <input
                            id="cat-addon-price"
                            type="number"
                            min={0}
                            step={1000}
                            required
                            className="admin-input tabular-nums"
                            value={catalogModal.data.gia || ''}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: { ...catalogModal.data, gia: Number(e.target.value) },
                              })
                            }
                          />
                        </div>

                        <div className="admin-field">
                          <label htmlFor="cat-addon-unit" className="admin-field-label">
                            Đơn Vị Tính <span className="admin-field-req">*</span>
                          </label>
                          <select
                            id="cat-addon-unit"
                            className="admin-select"
                            value={catalogModal.data.don_vi_tinh || 'nguoi'}
                            onChange={(e) =>
                              setCatalogModal({
                                ...catalogModal,
                                data: { ...catalogModal.data, don_vi_tinh: e.target.value },
                              })
                            }
                          >
                            <option value="nguoi">người</option>
                            <option value="lan">lần</option>
                            <option value="cuon">cuốn</option>
                            <option value="anh">ảnh</option>
                          </select>
                        </div>
                      </div>

                      <div className="admin-field">
                        <label htmlFor="cat-addon-desc" className="admin-field-label">
                          Mô Tả Dịch Vụ
                        </label>
                        <textarea
                          id="cat-addon-desc"
                          rows={3}
                          placeholder="Chi tiết quyền lợi khi khách đặt kèm dịch vụ này..."
                          className="admin-textarea"
                          value={catalogModal.data.mo_ta || ''}
                          onChange={(e) =>
                            setCatalogModal({
                              ...catalogModal,
                              data: { ...catalogModal.data, mo_ta: e.target.value },
                            })
                          }
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="admin-modal-footer">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setCatalogModal({ ...catalogModal, open: false })}
                  >
                    Hủy Bỏ
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={uploadingConceptImage}
                  >
                    {uploadingConceptImage ? 'Đang Tải Ảnh...' : 'Lưu Dữ Liệu'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* 4. USER / PHOTOGRAPHER MODAL */}
      {userModal.open && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setUserModal({ ...userModal, open: false })}
        >
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-user-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <div className="admin-modal-title-group">
                <div className="admin-modal-icon" aria-hidden="true">
                  {userModal.isPhotographer ? (
                    <Camera size={20} strokeWidth={1.75} />
                  ) : (
                    <Users size={20} strokeWidth={1.75} />
                  )}
                </div>
                <div>
                  <div className="admin-modal-eyebrow">
                    {userModal.isPhotographer ? 'Đội ngũ nhân sự' : 'Tài khoản hệ thống'}
                  </div>
                  <h3 id="modal-user-title" className="admin-modal-title">
                    {userModal.isEdit
                      ? 'Chỉnh Sửa Tài Khoản'
                      : `Thêm Mới ${userModal.isPhotographer ? 'Nhiếp Ảnh Gia' : 'Người Dùng'}`}
                  </h3>
                  <div className="admin-modal-subtitle">
                    {userModal.isPhotographer
                      ? 'Cấp hồ sơ nhiếp ảnh gia để phân công lịch chụp tại Studio.'
                      : 'Quản lý thông tin đăng nhập, liên hệ và phân quyền tài khoản.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Đóng hộp thoại tài khoản"
                onClick={() => setUserModal({ ...userModal, open: false })}
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form className="admin-modal-form" onSubmit={handleSaveUserModal}>
              <div className="admin-modal-body">
                <div className="admin-field">
                  <label htmlFor="usr-name" className="admin-field-label">
                    Họ Và Tên <span className="admin-field-req">*</span>
                  </label>
                  <input
                    id="usr-name"
                    type="text"
                    required
                    placeholder="VD: Nguyễn Minh Anh"
                    className="admin-input"
                    value={userModal.ho_ten}
                    onChange={(e) => setUserModal({ ...userModal, ho_ten: e.target.value })}
                  />
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label htmlFor="usr-email" className="admin-field-label">
                      Email Đăng Nhập <span className="admin-field-req">*</span>
                    </label>
                    <input
                      id="usr-email"
                      type="email"
                      required
                      placeholder="name@studio.vn"
                      className="admin-input"
                      value={userModal.email}
                      onChange={(e) => setUserModal({ ...userModal, email: e.target.value })}
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="usr-phone" className="admin-field-label">
                      Số Điện Thoại {!userModal.isEdit && <span className="admin-field-req">*</span>}
                    </label>
                    <input
                      id="usr-phone"
                      type="tel"
                      required={!userModal.isEdit}
                      placeholder="0901234567"
                      className="admin-input tabular-nums"
                      value={userModal.so_dien_thoai}
                      onChange={(e) =>
                        setUserModal({ ...userModal, so_dien_thoai: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label htmlFor="usr-password" className="admin-field-label">
                      {userModal.isEdit ? 'Mật Khẩu Mới' : 'Mật Khẩu Khởi Tạo'}
                    </label>
                    <input
                      id="usr-password"
                      type="password"
                      placeholder={userModal.isEdit ? 'Để trống nếu giữ nguyên' : 'Mặc định 123456'}
                      className="admin-input"
                      value={userModal.mat_khau}
                      onChange={(e) => setUserModal({ ...userModal, mat_khau: e.target.value })}
                    />
                    <span className="admin-field-hint">
                      {userModal.isEdit
                        ? 'Chỉ nhập nếu bạn muốn đặt lại mật khẩu cho tài khoản này.'
                        : 'Nếu để trống, hệ thống dùng mật khẩu mặc định 123456.'}
                    </span>
                  </div>

                  {!userModal.isPhotographer && (
                    <div className="admin-field">
                      <label htmlFor="usr-role" className="admin-field-label">
                        Vai Trò Người Dùng
                      </label>
                      <select
                        id="usr-role"
                        className="admin-select"
                        value={userModal.vai_tro}
                        onChange={(e) => setUserModal({ ...userModal, vai_tro: e.target.value })}
                      >
                        <option value="khach_hang">Khách Hàng</option>
                        <option value="tho_chup">Nhiếp Ảnh Gia</option>
                        <option value="quan_tri_vien">Quản Trị Viên (Admin)</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setUserModal({ ...userModal, open: false })}
                >
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn-primary">
                  {userModal.isEdit ? 'Lưu Cập Nhật' : 'Tạo Tài Khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. VOUCHER MODAL */}
      {voucherModal.open && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setVoucherModal({ ...voucherModal, open: false })}
        >
          <div
            className="admin-modal admin-modal--sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-voucher-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <div className="admin-modal-title-group">
                <div className="admin-modal-icon" aria-hidden="true">
                  <Tag size={20} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="admin-modal-eyebrow">Tài chính &amp; Ưu đãi</div>
                  <h3 id="modal-voucher-title" className="admin-modal-title">
                    {voucherModal.isEdit ? `Chỉnh Sửa Voucher ${voucherModal.ma_voucher}` : 'Cấp Mã Voucher Cho Khách'}
                  </h3>
                  <div className="admin-modal-subtitle">
                    {voucherModal.isEdit
                      ? 'Cập nhật giá trị, hạn sử dụng hoặc trạng thái đã dùng của mã voucher.'
                      : 'Tạo mã giảm giá hoặc bảo lưu cọc gắn trực tiếp vào tài khoản khách hàng.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Đóng hộp thoại cấp voucher"
                onClick={() => setVoucherModal({ ...voucherModal, open: false })}
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form className="admin-modal-form" onSubmit={handleSaveVoucherSubmit}>
              <div className="admin-modal-body">
                {!voucherModal.isEdit && (
                  <>
                    <div className="admin-field">
                      <label htmlFor="vch-customer" className="admin-field-label">
                        Khách Hàng Nhận <span className="admin-field-req">*</span>
                      </label>
                      <select
                        id="vch-customer"
                        required
                        className="admin-select"
                        value={voucherModal.khach_hang_id}
                        onChange={(e) =>
                          setVoucherModal({ ...voucherModal, khach_hang_id: e.target.value })
                        }
                      >
                        <option value="">-- Chọn khách hàng --</option>
                        {customerUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.ho_ten} ({u.email})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="admin-field">
                      <label htmlFor="vch-code" className="admin-field-label">
                        Mã Voucher <span className="admin-field-req">*</span>
                      </label>
                      <input
                        id="vch-code"
                        type="text"
                        required
                        className="admin-input admin-input--mono"
                        value={voucherModal.ma_voucher}
                        onChange={(e) =>
                          setVoucherModal({
                            ...voucherModal,
                            ma_voucher: e.target.value.toUpperCase(),
                          })
                        }
                      />
                      <span className="admin-field-hint">
                        Tự động chuyển sang chữ in hoa để khách dễ nhập khi đặt lịch.
                      </span>
                    </div>
                  </>
                )}

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label htmlFor="vch-value" className="admin-field-label">
                      Giá Trị (VNĐ) <span className="admin-field-req">*</span>
                    </label>
                    <input
                      id="vch-value"
                      type="number"
                      min={1000}
                      step={1000}
                      required
                      className="admin-input tabular-nums"
                      value={voucherModal.gia_tri}
                      onChange={(e) =>
                        setVoucherModal({ ...voucherModal, gia_tri: Number(e.target.value) })
                      }
                    />
                  </div>

                  {voucherModal.isEdit ? (
                    <div className="admin-field">
                      <label htmlFor="vch-expiry" className="admin-field-label">
                        Hạn Sử Dụng <span className="admin-field-req">*</span>
                      </label>
                      <input
                        id="vch-expiry"
                        type="date"
                        required
                        className="admin-input tabular-nums"
                        value={voucherModal.han_su_dung}
                        onChange={(e) =>
                          setVoucherModal({ ...voucherModal, han_su_dung: e.target.value })
                        }
                      />
                    </div>
                  ) : (
                    <div className="admin-field">
                      <label htmlFor="vch-months" className="admin-field-label">
                        Hiệu Lực (Tháng) <span className="admin-field-req">*</span>
                      </label>
                      <input
                        id="vch-months"
                        type="number"
                        min={1}
                        max={36}
                        required
                        className="admin-input tabular-nums"
                        value={voucherModal.so_thang_hieu_luc}
                        onChange={(e) =>
                          setVoucherModal({
                            ...voucherModal,
                            so_thang_hieu_luc: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  )}
                </div>

                {voucherModal.isEdit && (
                  <label
                    htmlFor="vch-used"
                    className={`admin-check-card ${voucherModal.da_su_dung ? 'is-checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      id="vch-used"
                      checked={Boolean(voucherModal.da_su_dung)}
                      onChange={(e) =>
                        setVoucherModal({ ...voucherModal, da_su_dung: e.target.checked })
                      }
                    />
                    <span>
                      <span className="admin-check-title">Đánh dấu mã đã được sử dụng</span>
                      <span className="admin-check-desc">
                        Bỏ tick để kích hoạt lại voucher cho khách hàng sử dụng.
                      </span>
                    </span>
                  </label>
                )}

                <div className="admin-modal-callout">
                  <span>
                    {voucherModal.isEdit
                      ? `Giá trị ưu đãi · Hạn dùng ${voucherModal.han_su_dung || '—'}`
                      : `Giá trị ưu đãi · Hạn dùng ${voucherModal.so_thang_hieu_luc || 6} tháng`}
                  </span>
                  <strong>{formatVnd(voucherModal.gia_tri)}</strong>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setVoucherModal({ ...voucherModal, open: false })}
                >
                  Đóng
                </button>
                <button type="submit" className="btn-primary">
                  <Tag size={16} strokeWidth={1.75} aria-hidden="true" />
                  {voucherModal.isEdit ? 'Lưu Cập Nhật' : 'Cấp Voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. BOOKING DETAIL MODAL */}
      {detailBooking && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setDetailBookingId(null)}
        >
          <div
            className="admin-modal admin-modal--lg"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-booking-detail-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <div className="admin-modal-title-group">
                <div className="admin-modal-icon" aria-hidden="true">
                  <ClipboardList size={20} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="admin-modal-eyebrow">Chi tiết đơn đặt lịch</div>
                  <h3 id="modal-booking-detail-title" className="admin-modal-title">
                    Đơn #{detailBooking.ma_don}
                  </h3>
                  <div className="admin-modal-subtitle">
                    {detailBooking.khach_hang?.ho_ten || 'Khách vãng lai'} · {formatDateVn(detailBooking.ngay_chup)}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {getStatusBadge(detailBooking.trang_thai_don)}
                <button
                  type="button"
                  className="admin-modal-close"
                  aria-label="Đóng chi tiết đơn"
                  onClick={() => setDetailBookingId(null)}
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="admin-modal-body">
              <div className="booking-detail-grid">
                <div className="booking-detail-section">
                  <div className="booking-detail-section-title">Khách hàng</div>
                  <div className="booking-detail-row">
                    <span>Họ tên</span>
                    <strong>{detailBooking.khach_hang?.ho_ten || 'Khách vãng lai'}</strong>
                  </div>
                  <div className="booking-detail-row">
                    <span>Số điện thoại</span>
                    <strong className="tabular-nums">
                      {detailBooking.khach_hang?.so_dien_thoai || '—'}
                    </strong>
                  </div>
                  <div className="booking-detail-row">
                    <span>Email</span>
                    <strong>{detailBooking.khach_hang?.email || '—'}</strong>
                  </div>
                </div>

                <div className="booking-detail-section">
                  <div className="booking-detail-section-title">Thông tin buổi chụp</div>
                  <div className="booking-detail-row">
                    <span>Concept</span>
                    <strong>{detailBooking.concept?.ten_concept || '—'}</strong>
                  </div>
                  <div className="booking-detail-row">
                    <span>Gói dịch vụ</span>
                    <strong>{detailBooking.goi_dich_vu?.ten_goi || '—'}</strong>
                  </div>
                  <div className="booking-detail-row">
                    <span>Lịch hẹn</span>
                    <strong className="tabular-nums">
                      {formatDateVn(detailBooking.ngay_chup)} · {detailBooking.khung_gio?.ca_chup || 'Ca chụp'}
                    </strong>
                  </div>
                  <div className="booking-detail-row">
                    <span>Phòng chụp</span>
                    <strong>{detailBooking.phong_chup?.ten_phong || '—'}</strong>
                  </div>
                  <div className="booking-detail-row">
                    <span>Nhiếp ảnh gia</span>
                    <strong>{detailBooking.tho_chup?.ho_ten || 'Chưa phân công'}</strong>
                  </div>
                </div>
              </div>

              <div className="booking-finance-strip">
                <div className="booking-finance-box">
                  <span>Tổng giá trị đơn</span>
                  <strong>{formatVnd(detailBooking.tong_tien)}</strong>
                </div>
                <div className="booking-finance-box is-highlight">
                  <span>Tiền cọc (30%)</span>
                  <strong>{formatVnd(detailBooking.tien_coc)}</strong>
                </div>
                <div className="booking-finance-box">
                  <span>Còn lại (70%)</span>
                  <strong>
                    {detailBooking.trang_thai_thanh_toan === 'da_thanh_toan_du'
                      ? '0 đ (Đã tất toán)'
                      : formatVnd(detailBooking.tien_con_lai)}
                  </strong>
                </div>
              </div>

              {(detailBooking.ghi_chu_khach_hang || detailBooking.ghi_chu_noi_bo) && (
                <div className="booking-detail-note">
                  {detailBooking.ghi_chu_khach_hang && (
                    <div>
                      <strong>Ghi chú khách:</strong> {detailBooking.ghi_chu_khach_hang}
                    </div>
                  )}
                  {detailBooking.ghi_chu_noi_bo && (
                    <div style={{ marginTop: detailBooking.ghi_chu_khach_hang ? '4px' : 0 }}>
                      <strong>Ghi chú nội bộ:</strong> {detailBooking.ghi_chu_noi_bo}
                    </div>
                  )}
                </div>
              )}

              <div className="booking-detail-quick-actions">
                {detailBooking.trang_thai_don === 'cho_thanh_toan_coc' && (
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => handleConfirmDeposit(detailBooking.id)}
                  >
                    Duyệt Cọc 30%
                  </button>
                )}
                {!['da_huy', 'da_huy_hoan_coc', 'da_huy_mat_coc', 'hoan_thanh', 'da_hoan_thanh'].includes(
                  detailBooking.trang_thai_don
                ) && (
                  <button
                    type="button"
                    className="btn-outline-gold btn-sm"
                    onClick={() => {
                      setDetailBookingId(null);
                      setAssignModal({
                        open: true,
                        booking: detailBooking,
                        photographerId: detailBooking.tho_chup_id || '',
                      });
                    }}
                  >
                    <UserCheck size={14} aria-hidden="true" />
                    {detailBooking.tho_chup ? 'Đổi Nhiếp Ảnh Gia' : 'Gán Nhiếp Ảnh Gia'}
                  </button>
                )}
                {detailBooking.trang_thai_don === 'da_coc' && detailBooking.tho_chup && (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => handleUpdateStatus(detailBooking.id, 'dang_chup')}
                  >
                    Chuyển Sang Đang Chụp
                  </button>
                )}
                {detailBooking.trang_thai_don === 'dang_chup' && (
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => handleUpdateStatus(detailBooking.id, 'hoan_thanh')}
                  >
                    Đánh Dấu Hoàn Thành
                  </button>
                )}
                {detailBooking.trang_thai_thanh_toan === 'da_thanh_toan_coc' &&
                  !['da_huy', 'da_huy_hoan_coc', 'da_huy_mat_coc'].includes(
                    detailBooking.trang_thai_don
                  ) && (
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => handleFinalPayment(detailBooking.id)}
                    >
                      <CreditCard size={14} aria-hidden="true" />
                      Xác Nhận Tất Toán 70%
                    </button>
                  )}
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    const b = detailBooking;
                    setDetailBookingId(null);
                    setBookingModal({
                      open: true,
                      isEdit: true,
                      id: b.id,
                      khach_hang_id: b.khach_hang_id,
                      concept_id: b.concept_id,
                      goi_dich_vu_id: b.goi_dich_vu_id,
                      khung_gio_id: b.khung_gio_id,
                      ngay_chup: b.ngay_chup,
                      tho_chup_id: b.tho_chup_id || '',
                      da_thu_coc: b.trang_thai_don !== 'cho_thanh_toan_coc',
                      trang_thai_don: b.trang_thai_don,
                      ghi_chu_noi_bo: b.ghi_chu_noi_bo || '',
                    });
                  }}
                >
                  <Edit size={14} aria-hidden="true" />
                  Chỉnh Sửa Đơn
                </button>
              </div>
            </div>

            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setDetailBookingId(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
