import React, { useState, useEffect } from 'react';
import { adminApi, catalogApi } from '../api/client';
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
  Clock,
  LogOut,
  Bell,
  DollarSign,
  ClipboardCheck,
  CheckCircle2,
  Search,
  RefreshCw,
  X,
  Plus,
  Eye,
  ArrowUpRight,
  Edit,
  Trash2,
  Upload,
  CreditCard,
  Tag,
  Calendar,
  Layers,
  Palette,
  Phone,
  Mail,
  User,
  Check,
} from 'lucide-react';

export default function AdminView({ setActiveView }) {
  const { user, isAdmin, logout } = useAuth();
  const { showToast } = useToast();

  // Active Tab
  const [activeTab, setActiveTab] = useState('tong-quan');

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
  const [albums, setAlbums] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sub-tab toggles
  const [pricingSubTab, setPricingSubTab] = useState('packages'); // 'packages' | 'addons'
  const [logsSubTab, setLogsSubTab] = useState('activity'); // 'activity' | 'payments' | 'vouchers'

  // Booking filters & search
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  // 5. Album Modal (Create album or upload photo URLs)
  const [albumModal, setAlbumModal] = useState({
    open: false,
    type: 'create', // 'create' | 'upload_raw' | 'upload_final'
    albumId: null,
    donDatLichId: '',
    tieu_de: '',
    so_anh_toi_da: 20,
    photoUrlsText: '',
  });

  // 6. Voucher Modal (Cấp voucher bảo lưu / ưu đãi)
  const [voucherModal, setVoucherModal] = useState({
    open: false,
    khach_hang_id: '',
    gia_tri: 267000,
    ma_voucher: '',
    so_thang_hieu_luc: 6,
  });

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
        adminApi.getAlbums(),
        adminApi.getActivityLogs(30),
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
      if (val(9)) setAlbums(Array.isArray(val(9)) ? val(9) : []);
      if (val(10)) setActivityLogs(Array.isArray(val(10)) ? val(10) : []);
      if (val(11)) setVouchers(Array.isArray(val(11)) ? val(11) : []);
      if (val(12)) setPayments(Array.isArray(val(12)) ? val(12) : []);
      if (val(13)) setTimeSlots(Array.isArray(val(13)) ? val(13) : []);
    } catch (err) {
      showToast(err.message || 'Lỗi tải dữ liệu quản trị', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [isAdmin]);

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

  const handleDeleteBooking = async (id) => {
    if (!window.confirm(`Bạn có chắc muốn hủy/xóa đơn đặt lịch #${id}?`)) return;
    try {
      const res = await adminApi.deleteBooking(id);
      if (res.success) {
        showToast('Đã hủy/xóa đơn đặt lịch thành công!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Không thể xóa đơn', 'error');
    }
  };

  const handleSaveBookingModal = async (e) => {
    e.preventDefault();
    try {
      if (bookingModal.isEdit) {
        const payload = {
          ngay_chup: bookingModal.ngay_chup || undefined,
          khung_gio_id: bookingModal.khung_gio_id ? Number(bookingModal.khung_gio_id) : undefined,
          tho_chup_id: bookingModal.tho_chup_id ? Number(bookingModal.tho_chup_id) : undefined,
          trang_thai_don: bookingModal.trang_thai_don,
          ghi_chu_noi_bo: bookingModal.ghi_chu_noi_bo,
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
    try {
      if (isEdit) {
        const res = await adminApi.updateCatalogResource(resource, id, data);
        if (res.success) {
          showToast(`Cập nhật ${resource} thành công!`, 'success');
          setCatalogModal({ ...catalogModal, open: false });
          loadAdminData();
        }
      } else {
        const res = await adminApi.createCatalogResource(resource, data);
        if (res.success) {
          showToast(`Thêm ${resource} mới thành công!`, 'success');
          setCatalogModal({ ...catalogModal, open: false });
          loadAdminData();
        }
      }
    } catch (err) {
      showToast(err.message || 'Lỗi lưu dữ liệu', 'error');
    }
  };

  const handleDeleteCatalogItem = async (resource, id, name) => {
    if (!window.confirm(`Bạn có chắc muốn xóa/ẩn "${name}"?`)) return;
    try {
      const res = await adminApi.deleteCatalogResource(resource, id);
      if (res.success) {
        showToast(`Đã xóa/ẩn "${name}" thành công!`, 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Không thể xóa mục này', 'error');
    }
  };

  // =========================================================================
  // USERS & PHOTOGRAPHERS CRUD HANDLERS
  // =========================================================================
  const handleSaveUserModal = async (e) => {
    e.preventDefault();
    const { isPhotographer, isEdit, id, ho_ten, email, so_dien_thoai, mat_khau, vai_tro, anh_dai_dien } = userModal;
    try {
      if (isEdit) {
        const payload = {
          ho_ten,
          email,
          so_dien_thoai,
          mat_khau: matKhau || undefined,
          vai_tro: isPhotographer ? 'tho_chup' : vai_tro,
          anh_dai_dien,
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
          ho_ten,
          email,
          so_dien_thoai,
          mat_khau: mat_khau || '123456',
          vai_tro: isPhotographer ? 'tho_chup' : vai_tro,
          anh_dai_dien,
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

  const handleDeleteUser = async (id, name, isPhotographer) => {
    if (!window.confirm(`Bạn có chắc muốn xóa tài khoản "${name}"?`)) return;
    try {
      const res = isPhotographer
        ? await adminApi.deletePhotographer(id)
        : await adminApi.deleteUser(id);
      if (res.success) {
        showToast('Đã xóa tài khoản thành công!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi xóa tài khoản', 'error');
    }
  };

  // =========================================================================
  // ALBUM CRUD HANDLERS
  // =========================================================================
  const handleSaveAlbumModal = async (e) => {
    e.preventDefault();
    try {
      if (albumModal.type === 'create') {
        const res = await adminApi.createAlbum({
          don_dat_lich_id: Number(albumModal.donDatLichId),
          tieu_de: albumModal.tieu_de || undefined,
          so_anh_toi_da_duoc_chon: Number(albumModal.so_anh_toi_da),
        });
        if (res.success) {
          showToast('Đã tạo album mới cho đơn đặt lịch!', 'success');
          setAlbumModal({ ...albumModal, open: false });
          loadAdminData();
        }
      } else {
        // Upload photo URLs
        const urls = albumModal.photoUrlsText
          .split('\n')
          .map((u) => u.trim())
          .filter((u) => u.length > 5);

        if (urls.length === 0) {
          showToast('Vui lòng nhập ít nhất 1 link ảnh', 'warning');
          return;
        }

        const photosPayload = urls.map((url) => ({
          url_anh_tho: url,
          ten_file_goc: url.split('/').pop()?.split('?')[0] || 'photo.jpg',
        }));

        const res = await adminApi.uploadRawPhotos(albumModal.donDatLichId, { photos: photosPayload });
        if (res.success) {
          showToast(`Đã tải lên ${urls.length} link ảnh thô vào album!`, 'success');
          setAlbumModal({ ...albumModal, open: false });
          loadAdminData();
        }
      }
    } catch (err) {
      showToast(err.message || 'Lỗi xử lý album', 'error');
    }
  };

  const handleDeleteAlbum = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa album này cùng ảnh liên quan?')) return;
    try {
      const res = await adminApi.deleteAlbum(id);
      if (res.success) {
        showToast('Đã xóa album thành công!', 'success');
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Không thể xóa album', 'error');
    }
  };

  // =========================================================================
  // VOUCHER CRUD HANDLER
  // =========================================================================
  const handleCreateVoucherSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        khach_hang_id: Number(voucherModal.khach_hang_id),
        gia_tri: Number(voucherModal.gia_tri),
        ma_voucher: voucherModal.ma_voucher || undefined,
        so_thang_hieu_luc: Number(voucherModal.so_thang_hieu_luc),
      };
      const res = await adminApi.createVoucher(payload);
      if (res.success) {
        showToast('Đã cấp mã voucher thành công cho khách hàng!', 'success');
        setVoucherModal({ ...voucherModal, open: false });
        loadAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Lỗi cấp voucher', 'error');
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

  // =========================================================================
  // KPIs & FILTER CALCULATIONS
  // =========================================================================
  const totalDepositRevenue = bookings
    .filter((b) =>
      ['da_coc', 'da_phan_cong', 'da_chup', 'da_chot_anh', 'da_hoan_thanh'].includes(
        b.trang_thai_don
      )
    )
    .reduce((sum, b) => sum + (Number(b.tien_coc) || 0), 0);

  const pendingDepositCount = bookings.filter(
    (b) => b.trang_thai_don === 'cho_thanh_toan_coc'
  ).length;

  const upcomingShootCount = bookings.filter((b) =>
    ['da_coc', 'da_phan_cong'].includes(b.trang_thai_don)
  ).length;

  const pendingProofingCount = bookings.filter((b) =>
    ['da_chup', 'da_chot_anh'].includes(b.trang_thai_don)
  ).length;

  const filteredBookings = bookings.filter((b) => {
    const matchStatus = filterStatus === 'all' || b.trang_thai_don === filterStatus;
    const matchSearch =
      !searchQuery ||
      b.ma_don?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.khach_hang?.ho_ten?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.khach_hang?.so_dien_thoai?.includes(searchQuery);
    return matchStatus && matchSearch;
  });

  const getStatusBadge = (status) => {
    const map = {
      cho_thanh_toan_coc: { label: 'Chờ thanh toán cọc', class: 'badge-rose' },
      da_coc: { label: 'Đã cọc (Chờ xếp thợ)', class: 'badge-sky' },
      da_phan_cong: { label: 'Đã phân công thợ', class: 'badge-emerald' },
      da_chup: { label: 'Đã chụp (Duyệt ảnh)', class: 'badge-gold' },
      da_chot_anh: { label: 'Đang Photoshop', class: 'badge-sky' },
      da_hoan_thanh: { label: 'Hoàn thành', class: 'badge-emerald' },
      da_huy_hoan_coc: { label: 'Đã hủy (Bảo lưu)', class: 'badge-rose' },
      da_huy_mat_coc: { label: 'Đã hủy (Mất cọc)', class: 'badge-rose' },
    };
    const s = map[status] || { label: status, class: 'badge-gold' };
    return <span className={`badge ${s.class}`}>{s.label}</span>;
  };

  return (
    <div className="admin-layout-root">
      {/* =========================================================================
          🌿 1. SIDEBAR QUẢN TRỊ (XANH BƠ STUDIO #355328)
          ========================================================================= */}
      <aside className="admin-custom-sidebar">
        {/* Brand Header */}
        <div className="admin-brand-header">
          <div className="admin-brand-icon">
            <Camera size={20} />
          </div>
          <div className="admin-brand-text">
            <div className="admin-brand-name">Bơ Studio</div>
            <div className="admin-brand-role">QUẢN TRỊ VIÊN</div>
          </div>
        </div>

        {/* Sidebar Nav Items */}
        <nav className="admin-sidebar-nav">
          <button
            className={`admin-nav-item ${activeTab === 'tong-quan' ? 'active' : ''}`}
            onClick={() => setActiveTab('tong-quan')}
          >
            <LayoutDashboard size={18} />
            <span>Tổng quan</span>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'don-dat-lich' ? 'active' : ''}`}
            onClick={() => setActiveTab('don-dat-lich')}
          >
            <ClipboardList size={18} />
            <span>Đơn đặt lịch</span>
            {pendingDepositCount > 0 && (
              <span className="sidebar-count-badge">{pendingDepositCount}</span>
            )}
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'cong-duyet-anh' ? 'active' : ''}`}
            onClick={() => setActiveTab('cong-duyet-anh')}
          >
            <Image size={18} />
            <span>Cổng duyệt ảnh</span>
            {albums.length > 0 && (
              <span className="sidebar-count-badge" style={{ background: '#0284c7' }}>
                {albums.length}
              </span>
            )}
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'goi-dich-vu' ? 'active' : ''}`}
            onClick={() => setActiveTab('goi-dich-vu')}
          >
            <Sparkles size={18} />
            <span>Gói dịch vụ</span>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'quan-ly-concept' ? 'active' : ''}`}
            onClick={() => setActiveTab('quan-ly-concept')}
          >
            <Camera size={18} />
            <span>Quản lý Concept</span>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'nhiep-anh-gia' ? 'active' : ''}`}
            onClick={() => setActiveTab('nhiep-anh-gia')}
          >
            <UserCheck size={18} />
            <span>Nhiếp ảnh gia</span>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'nguoi-dung' ? 'active' : ''}`}
            onClick={() => setActiveTab('nguoi-dung')}
          >
            <Users size={18} />
            <span>Người dùng</span>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'nhat-ky' ? 'active' : ''}`}
            onClick={() => setActiveTab('nhat-ky')}
          >
            <Clock size={18} />
            <span>Nhật ký hoạt động</span>
          </button>
        </nav>

        {/* Sidebar Footer Buttons */}
        <div className="admin-sidebar-footer">
          <button
            className="admin-footer-btn"
            onClick={() => setActiveView('home')}
            title="Quay lại giao diện website khách hàng"
          >
            <ArrowUpRight size={16} />
            <span>Xem trang khách hàng</span>
          </button>

          <button
            className="admin-footer-btn logout"
            onClick={logout}
            title="Đăng xuất khỏi hệ thống"
          >
            <LogOut size={16} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* =========================================================================
          📄 2. MAIN CONTENT WRAPPER
          ========================================================================= */}
      <div className="admin-main-wrapper">
        {/* Top Header Bar */}
        <header className="admin-topbar">
          <div className="topbar-subtitle">
            Hệ thống Quản trị Vận hành & Cổng Duyệt Ảnh — Bơ Studio
          </div>

          <div className="topbar-actions">
            <button
              className="topbar-icon-btn"
              onClick={loadAdminData}
              title="Làm mới dữ liệu toàn hệ thống"
            >
              <RefreshCw size={16} />
            </button>

            <button className="topbar-icon-btn" title="Thông báo hệ thống">
              <Bell size={18} />
              {pendingDepositCount > 0 && <span className="topbar-dot"></span>}
            </button>

            <div className="admin-profile-pill">
              <div className="admin-avatar-circle">S</div>
              <div className="admin-profile-info">
                <div className="admin-profile-name">
                  {user?.ho_ten || 'Quản trị viên Bơ Studio'}
                </div>
                <div className="admin-profile-email">
                  {user?.email || 'admin@gmail.com'}
                </div>
              </div>
              <div className="admin-avatar-icon-small">
                <User size={14} />
              </div>
            </div>
          </div>
        </header>

        {/* Body Content */}
        <main className="admin-content-body">
          {/* TAB 1: TỔNG QUAN */}
          {activeTab === 'tong-quan' && (
            <div className="admin-tab-tongquan">
              <div className="dashboard-header-text">
                <div className="dashboard-mini-label">DASHBOARD QUẢN TRỊ</div>
                <h1 className="dashboard-main-title font-serif">
                  Tổng Quan Hoạt Động Studio
                </h1>
              </div>

              {/* 4 KPI CARDS */}
              <div className="admin-kpi-row">
                <div className="kpi-card">
                  <div className="kpi-card-header">
                    <span className="kpi-label">DOANH THU CỌC ĐÃ NHẬN</span>
                    <div className="kpi-icon-circle green">
                      <DollarSign size={16} />
                    </div>
                  </div>
                  <div className="kpi-number">
                    {new Intl.NumberFormat('vi-VN').format(
                      stats?.doanh_thu_coc || (totalDepositRevenue > 0 ? totalDepositRevenue : 1400000)
                    )}{' '}
                    VNĐ
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-card-header">
                    <span className="kpi-label">ĐƠN CẦN XÁC NHẬN</span>
                    <div className="kpi-icon-circle amber">
                      <ClipboardCheck size={16} />
                    </div>
                  </div>
                  <div className="kpi-number">{pendingDepositCount} đơn</div>
                  <div
                    className="kpi-action-link amber"
                    onClick={() => {
                      setFilterStatus('cho_thanh_toan_coc');
                      setActiveTab('don-dat-lich');
                    }}
                  >
                    Xem và duyệt cọc →
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-card-header">
                    <span className="kpi-label">LỊCH CHỤP SẮP TỚI</span>
                    <div className="kpi-icon-circle blue">
                      <Camera size={16} />
                    </div>
                  </div>
                  <div className="kpi-number">{upcomingShootCount} ca chụp</div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-card-header">
                    <span className="kpi-label">CHỜ KHÁCH DUYỆT ẢNH</span>
                    <div className="kpi-icon-circle purple">
                      <Image size={16} />
                    </div>
                  </div>
                  <div className="kpi-number">{pendingProofingCount} album</div>
                  <div
                    className="kpi-action-link purple"
                    onClick={() => setActiveTab('cong-duyet-anh')}
                  >
                    Quản lý cổng duyệt ảnh →
                  </div>
                </div>
              </div>

              {/* 2 BIỂU ĐỒ SVG KHỚP ẢNH MẪU */}
              <div className="admin-charts-row">
                <div className="chart-panel-card">
                  <div className="chart-panel-title">Doanh Thu 6 Tháng Gần Nhất</div>
                  <div className="chart-panel-subtitle">
                    Tổng doanh thu ước tính theo tháng (VND)
                  </div>

                  <div className="svg-chart-container">
                    <svg viewBox="0 0 500 220" className="chart-svg">
                      <defs>
                        <linearGradient id="avocadoGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#355328" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#355328" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      <line x1="50" y1="30" x2="480" y2="30" stroke="#ebdccb" strokeDasharray="3 3" />
                      <line x1="50" y1="80" x2="480" y2="80" stroke="#ebdccb" strokeDasharray="3 3" />
                      <line x1="50" y1="130" x2="480" y2="130" stroke="#ebdccb" strokeDasharray="3 3" />
                      <line x1="50" y1="180" x2="480" y2="180" stroke="#d5c8b8" />

                      <text x="15" y="35" className="chart-label">1tr</text>
                      <text x="15" y="85" className="chart-label">1tr</text>
                      <text x="15" y="135" className="chart-label">1tr</text>
                      <text x="15" y="185" className="chart-label">0tr</text>

                      <path
                        d="M 50 180 C 130 180, 200 180, 270 180 C 330 180, 360 178, 400 150 C 440 100, 460 60, 480 35 L 480 180 L 50 180 Z"
                        fill="url(#avocadoGradient)"
                      />
                      <path
                        d="M 50 180 C 130 180, 200 180, 270 180 C 330 180, 360 178, 400 150 C 440 100, 460 60, 480 35"
                        fill="none"
                        stroke="#355328"
                        strokeWidth="2.5"
                      />
                      <circle cx="480" cy="35" r="4.5" fill="#355328" />

                      <text x="50" y="206" className="chart-label" textAnchor="middle">Tháng 6</text>
                      <text x="135" y="206" className="chart-label" textAnchor="middle">Tháng 7</text>
                      <text x="220" y="206" className="chart-label" textAnchor="middle">Tháng 8</text>
                      <text x="305" y="206" className="chart-label" textAnchor="middle">Tháng 9</text>
                      <text x="390" y="206" className="chart-label" textAnchor="middle">Tháng 10</text>
                      <text x="475" y="206" className="chart-label" textAnchor="middle">Tháng 11</text>
                    </svg>
                  </div>
                </div>

                <div className="chart-panel-card">
                  <div className="chart-panel-title">Tỷ Trọng Gói Chụp</div>
                  <div className="chart-panel-subtitle">Phân bổ số lượt đặt theo dịch vụ</div>

                  <div className="donut-chart-container">
                    <svg viewBox="0 0 200 200" className="donut-svg">
                      <circle cx="100" cy="100" r="60" fill="transparent" stroke="#456834" strokeWidth="32" />
                      <line x1="100" y1="100" x2="160" y2="100" stroke="#fbf9f5" strokeWidth="2" />
                      <text x="75" y="95" className="donut-number">1</text>
                      <text x="155" y="105" className="donut-number-small">0</text>
                    </svg>

                    <div className="donut-legend-row">
                      <div className="legend-item">
                        <span className="dot dot-green"></span>
                        <span>Chụp Concept Nàng Thơ</span>
                      </div>
                      <div className="legend-item">
                        <span className="dot dot-white"></span>
                        <span>Chụp Couple / Kỷ Niệm</span>
                      </div>
                      <div className="legend-item">
                        <span className="dot dot-red"></span>
                        <span>Chụp Sinh Nhật</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Đơn đặt lịch mới nhất */}
              <div className="admin-recent-box">
                <div className="recent-header">
                  <h3>Đơn Đặt Lịch Mới Nhất</h3>
                  <button className="btn-link" onClick={() => setActiveTab('don-dat-lich')}>
                    Xem tất cả đơn ({bookings.length}) →
                  </button>
                </div>

                {bookings.slice(0, 5).map((b) => (
                  <div key={b.id} className="recent-row">
                    <div className="recent-info">
                      <strong>#{b.ma_don}</strong> • {b.khach_hang?.ho_ten || 'Khách vãng lai'} ({b.khach_hang?.so_dien_thoai})
                      <div className="recent-sub">
                        {b.concept?.ten_concept || 'Concept Studio'} • Ngày chụp: {b.ngay_chup}
                      </div>
                    </div>
                    <div className="recent-status">{getStatusBadge(b.trang_thai_don)}</div>
                    <div className="recent-action">
                      {b.trang_thai_don === 'cho_thanh_toan_coc' && (
                        <button
                          className="btn-primary btn-xs"
                          onClick={() => handleConfirmDeposit(b.id)}
                        >
                          Duyệt Cọc
                        </button>
                      )}
                    </div>
                  </div>
                ))}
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
                        khach_hang_id: usersList[0]?.id || '',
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

              {/* Controls */}
              <div className="table-controls-bar">
                <div className="search-input-box">
                  <Search size={16} />
                  <input
                    type="text"
                    placeholder="Tìm theo mã đơn, tên khách, số điện thoại..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="filter-select-box">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="all">Tất Cả Trạng Thái ({bookings.length})</option>
                    <option value="cho_thanh_toan_coc">Chờ thanh toán cọc ({pendingDepositCount})</option>
                    <option value="da_coc">Đã cọc 30% (Chờ xếp thợ)</option>
                    <option value="da_phan_cong">Đã phân công thợ</option>
                    <option value="da_chup">Đã chụp (Chờ khách duyệt ảnh)</option>
                    <option value="da_chot_anh">Đã chốt ảnh (Đang Photoshop)</option>
                    <option value="da_hoan_thanh">Đã hoàn thành</option>
                  </select>
                </div>
              </div>

              {/* Table */}
              <div className="admin-table-card">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>Mã Đơn</th>
                      <th>Khách Hàng</th>
                      <th>Concept & Gói</th>
                      <th>Thời Gian Chụp</th>
                      <th>Thợ Chụp</th>
                      <th>Tổng Tiền / Cọc</th>
                      <th>Trạng Thái</th>
                      <th>Hành Động</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <strong>#{b.ma_don}</strong>
                        </td>
                        <td>
                          <div>{b.khach_hang?.ho_ten || 'Khách vãng lai'}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                            {b.khach_hang?.so_dien_thoai}
                          </div>
                        </td>
                        <td>
                          <div>{b.concept?.ten_concept || 'Concept'}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                            {b.goi_dich_vu?.ten_goi}
                          </div>
                        </td>
                        <td>
                          <div>{b.ngay_chup}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                            {b.khung_gio?.ca_chup || 'Ca chụp'}
                          </div>
                        </td>
                        <td>
                          {b.tho_chup ? (
                            <span className="badge badge-emerald">
                              <UserCheck size={12} /> {b.tho_chup.ho_ten}
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
                              Chưa phân công
                            </span>
                          )}
                        </td>
                        <td>
                          <div>{new Intl.NumberFormat('vi-VN').format(b.tong_tien)} đ</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--gold-primary)' }}>
                            Cọc: {new Intl.NumberFormat('vi-VN').format(b.tien_coc)} đ
                          </div>
                        </td>
                        <td>{getStatusBadge(b.trang_thai_don)}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {b.trang_thai_don === 'cho_thanh_toan_coc' && (
                              <button
                                className="btn-primary btn-xs"
                                onClick={() => handleConfirmDeposit(b.id)}
                                title="Xác nhận khách đã cọc 30%"
                              >
                                Duyệt Cọc
                              </button>
                            )}
                            {b.trang_thai_don === 'da_coc' && (
                              <button
                                className="btn-outline-gold btn-xs"
                                onClick={() =>
                                  setAssignModal({ open: true, booking: b, photographerId: '' })
                                }
                              >
                                Gán Thợ
                              </button>
                            )}
                            {b.trang_thai_don === 'da_phan_cong' && (
                              <button
                                className="btn-secondary btn-xs"
                                onClick={() => handleUpdateStatus(b.id, 'da_chup')}
                              >
                                Đã Chụp
                              </button>
                            )}
                            {b.trang_thai_don === 'da_chot_anh' && (
                              <button
                                className="btn-primary btn-xs"
                                onClick={() => handleFinalPayment(b.id)}
                              >
                                Tất Toán 70%
                              </button>
                            )}
                            <button
                              className="btn-icon-xs"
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
                              <Edit size={14} />
                            </button>
                            <button
                              className="btn-icon-xs danger"
                              title="Xóa/Hủy đơn"
                              onClick={() => handleDeleteBooking(b.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: CỔNG DUYỆT ẢNH (CRUD ALBUMS & UPLOAD LINK ẢNH) */}
          {activeTab === 'cong-duyet-anh' && (
            <div className="admin-tab-albums">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">DUYỆT ẢNH ONLINE</div>
                  <h1 className="dashboard-main-title font-serif">Quản Lý Cổng Duyệt Ảnh Studio</h1>
                </div>
                <button
                  className="btn-primary"
                  onClick={() =>
                    setAlbumModal({
                      open: true,
                      type: 'create',
                      albumId: null,
                      donDatLichId: bookings[0]?.id || '',
                      tieu_de: 'Album Ảnh Khách Hàng',
                      so_anh_toi_da: 20,
                      photoUrlsText: '',
                    })
                  }
                >
                  <Plus size={16} /> Tạo Album Cho Đơn Mới
                </button>
              </div>

              <div className="admin-albums-grid">
                {albums.map((alb) => (
                  <div key={alb.id} className="admin-album-card">
                    <div className="album-card-header">
                      <h4>Album #{alb.id} (Đơn #{alb.don_dat_lich?.ma_don})</h4>
                      <span className="badge badge-gold">{alb.trang_thai}</span>
                    </div>
                    <p>
                      Khách hàng: <strong>{alb.don_dat_lich?.khach_hang?.ho_ten}</strong> (
                      {alb.don_dat_lich?.khach_hang?.so_dien_thoai})
                    </p>
                    <p>
                      Đã chọn: <strong>{alb.so_anh_da_chon || 0}</strong> / {alb.so_anh_toi_da_duoc_chon || 20} ảnh
                    </p>
                    <div className="album-actions-row" style={{ display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
                      <button
                        className="btn-outline-gold btn-xs"
                        onClick={() => {
                          setAlbumModal({
                            open: true,
                            type: 'upload_raw',
                            albumId: alb.id,
                            donDatLichId: alb.don_dat_lich_id,
                            tieu_de: alb.tieu_de,
                            so_anh_toi_da: alb.so_anh_toi_da_duoc_chon,
                            photoUrlsText: '',
                          });
                        }}
                      >
                        <Upload size={13} /> Nạp Link Ảnh Thô
                      </button>
                      <button
                        className="btn-secondary btn-xs"
                        onClick={() => {
                          setActiveView('albums');
                        }}
                      >
                        <Eye size={13} /> Xem Duyệt Ảnh
                      </button>
                      <button
                        className="btn-icon-xs danger"
                        onClick={() => handleDeleteAlbum(alb.id)}
                        title="Xóa Album"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}

                {albums.length === 0 && (
                  <div className="empty-state-box">
                    <Image size={40} color="var(--gold-primary)" />
                    <h3>Chưa có album nào được tạo</h3>
                    <p>Bấm nút "+ Tạo Album Cho Đơn Mới" ở trên để tạo album duyệt ảnh cho khách.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: GÓI DỊCH VỤ & DỊCH VỤ CỘNG THÊM (CRUD) */}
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
                <div className="packages-grid">
                  {packages.map((pkg) => (
                    <div key={pkg.id} className="package-card" style={{ position: 'relative' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <h3 className="package-name font-serif">{pkg.ten_goi}</h3>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn-icon-xs"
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
                            <Edit size={14} />
                          </button>
                          <button
                            className="btn-icon-xs danger"
                            onClick={() => handleDeleteCatalogItem('packages', pkg.id, pkg.ten_goi)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="package-price">
                        <span className="price-num">
                          {new Intl.NumberFormat('vi-VN').format(pkg.gia_co_ban)}
                        </span>{' '}
                        VNĐ
                      </div>
                      <p>{pkg.mo_ta}</p>
                      <div className="package-features" style={{ marginTop: '16px' }}>
                        <div>• Thời lượng: <strong>{pkg.thoi_luong_phut} phút</strong></div>
                        <div>• Số ảnh Photoshop: <strong>{pkg.so_anh_chinh_sua} ảnh</strong></div>
                        <div>• Đổi trang phục: <strong>{pkg.so_trang_phuc_toi_da} bộ</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="addons-luxury-grid">
                  {addons.map((add) => (
                    <div key={add.id} className="addon-luxury-card" style={{ position: 'relative' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <h4 style={{ fontSize: '1.1rem', color: 'var(--text-main)' }}>{add.ten_dich_vu}</h4>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn-icon-xs"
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
                            <Edit size={14} />
                          </button>
                          <button
                            className="btn-icon-xs danger"
                            onClick={() => handleDeleteCatalogItem('addons', add.id, add.ten_dich_vu)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: '8px 0 14px' }}>
                        {add.mo_ta}
                      </p>
                      <div style={{ fontWeight: '700', color: 'var(--gold-primary)', fontSize: '1.15rem' }}>
                        +{new Intl.NumberFormat('vi-VN').format(add.gia)} VNĐ / {add.don_vi_tinh}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: QUẢN LÝ CONCEPT (CRUD) */}
          {activeTab === 'quan-ly-concept' && (
            <div className="admin-tab-concepts">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">BỘ SƯU TẬP CONCEPT</div>
                  <h1 className="dashboard-main-title font-serif">Danh Sách Concept Chụp Ảnh</h1>
                </div>
                <button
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
                        hinh_dai_dien: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
                        mo_ta: '',
                        goi_y_trang_phuc: 'Váy trắng, trang phục dạ hội',
                        trang_thai: true,
                      },
                    })
                  }
                >
                  <Plus size={16} /> Thêm Concept Mới
                </button>
              </div>

              <div className="concepts-grid">
                {concepts.map((c) => (
                  <div key={c.id} className="concept-card">
                    <div className="concept-card-image">
                      <img src={c.hinh_dai_dien} alt={c.ten_concept} />
                      <div className="concept-actions-overlay" style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: '6px' }}>
                        <button
                          className="btn-icon-xs"
                          style={{ background: 'rgba(255,255,255,0.9)' }}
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
                          <Edit size={14} />
                        </button>
                        <button
                          className="btn-icon-xs danger"
                          style={{ background: 'rgba(255,255,255,0.9)' }}
                          onClick={() => handleDeleteCatalogItem('concepts', c.id, c.ten_concept)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="concept-card-content">
                      <h4 className="concept-name font-serif">{c.ten_concept}</h4>
                      <p className="concept-desc">{c.mo_ta}</p>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                        <span className="badge badge-gold">
                          {c.phong_chup?.ten_phong || `Phòng 0${c.phong_chup_id}`}
                        </span>
                        <span className="badge badge-sky">
                          {c.danh_muc_dich_vu?.ten_danh_muc || 'Danh mục'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: NHIẾP ẢNH GIA (CRUD) */}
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
                  <Plus size={16} /> Thêm Nhiếp Ảnh Gia
                </button>
              </div>

              <div className="photographers-grid">
                {photographers.map((p) => (
                  <div key={p.id} className="photographer-card" style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: '6px' }}>
                      <button
                        className="btn-icon-xs"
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
                        <Edit size={13} />
                      </button>
                      <button
                        className="btn-icon-xs danger"
                        onClick={() => handleDeleteUser(p.id, p.ho_ten, true)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="photographer-avatar">
                      <UserCheck size={32} />
                    </div>
                    <h4>{p.ho_ten}</h4>
                    <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>{p.email}</p>
                    <p style={{ color: 'var(--gold-primary)', fontWeight: '600' }}>
                      {p.so_dien_thoai || '0908 123 456'}
                    </p>
                    <div className="badge badge-emerald" style={{ marginTop: '8px' }}>
                      Sẵn Sàng Nhận Lịch
                    </div>
                  </div>
                ))}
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
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Họ Tên</th>
                      <th>Email</th>
                      <th>Số Điện Thoại</th>
                      <th>Vai Trò</th>
                      <th>Hành Động</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.map((u) => (
                      <tr key={u.id}>
                        <td>#{u.id}</td>
                        <td>
                          <strong>{u.ho_ten}</strong>
                        </td>
                        <td>{u.email}</td>
                        <td>{u.so_dien_thoai || 'Chưa cập nhật'}</td>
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
                            {u.vai_tro === 'quan_tri_vien'
                              ? '👑 Quản Trị Viên'
                              : u.vai_tro === 'tho_chup'
                              ? '📸 Nhiếp Ảnh Gia'
                              : '👤 Khách Hàng'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              className="btn-icon-xs"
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
                              <Edit size={14} />
                            </button>
                            <button
                              className="btn-icon-xs danger"
                              onClick={() => handleDeleteUser(u.id, u.ho_ten, false)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 8: NHẬT KÝ & VOUCHER & THANH TOÁN */}
          {activeTab === 'nhat-ky' && (
            <div className="admin-tab-logs">
              <div className="dashboard-header-flex">
                <div>
                  <div className="dashboard-mini-label">VẬN HÀNH & KIỂM TOÁN</div>
                  <h1 className="dashboard-main-title font-serif">Nhật Ký & Quản Lý Voucher</h1>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <div className="subtab-pills">
                    <button
                      className={`subtab-pill ${logsSubTab === 'activity' ? 'active' : ''}`}
                      onClick={() => setLogsSubTab('activity')}
                    >
                      Nhật Ký ({activityLogs.length})
                    </button>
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
                          khach_hang_id: usersList[0]?.id || '',
                          gia_tri: 267000,
                          ma_voucher: `VCH-${Date.now().toString().slice(-6)}`,
                          so_thang_hieu_luc: 6,
                        })
                      }
                    >
                      <Plus size={16} /> Cấp Voucher
                    </button>
                  )}
                </div>
              </div>

              {logsSubTab === 'activity' && (
                <div className="activity-timeline">
                  {activityLogs.map((log, lIdx) => (
                    <div key={lIdx} className="timeline-item">
                      <div className={`timeline-dot ${lIdx % 2 === 0 ? 'green' : 'blue'}`}></div>
                      <div className="timeline-content">
                        <div className="timeline-title">
                          {log.loai_hoat_dong || 'Sự kiện hệ thống'} • #{log.ma_don || log.id}
                        </div>
                        <div className="timeline-time">
                          {new Date(log.thoi_gian || log.created_at || Date.now()).toLocaleString('vi-VN')}
                        </div>
                        <div className="timeline-desc">{log.mo_ta || log.noi_dung}</div>
                      </div>
                    </div>
                  ))}

                  {activityLogs.length === 0 && (
                    <div className="empty-state-box">
                      <Clock size={40} color="var(--gold-primary)" />
                      <h3>Chưa có nhật ký ghi nhận</h3>
                    </div>
                  )}
                </div>
              )}

              {logsSubTab === 'vouchers' && (
                <div className="admin-table-card">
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
                      {vouchers.map((v) => (
                        <tr key={v.id}>
                          <td>
                            <strong>{v.ma_voucher}</strong>
                          </td>
                          <td>{v.khach_hang?.ho_ten || `Khách #${v.khach_hang_id}`}</td>
                          <td style={{ color: 'var(--gold-primary)', fontWeight: '700' }}>
                            {new Intl.NumberFormat('vi-VN').format(v.gia_tri)} đ
                          </td>
                          <td>{new Date(v.ngay_het_han).toLocaleDateString('vi-VN')}</td>
                          <td>
                            {v.da_su_dung ? (
                              <span className="badge badge-rose">Đã dùng</span>
                            ) : (
                              <span className="badge badge-emerald">Còn hiệu lực</span>
                            )}
                          </td>
                          <td>
                            <button
                              className="btn-icon-xs danger"
                              onClick={() => handleDeleteVoucher(v.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {logsSubTab === 'payments' && (
                <div className="admin-table-card">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>Mã GD</th>
                        <th>Đơn Đặt</th>
                        <th>Loại Thanh Toán</th>
                        <th>Số Tiền</th>
                        <th>Hình Thức</th>
                        <th>Thời Gian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((pm) => (
                        <tr key={pm.id}>
                          <td>
                            <strong>{pm.ma_giao_dich || `TXN_${pm.id}`}</strong>
                          </td>
                          <td>#{pm.don_dat_lich_id}</td>
                          <td>
                            <span className="badge badge-sky">{pm.loai_thanh_toan}</span>
                          </td>
                          <td style={{ color: 'var(--gold-primary)', fontWeight: '700' }}>
                            {new Intl.NumberFormat('vi-VN').format(pm.so_tien)} đ
                          </td>
                          <td>{pm.hinh_thuc}</td>
                          <td>{new Date(pm.thoi_gian || pm.created_at).toLocaleString('vi-VN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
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
          className="modal-backdrop"
          onClick={() => setAssignModal({ open: false, booking: null, photographerId: '' })}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-serif" style={{ marginBottom: '12px' }}>
              Phân Công Thợ Chụp Cho Đơn #{assignModal.booking?.ma_don}
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Lịch chụp: {assignModal.booking?.ngay_chup} ({assignModal.booking?.khung_gio?.ca_chup})
            </p>

            <form onSubmit={handleAssignSubmit}>
              <div className="form-group">
                <label>Chọn Nhiếp Ảnh Gia:</label>
                <select
                  required
                  className="form-control form-control-no-icon"
                  value={assignModal.photographerId}
                  onChange={(e) =>
                    setAssignModal({ ...assignModal, photographerId: e.target.value })
                  }
                >
                  <option value="">-- Danh Sách Nhiếp Ảnh Gia --</option>
                  {photographers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.ho_ten} ({p.email})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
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
          className="modal-backdrop"
          onClick={() => setBookingModal({ ...bookingModal, open: false })}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <h3 className="font-serif" style={{ marginBottom: '16px' }}>
              {bookingModal.isEdit ? `Chỉnh Sửa Đơn Đặt Lịch #${bookingModal.id}` : 'Tạo Đơn Đặt Lịch Tại Quầy'}
            </h3>

            <form onSubmit={handleSaveBookingModal}>
              {!bookingModal.isEdit && (
                <>
                  <div className="form-group">
                    <label>Khách Hàng:</label>
                    <select
                      required
                      className="form-control form-control-no-icon"
                      value={bookingModal.khach_hang_id}
                      onChange={(e) => setBookingModal({ ...bookingModal, khach_hang_id: e.target.value })}
                    >
                      <option value="">-- Chọn Khách Hàng --</option>
                      {usersList.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.ho_ten} ({u.email || u.so_dien_thoai})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Concept Chụp:</label>
                    <select
                      required
                      className="form-control form-control-no-icon"
                      value={bookingModal.concept_id}
                      onChange={(e) => setBookingModal({ ...bookingModal, concept_id: e.target.value })}
                    >
                      <option value="">-- Chọn Concept --</option>
                      {concepts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.ten_concept} ({c.phong_chup?.ten_phong || 'Phòng'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Gói Dịch Vụ:</label>
                    <select
                      required
                      className="form-control form-control-no-icon"
                      value={bookingModal.goi_dich_vu_id}
                      onChange={(e) => setBookingModal({ ...bookingModal, goi_dich_vu_id: e.target.value })}
                    >
                      <option value="">-- Chọn Gói Dịch Vụ --</option>
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.ten_goi} ({new Intl.NumberFormat('vi-VN').format(pkg.gia_co_ban)} đ)
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Ngày Chụp:</label>
                  <input
                    type="date"
                    required
                    className="form-control form-control-no-icon"
                    value={bookingModal.ngay_chup}
                    onChange={(e) => setBookingModal({ ...bookingModal, ngay_chup: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Khung Giờ Chụp:</label>
                  <select
                    required
                    className="form-control form-control-no-icon"
                    value={bookingModal.khung_gio_id}
                    onChange={(e) => setBookingModal({ ...bookingModal, khung_gio_id: e.target.value })}
                  >
                    <option value="1">Ca 1: 08:30 - 10:00 (Sáng)</option>
                    <option value="2">Ca 2: 10:30 - 12:00 (Trưa)</option>
                    <option value="3">Ca 3: 13:30 - 15:00 (Chiều)</option>
                    <option value="4">Ca 4: 15:30 - 17:00 (Chiều muộn)</option>
                    <option value="5">Ca 5: 17:30 - 19:00 (Tối sớm)</option>
                    <option value="6">Ca 6: 19:30 - 21:00 (Tối)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Nhiếp Ảnh Gia Chỉ Định (Tùy chọn):</label>
                <select
                  className="form-control form-control-no-icon"
                  value={bookingModal.tho_chup_id}
                  onChange={(e) => setBookingModal({ ...bookingModal, tho_chup_id: e.target.value })}
                >
                  <option value="">-- Chưa Phân Công --</option>
                  {photographers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.ho_ten} ({p.email})
                    </option>
                  ))}
                </select>
              </div>

              {bookingModal.isEdit ? (
                <div className="form-group">
                  <label>Trạng Thái Đơn:</label>
                  <select
                    className="form-control form-control-no-icon"
                    value={bookingModal.trang_thai_don}
                    onChange={(e) => setBookingModal({ ...bookingModal, trang_thai_don: e.target.value })}
                  >
                    <option value="cho_thanh_toan_coc">Chờ thanh toán cọc</option>
                    <option value="da_coc">Đã cọc 30%</option>
                    <option value="da_phan_cong">Đã phân công thợ</option>
                    <option value="da_chup">Đã chụp (Duyệt ảnh)</option>
                    <option value="da_chot_anh">Đang Photoshop</option>
                    <option value="da_hoan_thanh">Hoàn thành</option>
                    <option value="da_huy_hoan_coc">Đã hủy (Bảo lưu)</option>
                    <option value="da_huy_mat_coc">Đã hủy (Mất cọc)</option>
                  </select>
                </div>
              ) : (
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
                  <input
                    type="checkbox"
                    id="chk_thu_coc"
                    checked={bookingModal.da_thu_coc}
                    onChange={(e) => setBookingModal({ ...bookingModal, da_thu_coc: e.target.checked })}
                  />
                  <label htmlFor="chk_thu_coc" style={{ marginBottom: 0, cursor: 'pointer' }}>
                    Khách đã thanh toán tiền cọc 30% trực tiếp tại quầy (chuyển sang "Đã cọc")
                  </label>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setBookingModal({ ...bookingModal, open: false })}
                >
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn-primary">
                  {bookingModal.isEdit ? 'Lưu Thay Đổi' : 'Xác Nhận Tạo Đơn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. CATALOG MODAL (CONCEPTS / PACKAGES / ADDONS) */}
      {catalogModal.open && (
        <div
          className="modal-backdrop"
          onClick={() => setCatalogModal({ ...catalogModal, open: false })}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
            <h3 className="font-serif" style={{ marginBottom: '16px' }}>
              {catalogModal.isEdit ? 'Chỉnh Sửa' : 'Thêm Mới'} {catalogModal.resource.toUpperCase()}
            </h3>

            <form onSubmit={handleSaveCatalogItem}>
              {/* Concept Fields */}
              {catalogModal.resource === 'concepts' && (
                <>
                  <div className="form-group">
                    <label>Tên Concept:</label>
                    <input
                      type="text"
                      required
                      className="form-control form-control-no-icon"
                      value={catalogModal.data.ten_concept || ''}
                      onChange={(e) =>
                        setCatalogModal({
                          ...catalogModal,
                          data: { ...catalogModal.data, ten_concept: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div className="form-group">
                      <label>Danh Mục:</label>
                      <select
                        className="form-control form-control-no-icon"
                        value={catalogModal.data.danh_muc_id || 1}
                        onChange={(e) =>
                          setCatalogModal({
                            ...catalogModal,
                            data: { ...catalogModal.data, danh_muc_id: Number(e.target.value) },
                          })
                        }
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>{cat.ten_danh_muc}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Phòng Chụp:</label>
                      <select
                        className="form-control form-control-no-icon"
                        value={catalogModal.data.phong_chup_id || 1}
                        onChange={(e) =>
                          setCatalogModal({
                            ...catalogModal,
                            data: { ...catalogModal.data, phong_chup_id: Number(e.target.value) },
                          })
                        }
                      >
                        {rooms.map((r) => (
                          <option key={r.id} value={r.id}>{r.ten_phong}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Link Ảnh Đại Diện:</label>
                    <input
                      type="text"
                      required
                      className="form-control form-control-no-icon"
                      value={catalogModal.data.hinh_dai_dien || ''}
                      onChange={(e) =>
                        setCatalogModal({
                          ...catalogModal,
                          data: { ...catalogModal.data, hinh_dai_dien: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Mô Tả Concept:</label>
                    <textarea
                      rows="3"
                      className="form-control form-control-no-icon"
                      value={catalogModal.data.mo_ta || ''}
                      onChange={(e) =>
                        setCatalogModal({
                          ...catalogModal,
                          data: { ...catalogModal.data, mo_ta: e.target.value },
                        })
                      }
                    ></textarea>
                  </div>
                </>
              )}

              {/* Package Fields */}
              {catalogModal.resource === 'packages' && (
                <>
                  <div className="form-group">
                    <label>Tên Gói Chụp:</label>
                    <input
                      type="text"
                      required
                      className="form-control form-control-no-icon"
                      value={catalogModal.data.ten_goi || ''}
                      onChange={(e) =>
                        setCatalogModal({
                          ...catalogModal,
                          data: { ...catalogModal.data, ten_goi: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div className="form-group">
                      <label>Giá Cơ Bản (VNĐ):</label>
                      <input
                        type="number"
                        required
                        className="form-control form-control-no-icon"
                        value={catalogModal.data.gia_co_ban || ''}
                        onChange={(e) =>
                          setCatalogModal({
                            ...catalogModal,
                            data: { ...catalogModal.data, gia_co_ban: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Thời Lượng (Phút):</label>
                      <input
                        type="number"
                        required
                        className="form-control form-control-no-icon"
                        value={catalogModal.data.thoi_luong_phut || ''}
                        onChange={(e) =>
                          setCatalogModal({
                            ...catalogModal,
                            data: { ...catalogModal.data, thoi_luong_phut: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div className="form-group">
                      <label>Số Ảnh Chỉnh Sửa:</label>
                      <input
                        type="number"
                        required
                        className="form-control form-control-no-icon"
                        value={catalogModal.data.so_anh_chinh_sua || ''}
                        onChange={(e) =>
                          setCatalogModal({
                            ...catalogModal,
                            data: { ...catalogModal.data, so_anh_chinh_sua: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Số Trang Phục Tối Đa:</label>
                      <input
                        type="number"
                        required
                        className="form-control form-control-no-icon"
                        value={catalogModal.data.so_trang_phuc_toi_da || ''}
                        onChange={(e) =>
                          setCatalogModal({
                            ...catalogModal,
                            data: { ...catalogModal.data, so_trang_phuc_toi_da: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Mô Tả Gói:</label>
                    <textarea
                      rows="3"
                      className="form-control form-control-no-icon"
                      value={catalogModal.data.mo_ta || ''}
                      onChange={(e) =>
                        setCatalogModal({
                          ...catalogModal,
                          data: { ...catalogModal.data, mo_ta: e.target.value },
                        })
                      }
                    ></textarea>
                  </div>
                </>
              )}

              {/* Addons Fields */}
              {catalogModal.resource === 'addons' && (
                <>
                  <div className="form-group">
                    <label>Tên Dịch Vụ Thêm:</label>
                    <input
                      type="text"
                      required
                      className="form-control form-control-no-icon"
                      value={catalogModal.data.ten_dich_vu || ''}
                      onChange={(e) =>
                        setCatalogModal({
                          ...catalogModal,
                          data: { ...catalogModal.data, ten_dich_vu: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div className="form-group">
                      <label>Giá Dịch Vụ (VNĐ):</label>
                      <input
                        type="number"
                        required
                        className="form-control form-control-no-icon"
                        value={catalogModal.data.gia || ''}
                        onChange={(e) =>
                          setCatalogModal({
                            ...catalogModal,
                            data: { ...catalogModal.data, gia: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Đơn Vị Tính:</label>
                      <select
                        className="form-control form-control-no-icon"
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

                  <div className="form-group">
                    <label>Mô Tả Dịch Vụ:</label>
                    <textarea
                      rows="3"
                      className="form-control form-control-no-icon"
                      value={catalogModal.data.mo_ta || ''}
                      onChange={(e) =>
                        setCatalogModal({
                          ...catalogModal,
                          data: { ...catalogModal.data, mo_ta: e.target.value },
                        })
                      }
                    ></textarea>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCatalogModal({ ...catalogModal, open: false })}
                >
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn-primary">
                  Lưu Dữ Liệu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. USER / PHOTOGRAPHER MODAL */}
      {userModal.open && (
        <div
          className="modal-backdrop"
          onClick={() => setUserModal({ ...userModal, open: false })}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <h3 className="font-serif" style={{ marginBottom: '16px' }}>
              {userModal.isEdit ? 'Chỉnh Sửa Tài Khoản' : `Tạo Mới ${userModal.isPhotographer ? 'Nhiếp Ảnh Gia' : 'Người Dùng'}`}
            </h3>

            <form onSubmit={handleSaveUserModal}>
              <div className="form-group">
                <label>Họ Và Tên:</label>
                <input
                  type="text"
                  required
                  className="form-control form-control-no-icon"
                  value={userModal.ho_ten}
                  onChange={(e) => setUserModal({ ...userModal, ho_ten: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Email Đăng Nhập:</label>
                <input
                  type="email"
                  required
                  className="form-control form-control-no-icon"
                  value={userModal.email}
                  onChange={(e) => setUserModal({ ...userModal, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Số Điện Thoại:</label>
                <input
                  type="tel"
                  className="form-control form-control-no-icon"
                  value={userModal.so_dien_thoai}
                  onChange={(e) => setUserModal({ ...userModal, so_dien_thoai: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>{userModal.isEdit ? 'Mật Khẩu Mới (Để trống nếu không đổi):' : 'Mật Khẩu (Mặc định 123456):'}</label>
                <input
                  type="password"
                  placeholder={userModal.isEdit ? 'Không đổi mật khẩu' : '123456'}
                  className="form-control form-control-no-icon"
                  value={userModal.mat_khau}
                  onChange={(e) => setUserModal({ ...userModal, mat_khau: e.target.value })}
                />
              </div>

              {!userModal.isPhotographer && (
                <div className="form-group">
                  <label>Vai Trò Người Dùng:</label>
                  <select
                    className="form-control form-control-no-icon"
                    value={userModal.vai_tro}
                    onChange={(e) => setUserModal({ ...userModal, vai_tro: e.target.value })}
                  >
                    <option value="khach_hang">Khách Hàng</option>
                    <option value="tho_chup">Nhiếp Ảnh Gia</option>
                    <option value="quan_tri_vien">Quản Trị Viên (Admin)</option>
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setUserModal({ ...userModal, open: false })}
                >
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn-primary">
                  {userModal.isEdit ? 'Cập Nhật' : 'Tạo Mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. ALBUM MODAL (CREATE / UPLOAD LINKS) */}
      {albumModal.open && (
        <div
          className="modal-backdrop"
          onClick={() => setAlbumModal({ ...albumModal, open: false })}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
            <h3 className="font-serif" style={{ marginBottom: '16px' }}>
              {albumModal.type === 'create' ? 'Tạo Album Duyệt Ảnh Cho Đơn Đặt Lịch' : 'Nạp Link Ảnh Thô Vào Album'}
            </h3>

            <form onSubmit={handleSaveAlbumModal}>
              {albumModal.type === 'create' ? (
                <>
                  <div className="form-group">
                    <label>Chọn Đơn Đặt Lịch:</label>
                    <select
                      required
                      className="form-control form-control-no-icon"
                      value={albumModal.donDatLichId}
                      onChange={(e) => setAlbumModal({ ...albumModal, donDatLichId: e.target.value })}
                    >
                      <option value="">-- Chọn Đơn Đặt Lịch --</option>
                      {bookings.map((b) => (
                        <option key={b.id} value={b.id}>
                          #{b.ma_don} - {b.khach_hang?.ho_ten} ({b.concept?.ten_concept})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Tiêu Đề Album:</label>
                    <input
                      type="text"
                      className="form-control form-control-no-icon"
                      value={albumModal.tieu_de}
                      onChange={(e) => setAlbumModal({ ...albumModal, tieu_de: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Số Lượng Ảnh Tối Đa Khách Được Chọn (Gói):</label>
                    <input
                      type="number"
                      required
                      className="form-control form-control-no-icon"
                      value={albumModal.so_anh_toi_da}
                      onChange={(e) => setAlbumModal({ ...albumModal, so_anh_toi_da: Number(e.target.value) })}
                    />
                  </div>
                </>
              ) : (
                <>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
                    Dán danh sách các link ảnh thô (mỗi link trên 1 dòng) để nạp vào album cho khách duyệt chọn:
                  </p>
                  <div className="form-group">
                    <label>Danh Sách URL Ảnh (Mỗi dòng 1 link):</label>
                    <textarea
                      rows="8"
                      required
                      placeholder="https://images.unsplash.com/photo-1...&#10;https://images.unsplash.com/photo-2..."
                      className="form-control form-control-no-icon"
                      value={albumModal.photoUrlsText}
                      onChange={(e) => setAlbumModal({ ...albumModal, photoUrlsText: e.target.value })}
                    ></textarea>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setAlbumModal({ ...albumModal, open: false })}
                >
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn-primary">
                  {albumModal.type === 'create' ? 'Tạo Album' : 'Tải Lên Danh Sách Ảnh'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. VOUCHER MODAL */}
      {voucherModal.open && (
        <div
          className="modal-backdrop"
          onClick={() => setVoucherModal({ ...voucherModal, open: false })}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <h3 className="font-serif" style={{ marginBottom: '16px' }}>Cấp Mã Voucher Cho Khách</h3>

            <form onSubmit={handleCreateVoucherSubmit}>
              <div className="form-group">
                <label>Khách Hàng Nhận:</label>
                <select
                  required
                  className="form-control form-control-no-icon"
                  value={voucherModal.khach_hang_id}
                  onChange={(e) => setVoucherModal({ ...voucherModal, khach_hang_id: e.target.value })}
                >
                  <option value="">-- Chọn Khách Hàng --</option>
                  {usersList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.ho_ten} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Mã Voucher (Tự động hoặc tùy chỉnh):</label>
                <input
                  type="text"
                  required
                  className="form-control form-control-no-icon"
                  value={voucherModal.ma_voucher}
                  onChange={(e) => setVoucherModal({ ...voucherModal, ma_voucher: e.target.value.toUpperCase() })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group">
                  <label>Giá Trị Voucher (VNĐ):</label>
                  <input
                    type="number"
                    required
                    className="form-control form-control-no-icon"
                    value={voucherModal.gia_tri}
                    onChange={(e) => setVoucherModal({ ...voucherModal, gia_tri: Number(e.target.value) })}
                  />
                </div>

                <div className="form-group">
                  <label>Thời Hạn (Số Tháng):</label>
                  <input
                    type="number"
                    required
                    className="form-control form-control-no-icon"
                    value={voucherModal.so_thang_hieu_luc}
                    onChange={(e) => setVoucherModal({ ...voucherModal, so_thang_hieu_luc: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setVoucherModal({ ...voucherModal, open: false })}
                >
                  Đóng
                </button>
                <button type="submit" className="btn-primary">
                  Cấp Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
