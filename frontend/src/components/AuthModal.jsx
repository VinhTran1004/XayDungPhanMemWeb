import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  X,
  Lock,
  Mail,
  User,
  Phone,
  Camera,
  ShieldCheck,
  Shield,
  Eye,
  EyeOff,
} from 'lucide-react';

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '927881930467-hsg8kngp4lb87v8ss4mmr1rlgsbabim4.apps.googleusercontent.com';

const FACEBOOK_APP_ID =
  import.meta.env.VITE_FACEBOOK_APP_ID || '4290231294611035';

export default function AuthModal({ onAdminLogin }) {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    login,
    loginWithGoogle,
    register,
  } = useAuth();

  const [loading, setLoading] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const googleBtnRef = useRef(null);
  const authCallbacksRef = useRef({ loginWithGoogle, onAdminLogin });

  useEffect(() => {
    authCallbacksRef.current = { loginWithGoogle, onAdminLogin };
  }, [loginWithGoogle, onAdminLogin]);

  // Form states
  const [email, setEmail] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [hoTen, setHoTen] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');

  // Đóng modal bằng phím Escape
  useEffect(() => {
    if (!isAuthModalOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !loading) {
        closeAuthModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, loading, closeAuthModal]);

  // Khởi tạo và render nút Google Sign-In mỗi khi mở modal hoặc chuyển tab
  useEffect(() => {
    if (!isAuthModalOpen || !GOOGLE_CLIENT_ID) return undefined;

    let cancelled = false;
    let retryTimer = null;

    const handleGoogleCredential = async (response) => {
      if (!response?.credential) return;
      setLoading(true);
      try {
        const { loginWithGoogle: doGoogleLogin, onAdminLogin: notifyAdmin } =
          authCallbacksRef.current;
        const res = await doGoogleLogin(response.credential);
        if (res?.user?.vai_tro === 'quan_tri_vien' && notifyAdmin) {
          notifyAdmin();
        }
      } catch {
        // Đã hiển thị toast lỗi trong AuthContext
      } finally {
        setLoading(false);
      }
    };

    const renderGoogleButton = () => {
      if (cancelled || !googleBtnRef.current) return;
      if (!window.google?.accounts?.id) {
        retryTimer = setTimeout(renderGoogleButton, 250);
        return;
      }

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential,
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: authModalTab === 'login' ? 'signin_with' : 'signup_with',
        shape: 'rectangular',
        logo_alignment: 'center',
        width: Math.min(360, googleBtnRef.current.offsetWidth || 340),
        locale: 'vi',
      });
      setGoogleReady(true);
    };

    renderGoogleButton();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [isAuthModalOpen, authModalTab]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (authModalTab === 'login') {
        const res = await login(email, matKhau);
        if (res?.user?.vai_tro === 'quan_tri_vien' && onAdminLogin) {
          onAdminLogin();
        }
      } else {
        await register({
          ho_ten: hoTen,
          email,
          so_dien_thoai: soDienThoai,
          mat_khau: matKhau,
        });
      }
    } catch {
      // Đã bắt lỗi & hiển thị qua toast
    } finally {
      setLoading(false);
    }
  };

  const handleFacebookLogin = () => {
    const state = `fb_login_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    sessionStorage.setItem('fb_oauth_state', state);
    const redirectUri = `${window.location.origin}/`;
    const params = new URLSearchParams({
      client_id: FACEBOOK_APP_ID,
      redirect_uri: redirectUri,
      scope: 'email,public_profile',
      response_type: 'code',
      state,
    });
    window.location.href = `https://www.facebook.com/v20.0/dialog/oauth?${params.toString()}`;
  };

  const handleQuickLogin = async (presetEmail, presetPass) => {
    setEmail(presetEmail);
    setMatKhau(presetPass);
    setLoading(true);
    try {
      const res = await login(presetEmail, presetPass);
      if (res?.user?.vai_tro === 'quan_tri_vien' && onAdminLogin) {
        onAdminLogin();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={closeAuthModal}
      role="presentation"
    >
      <div
        className="modal-content auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close-btn"
          onClick={closeAuthModal}
          aria-label="Đóng cửa sổ đăng nhập"
        >
          <X size={19} aria-hidden="true" />
        </button>

        <div className="auth-header">
          <div className="auth-brand-badge">
            <Camera size={14} strokeWidth={1.85} aria-hidden="true" />
            <span>Bơ Photo Studio</span>
          </div>
          <h2 id="auth-modal-title">
            {authModalTab === 'login' ? 'Chào Mừng Trở Lại' : 'Tạo Tài Khoản Studio'}
          </h2>
          <p className="auth-subtitle">
            {authModalTab === 'login'
              ? 'Đăng nhập để đặt lịch chụp, thanh toán cọc VNPay và theo dõi lịch hẹn của bạn.'
              : 'Đăng ký thành viên để lưu lịch hẹn, đổi lịch linh hoạt và quản lý voucher bảo lưu.'}
          </p>

          <div className="auth-tabs" role="tablist" aria-label="Chế độ tài khoản">
            <button
              type="button"
              role="tab"
              aria-selected={authModalTab === 'login'}
              className={`auth-tab-btn ${authModalTab === 'login' ? 'active' : ''}`}
              onClick={() => setAuthModalTab('login')}
            >
              Đăng Nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authModalTab === 'register'}
              className={`auth-tab-btn ${authModalTab === 'register' ? 'active' : ''}`}
              onClick={() => setAuthModalTab('register')}
            >
              Tạo Tài Khoản
            </button>
          </div>
        </div>

        {/* Quick test accounts for demo */}
        {authModalTab === 'login' && (
          <div className="quick-login-box">
            <div className="quick-login-title">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Tài khoản trải nghiệm nhanh (1 chạm)</span>
            </div>
            <div className="quick-login-buttons">
              <button
                type="button"
                className="btn-quick-login customer"
                onClick={() => handleQuickLogin('khachang@gmail.com', '123456')}
                disabled={loading}
              >
                <User size={16} strokeWidth={1.8} aria-hidden="true" />
                <span className="btn-quick-login-text">
                  <span className="btn-quick-login-role">Khách hàng</span>
                  <span className="btn-quick-login-email">khachang@gmail.com</span>
                </span>
              </button>
              <button
                type="button"
                className="btn-quick-login admin"
                onClick={() => handleQuickLogin('admin@gmail.com', '123456')}
                disabled={loading}
              >
                <Shield size={16} strokeWidth={1.8} aria-hidden="true" />
                <span className="btn-quick-login-text">
                  <span className="btn-quick-login-role">Quản trị viên</span>
                  <span className="btn-quick-login-email">admin@gmail.com</span>
                </span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {authModalTab === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="auth-fullname">Họ và tên</label>
                <div className="input-with-icon">
                  <User size={17} className="input-icon" aria-hidden="true" />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Nguyễn Minh Anh"
                    value={hoTen}
                    onChange={(e) => setHoTen(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="auth-phone">Số điện thoại</label>
                <div className="input-with-icon">
                  <Phone size={17} className="input-icon" aria-hidden="true" />
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="0912 345 678"
                    value={soDienThoai}
                    onChange={(e) => setSoDienThoai(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Địa chỉ Email</label>
            <div className="input-with-icon">
              <Mail size={17} className="input-icon" aria-hidden="true" />
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                placeholder="ban@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Mật khẩu</label>
            <div className="input-with-icon">
              <Lock size={17} className="input-icon" aria-hidden="true" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={authModalTab === 'login' ? 'current-password' : 'new-password'}
                placeholder="Tối thiểu 6 ký tự"
                className="has-trailing-action"
                value={matKhau}
                onChange={(e) => setMatKhau(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? (
                  <EyeOff size={17} aria-hidden="true" />
                ) : (
                  <Eye size={17} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary btn-block auth-submit" disabled={loading}>
            {loading ? (
              <span className="spinner-inline" aria-label="Đang xử lý" />
            ) : authModalTab === 'login' ? (
              'Đăng Nhập'
            ) : (
              'Tạo Tài Khoản'
            )}
          </button>
        </form>

        {/* Social Sign-In Section (Google & Facebook) */}
        <div className="auth-social-section">
          <div className="auth-divider">
            <span>hoặc tiếp tục với</span>
          </div>

          <div
            ref={googleBtnRef}
            className="auth-google-slot"
            style={{
              opacity: loading ? 0.6 : 1,
              pointerEvents: loading ? 'none' : 'auto',
            }}
          />
          {!googleReady && (
            <div className="auth-google-loading">Đang tải nút đăng nhập Google...</div>
          )}

          <div className="auth-facebook-wrap">
            <button
              type="button"
              className="btn-facebook-oauth"
              onClick={handleFacebookLogin}
              disabled={loading}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
              </svg>
              <span>
                {authModalTab === 'login' ? 'Đăng nhập bằng Facebook' : 'Đăng ký bằng Facebook'}
              </span>
            </button>
          </div>
        </div>

        <div className="auth-footer-prompt">
          {authModalTab === 'login' ? (
            <p>
              Chưa có tài khoản?{' '}
              <button
                type="button"
                className="text-link"
                onClick={() => setAuthModalTab('register')}
              >
                Đăng ký ngay
              </button>
            </p>
          ) : (
            <p>
              Đã có tài khoản?{' '}
              <button
                type="button"
                className="text-link"
                onClick={() => setAuthModalTab('login')}
              >
                Đăng nhập ngay
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
