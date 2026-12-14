import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Camera,
  Calendar,
  User,
  LogOut,
  Shield,
  FolderKanban,
  ChevronDown,
  Menu,
  X,
  Home,
  Layers,
  Tag,
  DoorOpen,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang Chủ', icon: Home },
  { id: 'concepts', label: 'Concept & Portfolio', icon: Layers },
  { id: 'pricing', label: 'Bảng Giá', icon: Tag },
  { id: 'rooms', label: 'Phòng Chụp', icon: DoorOpen },
];

export default function Navbar({ activeView, setActiveView }) {
  const { user, logout, openAuthModal, isAdmin } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 16);
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(scrollable > 0 ? Math.min(1, Math.max(0, y / scrollable)) : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleNavClick = (view) => {
    setActiveView(view);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    logout();
  };

  const renderRoleBadge = (role) => {
    if (role === 'quan_tri_vien') {
      return (
        <span className="badge badge-gold user-dropdown-role">
          <Shield size={13} aria-hidden="true" /> Quản Trị Viên
        </span>
      );
    }
    if (role === 'tho_chup') {
      return (
        <span className="badge badge-brand user-dropdown-role">
          <Camera size={13} aria-hidden="true" /> Nhiếp Ảnh Gia
        </span>
      );
    }
    return (
      <span className="badge badge-brand user-dropdown-role">
        <User size={13} aria-hidden="true" /> Khách Hàng
      </span>
    );
  };

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div
        className="navbar-scroll-progress"
        style={{ transform: `scaleX(${scrollProgress})` }}
        aria-hidden="true"
      />
      <div className="container navbar-inner">
        {/* Brand Wordmark */}
        <button
          type="button"
          className="brand-logo"
          onClick={() => handleNavClick('home')}
          aria-label="Bơ Photo Studio — Về trang chủ"
        >
          <span className="brand-wordmark">
            <span className="brand-title">
              Bơ Photo <span className="brand-highlight">Studio</span>
            </span>
            <span className="brand-tagline">Saigon Atelier</span>
          </span>
        </button>

        {/* Desktop Primary Navigation */}
        <nav className="nav-links" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeView === item.id ? 'active' : ''}`}
              aria-current={activeView === item.id ? 'page' : undefined}
              onClick={() => handleNavClick(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Action Cluster */}
        <div className="nav-actions">
          <button
            type="button"
            className="btn-primary nav-cta-btn"
            onClick={() => handleNavClick('booking')}
          >
            <Calendar size={16} strokeWidth={1.85} aria-hidden="true" />
            <span>Đặt Lịch Ngay</span>
          </button>

          {!user ? (
            <button
              type="button"
              className="btn-secondary nav-desktop-only"
              onClick={() => openAuthModal('login')}
            >
              <User size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Đăng Nhập</span>
            </button>
          ) : (
            <div className="user-menu-wrapper" ref={menuRef}>
              <button
                type="button"
                className="user-btn"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                aria-label="Tài khoản cá nhân"
              >
                <span className="user-avatar" aria-hidden="true">
                  {user.ho_ten ? user.ho_ten.charAt(0).toUpperCase() : 'U'}
                </span>
                <span className="user-name-text">{user.ho_ten}</span>
                <ChevronDown size={15} className="user-chevron" aria-hidden="true" />
              </button>

              {dropdownOpen && (
                <div className="user-dropdown" role="menu">
                  <div className="user-dropdown-header">
                    <div className="user-dropdown-name">{user.ho_ten}</div>
                    <div className="user-dropdown-email">{user.email}</div>
                    {renderRoleBadge(user.vai_tro)}
                  </div>

                  <div className="user-dropdown-nav">
                    {!isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        className={`user-dropdown-item ${activeView === 'my-bookings' ? 'active-item' : ''}`}
                        onClick={() => handleNavClick('my-bookings')}
                      >
                        <FolderKanban size={17} strokeWidth={1.75} aria-hidden="true" />
                        <span className="dropdown-item-text">
                          <span className="dropdown-item-title">Lịch Hẹn & Voucher Của Tôi</span>
                          <span className="dropdown-item-sub">Theo dõi đơn, đổi ngày & mã bảo lưu</span>
                        </span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        className={`user-dropdown-item admin-link ${activeView === 'admin' ? 'active-item' : ''}`}
                        onClick={() => handleNavClick('admin')}
                      >
                        <Shield size={17} strokeWidth={1.75} aria-hidden="true" />
                        <span className="dropdown-item-text">
                          <span className="dropdown-item-title">Quản Trị Studio (Admin)</span>
                          <span className="dropdown-item-sub">Duyệt cọc, phân công thợ & doanh thu</span>
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="user-dropdown-footer">
                    <button
                      type="button"
                      role="menuitem"
                      className="user-dropdown-item danger"
                      onClick={handleLogout}
                    >
                      <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
                      <span className="dropdown-item-title">Đăng Xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            className="nav-mobile-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
          >
            {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <div id="mobile-nav-drawer" className={`mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}>
        <nav className="mobile-nav-links" aria-label="Điều hướng di động">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-nav-link ${activeView === item.id ? 'active' : ''}`}
                aria-current={activeView === item.id ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {user && (
            <>
              <div className="mobile-divider" />
              {!isAdmin && (
                <button
                  type="button"
                  className={`mobile-nav-link ${activeView === 'my-bookings' ? 'active' : ''}`}
                  onClick={() => handleNavClick('my-bookings')}
                >
                  <FolderKanban size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>Lịch Hẹn & Voucher Của Tôi</span>
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  className={`mobile-nav-link ${activeView === 'admin' ? 'active' : ''}`}
                  onClick={() => handleNavClick('admin')}
                >
                  <Shield size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>Quản Trị Studio (Admin)</span>
                </button>
              )}
              <button
                type="button"
                className="mobile-nav-link danger"
                onClick={handleLogout}
              >
                <LogOut size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>Đăng Xuất</span>
              </button>
            </>
          )}
        </nav>

        <div className="mobile-drawer-actions">
          <button
            type="button"
            className="btn-primary btn-block"
            onClick={() => handleNavClick('booking')}
          >
            <Calendar size={16} strokeWidth={1.85} aria-hidden="true" />
            <span>Đặt Lịch Ngay</span>
          </button>
          {!user && (
            <button
              type="button"
              className="btn-secondary btn-block"
              onClick={() => {
                setMobileMenuOpen(false);
                openAuthModal('login');
              }}
            >
              <User size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Đăng Nhập / Đăng Ký</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
