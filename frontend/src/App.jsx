import React, { useState, useEffect, useRef } from 'react';
import { ToastProvider, useToast } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { paymentApi } from './api/client';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import ConceptModal from './components/ConceptModal';
import VNPayReturnModal from './components/VNPayReturnModal';
import ScrollToTop from './components/ScrollToTop';

import HomeView from './views/HomeView';
import ConceptsView from './views/ConceptsView';
import PricingView from './views/PricingView';
import RoomsView from './views/RoomsView';
import BookingView from './views/BookingView';
import MyBookingsView from './views/MyBookingsView';
import AdminView from './views/AdminView';

import './App.css';

function MainApp() {
  const [activeView, setActiveView] = useState('home');
  const [bookingConcept, setBookingConcept] = useState(null);
  const [conceptDetail, setConceptDetail] = useState(null);
  const [vnpayReturnState, setVnpayReturnState] = useState({
    open: false,
    loading: false,
    result: null,
    error: null,
  });
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const prevUserRef = useRef(null);

  // Tự động kiểm tra và xác thực kết quả khi VNPay chuyển hướng khách hàng quay lại website
  useEffect(() => {
    const rawSearch = window.location.search;
    if (!rawSearch) return;
    const params = new URLSearchParams(rawSearch);
    if (!params.has('vnp_ResponseCode') || !params.has('vnp_SecureHash')) return;

    // Xóa query params VNPay khỏi thanh địa chỉ để tránh xác thực lại khi F5
    window.history.replaceState({}, document.title, window.location.pathname);

    setVnpayReturnState({ open: true, loading: true, result: null, error: null });

    paymentApi
      .verifyVNPayReturn(rawSearch)
      .then((res) => {
        const data = res?.data || {};
        setVnpayReturnState({
          open: true,
          loading: false,
          result: data,
          error: null,
        });
        if (data.verified && data.paid) {
          showToast('Thanh toán đặt cọc qua VNPay thành công!', 'success');
        } else {
          showToast(data.message || 'Thanh toán VNPay chưa hoàn tất', 'warning');
        }
      })
      .catch((err) => {
        setVnpayReturnState({
          open: true,
          loading: false,
          result: null,
          error: err.message || 'Không thể xác thực giao dịch VNPay',
        });
        showToast(err.message || 'Lỗi xác thực giao dịch VNPay', 'error');
      });
  }, []);

  // Khi vừa đăng nhập thành công với tài khoản Quản trị viên (Admin), tự động vào thẳng giao diện Quản Trị.
  // Ngược lại, nếu đang ở trang 'admin' mà đăng xuất hoặc đổi sang tài khoản khách hàng, tự động đưa về Trang Chủ.
  useEffect(() => {
    if (!prevUserRef.current && user && user.vai_tro === 'quan_tri_vien') {
      setActiveView('admin');
      window.scrollTo(0, 0);
    } else if (!authLoading && activeView === 'admin' && user?.vai_tro !== 'quan_tri_vien') {
      setActiveView('home');
      window.scrollTo(0, 0);
    }
    prevUserRef.current = user;
  }, [user, authLoading, activeView]);

  // Đảm bảo khi chuyển vào Admin Dashboard luôn cuộn lên đầu trang
  useEffect(() => {
    if (activeView === 'admin') {
      window.scrollTo(0, 0);
    }
  }, [activeView]);

  const handleSelectConceptForBooking = (concept) => {
    setBookingConcept(concept);
    setActiveView('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenConceptDetail = (concept) => {
    setConceptDetail(concept);
  };

  // NẾU LÀ ADMIN VÀ ĐANG Ở VIEW 'admin':
  // Hiển thị giao diện Quản Trị Toàn Màn Hình (Full Page Admin Dashboard)
  // với Sidebar xanh quả bơ và Header riêng biệt theo đúng ảnh mẫu
  if (activeView === 'admin' && isAdmin) {
    return (
      <div className="admin-app-root">
        <AdminView setActiveView={setActiveView} />
        <AuthModal onAdminLogin={() => setActiveView('admin')} />
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Navbar
        activeView={activeView}
        setActiveView={setActiveView}
        onOpenBookingWithConcept={handleSelectConceptForBooking}
      />

      <main className="main-content">
        <div key={activeView} className="main-view-stage">
          {activeView === 'home' && (
            <HomeView
              setActiveView={setActiveView}
              onSelectConcept={handleSelectConceptForBooking}
              onOpenConceptDetail={handleOpenConceptDetail}
            />
          )}

          {activeView === 'concepts' && (
            <ConceptsView
              onSelectConcept={handleSelectConceptForBooking}
              onOpenConceptDetail={handleOpenConceptDetail}
            />
          )}

          {activeView === 'pricing' && (
            <PricingView setActiveView={setActiveView} />
          )}

          {activeView === 'rooms' && (
            <RoomsView setActiveView={setActiveView} />
          )}

          {activeView === 'booking' && (
            <BookingView
              initialConcept={bookingConcept}
              setActiveView={setActiveView}
            />
          )}

          {activeView === 'my-bookings' && (
            <MyBookingsView setActiveView={setActiveView} />
          )}
        </div>
      </main>

      <Footer setActiveView={setActiveView} />
      <ScrollToTop />

      {/* Global Modals */}
      <AuthModal onAdminLogin={() => setActiveView('admin')} />
      <ConceptModal
        concept={conceptDetail}
        onClose={() => setConceptDetail(null)}
        onBookNow={handleSelectConceptForBooking}
      />
      <VNPayReturnModal
        state={vnpayReturnState}
        onClose={() => setVnpayReturnState({ open: false, loading: false, result: null, error: null })}
        onGoToBookings={() => {
          setVnpayReturnState({ open: false, loading: false, result: null, error: null });
          setActiveView('my-bookings');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onGoHome={() => {
          setVnpayReturnState({ open: false, loading: false, result: null, error: null });
          setActiveView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ToastProvider>
  );
}
