import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/client';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('studio_token') || null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' | 'register'
  const { showToast } = useToast();

  // Khôi phục phiên đăng nhập khi load trang
  useEffect(() => {
    async function loadUser() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await authApi.getMe();
        // Backend trả về data chính là object user: { id, ho_ten, email, vai_tro... }
        const currentUser = res.data?.user || res.data;
        if (res.success && currentUser && currentUser.id) {
          setUser(currentUser);
        } else {
          // Token không hợp lệ thì xóa token trong im lặng, không hiện toast đăng xuất
          localStorage.removeItem('studio_token');
          setToken(null);
          setUser(null);
        }
      } catch (err) {
        console.warn('Lỗi khôi phục phiên đăng nhập:', err.message);
        localStorage.removeItem('studio_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, [token]);

  const login = async (email, matKhau) => {
    try {
      const res = await authApi.login({ email, mat_khau: matKhau });
      if (res.success && res.data?.token) {
        localStorage.setItem('studio_token', res.data.token);
        setToken(res.data.token);
        setUser(res.data.user);
        showToast(`Đăng nhập thành công! Chào mừng ${res.data.user.ho_ten}`, 'success');
        setIsAuthModalOpen(false);
        return res.data;
      }
      throw new Error(res.message || 'Đăng nhập thất bại');
    } catch (err) {
      showToast(err.message || 'Sai email hoặc mật khẩu', 'error');
      throw err;
    }
  };

  const loginWithGoogle = async (credential) => {
    try {
      const res = await authApi.googleLogin(credential);
      if (res.success && res.data?.token) {
        localStorage.setItem('studio_token', res.data.token);
        setToken(res.data.token);
        setUser(res.data.user);
        showToast(`Đăng nhập Google thành công! Chào mừng ${res.data.user.ho_ten}`, 'success');
        setIsAuthModalOpen(false);
        return res.data;
      }
      throw new Error(res.message || 'Đăng nhập Google thất bại');
    } catch (err) {
      showToast(err.message || 'Không thể đăng nhập bằng Google', 'error');
      throw err;
    }
  };

  const loginWithFacebook = async (code, redirectUri) => {
    try {
      const res = await authApi.facebookLogin(code, redirectUri);
      if (res.success && res.data?.token) {
        localStorage.setItem('studio_token', res.data.token);
        setToken(res.data.token);
        setUser(res.data.user);
        showToast(`Đăng nhập Facebook thành công! Chào mừng ${res.data.user.ho_ten}`, 'success');
        setIsAuthModalOpen(false);
        return res.data;
      }
      throw new Error(res.message || 'Đăng nhập Facebook thất bại');
    } catch (err) {
      showToast(err.message || 'Không thể đăng nhập bằng Facebook', 'error');
      throw err;
    }
  };

  const register = async (formData) => {
    try {
      const res = await authApi.register(formData);
      if (res.success && res.data?.token) {
        localStorage.setItem('studio_token', res.data.token);
        setToken(res.data.token);
        setUser(res.data.user);
        showToast('Đăng ký tài khoản thành công!', 'success');
        setIsAuthModalOpen(false);
        return res.data;
      }
      throw new Error(res.message || 'Đăng ký thất bại');
    } catch (err) {
      showToast(err.message || 'Không thể đăng ký tài khoản', 'error');
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('studio_token');
    setToken(null);
    setUser(null);
    showToast('Đã đăng xuất tài khoản', 'info');
  };

  const openAuthModal = (tab = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const isAdmin = user?.vai_tro === 'quan_tri_vien';
  const isPhotographer = user?.vai_tro === 'tho_chup';
  const isCustomer = user?.vai_tro === 'khach_hang';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAdmin,
        isPhotographer,
        isCustomer,
        login,
        loginWithGoogle,
        loginWithFacebook,
        register,
        logout,
        isAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
