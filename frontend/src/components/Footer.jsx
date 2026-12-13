import React from 'react';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';

export default function Footer({ setActiveView }) {
  const navigateTo = (view) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand Column */}
          <div className="footer-col">
            <button
              type="button"
              className="brand-logo"
              onClick={() => navigateTo('home')}
              aria-label="Bơ Photo Studio — Về trang chủ"
            >
              <span className="brand-wordmark">
                <span className="brand-title">
                  Bơ Photo <span className="brand-highlight">Studio</span>
                </span>
                <span className="brand-tagline">Saigon Atelier</span>
              </span>
            </button>

            <p className="footer-desc">
              Không gian nhiếp ảnh ánh sáng tự nhiên và phòng chụp kiến trúc tại TP. Hồ Chí Minh.
              Chúng tôi lưu giữ những khoảnh khắc chân thật bằng bố cục tinh giản và hậu kỳ chuẩn màu.
            </p>

            <div className="footer-social-row">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="Instagram của Bơ Photo Studio"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>Instagram</span>
              </a>

              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="Facebook của Bơ Photo Studio"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
                <span>Facebook</span>
              </a>
            </div>
          </div>

          {/* Services Column */}
          <div className="footer-col">
            <h4>Dịch Vụ Chụp</h4>
            <ul className="footer-links">
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('concepts')}>
                  Chân Dung Cá Nhân
                </button>
              </li>
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('concepts')}>
                  Chụp Ảnh Cặp Đôi (Couple)
                </button>
              </li>
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('concepts')}>
                  Profile Doanh Nhân
                </button>
              </li>
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('concepts')}>
                  Chụp Kỷ Yếu & Nhóm
                </button>
              </li>
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('pricing')}>
                  Bảng Giá Gói Chụp
                </button>
              </li>
            </ul>
          </div>

          {/* Studio System Column */}
          <div className="footer-col">
            <h4>Khám Phá</h4>
            <ul className="footer-links">
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('home')}>
                  Trang Chủ
                </button>
              </li>
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('rooms')}>
                  Không Gian Phòng Chụp
                </button>
              </li>
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('booking')}>
                  Đặt Lịch Trực Tuyến
                </button>
              </li>
              <li>
                <button type="button" className="footer-link-btn" onClick={() => navigateTo('my-bookings')}>
                  Tra Cứu Lịch Hẹn
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="footer-col">
            <h4>Liên Hệ Studio</h4>
            <div className="footer-contact-list">
              <div className="footer-contact-item">
                <MapPin size={17} strokeWidth={1.75} aria-hidden="true" />
                <span>180 Cao Lỗ, Phường 4, Quận 8, TP. Hồ Chí Minh</span>
              </div>
              <a href="tel:0908123456" className="footer-contact-item">
                <Phone size={17} strokeWidth={1.75} aria-hidden="true" />
                <span className="tabular-nums">Hotline / Zalo: 0908 123 456</span>
              </a>
              <a href="mailto:contact@bophotostudio.vn" className="footer-contact-item">
                <Mail size={17} strokeWidth={1.75} aria-hidden="true" />
                <span>contact@bophotostudio.vn</span>
              </a>
              <div className="footer-contact-item">
                <Clock size={17} strokeWidth={1.75} aria-hidden="true" />
                <span className="tabular-nums">Mở cửa: 08:30 – 21:00 (Thứ 2 – Chủ Nhật)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div>© 2026 Bơ Photo Studio. Mọi quyền được bảo lưu.</div>
          <div className="footer-bottom-meta">
            Đặt lịch trực tuyến · Thanh toán cọc VNPay bảo mật
          </div>
        </div>
      </div>
    </footer>
  );
}
