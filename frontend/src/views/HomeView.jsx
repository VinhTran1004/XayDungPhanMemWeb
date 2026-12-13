import React, { useState, useEffect } from 'react';
import { catalogApi } from '../api/client';
import {
  Aperture,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Heart,
  Layers,
  Maximize2,
  ShieldCheck,
  Shirt,
  Sparkles,
  Star,
} from 'lucide-react';
import './catalog.css';

const ROOM_PREVIEW_IMAGES = {
  1: '/images/rooms/room-1-main.jpg',
  2: '/images/rooms/room-2-main.jpg',
  3: '/images/rooms/room-3-main.jpg',
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Chọn Concept & Gói',
    desc: 'Khám phá bộ sưu tập mẫu ảnh, chọn gói chụp và các dịch vụ makeup, thêm người phù hợp.',
    Icon: Layers,
  },
  {
    num: '02',
    title: 'Chọn Ca Chụp Trực Tuyến',
    desc: 'Hệ thống hiển thị thời gian thực các khung giờ còn trống trong ngày và giữ slot cho bạn.',
    Icon: Clock,
  },
  {
    num: '03',
    title: 'Đặt Cọc 30% Tiện Lợi',
    desc: 'Thanh toán cọc an toàn qua cổng VNPay. Xác nhận đơn và giữ chỗ tức thì.',
    Icon: ShieldCheck,
  },
  {
    num: '04',
    title: 'Đến Studio & Chụp Ảnh',
    desc: 'Ekip nhiếp ảnh gia đón tiếp đúng giờ, setup ánh sáng theo concept và hướng dẫn tạo dáng 1-1.',
    Icon: Camera,
  },
];

const formatVND = (amount) => new Intl.NumberFormat('vi-VN').format(Number(amount) || 0);

function SkeletonCards({ count = 4 }) {
  return Array.from({ length: count }).map((_, idx) => (
    <div key={idx} className="bps-skeleton-card" aria-hidden="true">
      <div className="bps-skeleton-block bps-skeleton-media" />
      <div className="bps-skeleton-block bps-skeleton-line short" />
      <div className="bps-skeleton-block bps-skeleton-line medium" />
      <div className="bps-skeleton-block bps-skeleton-line" />
    </div>
  ));
}

export default function HomeView({ setActiveView, onSelectConcept, onOpenConceptDetail }) {
  const [homeData, setHomeData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHome() {
      try {
        const res = await catalogApi.getHome();
        if (res.success && res.data) {
          setHomeData(res.data);
        }
      } catch (err) {
        console.error('Lỗi tải dữ liệu trang chủ:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchHome();
  }, []);

  const categories = homeData?.danh_muc || [];
  const featuredConcepts = homeData?.concepts_noi_bat || [];
  const packages = homeData?.goi_dich_vu || [];
  const rooms = homeData?.phong_chup || [];

  return (
    <div className="bps-view">
      {/* 1. FULL-WIDTH EDITORIAL HERO BANNER */}
      <section className="bps-hero bps-hero--banner">
        <div className="bps-hero-media" aria-hidden="true">
          <img
            src="/images/rooms/room-1-main.jpg"
            alt=""
            className="bps-hero-bg-img"
          />
          <div className="bps-hero-overlay" />
        </div>

        <div className="container bps-hero-inner">
          <div className="bps-hero-content">
            <div className="studio-eyebrow bps-eyebrow-rule bps-hero-eyebrow">
              <Aperture size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Không Gian Nghệ Thuật Nhiếp Ảnh · Saigon Atelier</span>
            </div>

            <h1 className="bps-hero-title font-serif">
              Lưu Giữ Khoảnh Khắc{' '}
              <span className="bps-hero-italic">Tôn Vinh Vẻ Đẹp</span> Của Bạn
            </h1>

            <p className="bps-hero-subtitle">
              Hệ thống đặt lịch studio thông minh: Tra cứu concept, chọn khung giờ còn trống trong ngày và thanh toán cọc trực tuyến qua VNPay chỉ trong 2 phút.
            </p>

            <div className="bps-hero-actions">
              <button
                type="button"
                className="btn-primary bps-hero-btn-primary"
                onClick={() => setActiveView('booking')}
              >
                <Calendar size={18} strokeWidth={1.75} aria-hidden="true" />
                Đặt Lịch Chụp Ngay
              </button>
              <button
                type="button"
                className="bps-hero-btn-ghost"
                onClick={() => setActiveView('concepts')}
              >
                <Camera size={18} strokeWidth={1.75} aria-hidden="true" />
                Khám Phá Bộ Sưu Tập
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {/* Studio Metrics Ledger */}
            <div className="bps-hero-stats" aria-label="Thông số nổi bật của studio">
              <div className="bps-stat-item">
                <span className="bps-stat-num tabular-nums">5.000+</span>
                <span className="bps-stat-label">Khách hàng tin chọn</span>
              </div>
              <div className="bps-stat-item">
                <span className="bps-stat-num tabular-nums">50+</span>
                <span className="bps-stat-label">Concept nghệ thuật</span>
              </div>
              <div className="bps-stat-item">
                <span className="bps-stat-num tabular-nums">03</span>
                <span className="bps-stat-label">Phòng chụp đa phong cách</span>
              </div>
              <div className="bps-stat-item">
                <span className="bps-stat-num tabular-nums">
                  4.9
                  <Star
                    size={16}
                    fill="currentColor"
                    strokeWidth={1.75}
                    className="bps-stat-star"
                    aria-hidden="true"
                  />
                </span>
                <span className="bps-stat-label">Đánh giá xuất sắc</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATEGORIES SHOWCASE */}
      <section className="section-padding">
        <div className="container">
          <div className="section-header text-center">
            <div className="studio-eyebrow">Danh Mục Dịch Vụ</div>
            <h2 className="section-title font-serif">Chọn Phong Cách Của Bạn</h2>
            <p className="section-subtitle">
              Đa dạng các phong cách chụp ảnh từ nàng thơ, cá nhân, cặp đôi đến profile doanh nghiệp chuyên nghiệp.
            </p>
          </div>

          <div className="bps-categories-grid">
            {loading ? (
              <SkeletonCards count={4} />
            ) : (
              categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="bps-category-card"
                  onClick={() => setActiveView('concepts')}
                >
                  <img
                    src={cat.hinh_dai_dien}
                    alt={cat.ten_danh_muc}
                    className="bps-category-img"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="bps-category-overlay">
                    <span className="bps-category-count tabular-nums">
                      {cat.so_luong_concept || 0} Concept
                    </span>
                    <h3 className="bps-category-title font-serif">{cat.ten_danh_muc}</h3>
                    <p className="bps-category-desc">{cat.mo_ta}</p>
                    <span className="bps-category-cta">
                      Xem concept
                      <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 3. FEATURED CONCEPTS */}
      <section className="section-padding bg-surface-section">
        <div className="container">
          <div className="section-header-flex">
            <div>
              <div className="studio-eyebrow">Bộ Sưu Tập Nổi Bật</div>
              <h2 className="section-title font-serif">Concept Được Yêu Thích Nhất</h2>
              <p className="section-subtitle">
                Những ý tưởng bối cảnh độc quyền chỉ có tại Bơ Photo Studio
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActiveView('concepts')}
            >
              Xem Tất Cả Concept
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="bps-concepts-grid">
            {loading ? (
              <SkeletonCards count={4} />
            ) : (
              featuredConcepts.map((concept) => (
                <article key={concept.id} className="bps-concept-card">
                  <div className="bps-concept-media">
                    {concept.phong_chup && (
                      <span className="bps-concept-room-tag">
                        {concept.phong_chup.ten_phong.split(' - ')[0]}
                      </span>
                    )}
                    <button
                      type="button"
                      className="bps-concept-media-btn"
                      onClick={() => onOpenConceptDetail(concept)}
                      aria-label={`Xem chi tiết bộ ảnh mẫu ${concept.ten_concept}`}
                    >
                      <img
                        src={concept.hinh_dai_dien}
                        alt={concept.ten_concept}
                        className="bps-concept-img"
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="bps-concept-zoom-pill" aria-hidden="true">
                        <Maximize2 size={13} strokeWidth={1.75} />
                        Xem mẫu
                      </span>
                    </button>
                  </div>

                  <div className="bps-concept-body">
                    <div className="bps-concept-category">
                      {concept.danh_muc_dich_vu?.ten_danh_muc || 'Concept Nghệ Thuật'}
                    </div>
                    <h3 className="bps-concept-title font-serif">
                      <button
                        type="button"
                        className="bps-concept-title-btn"
                        onClick={() => onOpenConceptDetail(concept)}
                      >
                        {concept.ten_concept}
                      </button>
                    </h3>
                    <p className="bps-concept-summary">{concept.mo_ta}</p>

                    {concept.goi_y_trang_phuc && (
                      <div className="bps-concept-outfit">
                        <Shirt size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          <strong>Trang phục:</strong> {concept.goi_y_trang_phuc}
                        </span>
                      </div>
                    )}

                    <div className="bps-concept-actions">
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => onOpenConceptDetail(concept)}
                        aria-label={`Xem chi tiết ${concept.ten_concept}`}
                      >
                        <Maximize2 size={15} strokeWidth={1.75} aria-hidden="true" />
                        Chi tiết
                      </button>
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => onSelectConcept(concept)}
                      >
                        <Calendar size={15} strokeWidth={1.75} aria-hidden="true" />
                        Đặt Lịch
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 4. PRICING PACKAGES OVERVIEW */}
      <section className="section-padding">
        <div className="container">
          <div className="section-header-flex">
            <div>
              <div className="studio-eyebrow">Bảng Giá Minh Bạch</div>
              <h2 className="section-title font-serif">Các Gói Dịch Vụ Tiêu Chuẩn</h2>
              <p className="section-subtitle">
                Lựa chọn quy mô gói phù hợp với nhu cầu. Đặt cọc 30% giữ chỗ qua VNPay, 70% còn lại thanh toán sau buổi chụp.
              </p>
            </div>
            <button
              type="button"
              className="bps-inline-link"
              onClick={() => setActiveView('pricing')}
            >
              Xem phụ phí &amp; chính sách
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="bps-packages-grid">
            {loading ? (
              <SkeletonCards count={3} />
            ) : (
              packages.map((pkg) => {
              const isPopular = pkg.ma_goi === 'standard';
              const depositAmount = Math.round((Number(pkg.gia_co_ban) || 0) * 0.3);
              return (
                <article
                  key={pkg.id}
                  className={`bps-package-card ${isPopular ? 'is-popular' : ''}`}
                >
                  <div className="bps-package-top-meta">
                    <span className="bps-package-code">
                      {String(pkg.ma_goi || 'STUDIO').toUpperCase()}
                    </span>
                    {isPopular && (
                      <span className="badge badge-brand">
                        <Sparkles size={12} strokeWidth={1.75} aria-hidden="true" />
                        Được Yêu Thích Nhất
                      </span>
                    )}
                  </div>

                  <div className="bps-package-header">
                    <h3 className="bps-package-name font-serif">{pkg.ten_goi}</h3>
                    <p className="bps-package-desc">{pkg.mo_ta}</p>
                    <div className="bps-package-price-row">
                      <span className="bps-package-price-num tabular-nums">
                        {formatVND(pkg.gia_co_ban)}
                      </span>
                      <span className="bps-package-price-unit">VNĐ</span>
                    </div>
                    <div className="bps-package-deposit-note tabular-nums">
                      Cọc giữ lịch 30%: <strong>{formatVND(depositAmount)} VNĐ</strong>
                    </div>
                  </div>

                  <ul className="bps-package-features">
                    <li className="bps-package-feature-item">
                      <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        Thời lượng chụp: <strong className="tabular-nums">{pkg.thoi_luong_phut} phút</strong>
                      </span>
                    </li>
                    <li className="bps-package-feature-item">
                      <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        Số ảnh chỉnh sửa photoshop: <strong className="tabular-nums">{pkg.so_anh_chinh_sua} ảnh</strong>
                      </span>
                    </li>
                    <li className="bps-package-feature-item">
                      <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        Tối đa: <strong className="tabular-nums">{pkg.so_trang_phuc_toi_da} bộ trang phục</strong>
                      </span>
                    </li>
                    <li className="bps-package-feature-item">
                      <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span>Hỗ trợ thiết bị ánh sáng studio cao cấp</span>
                    </li>
                    <li className="bps-package-feature-item">
                      <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span>Hướng dẫn tạo dáng 1-1 cùng nhiếp ảnh gia</span>
                    </li>
                  </ul>

                  <button
                    type="button"
                    className={`btn-block ${isPopular ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveView('booking')}
                  >
                    <Calendar size={16} strokeWidth={1.75} aria-hidden="true" />
                    Chọn Gói Này
                  </button>
                </article>
              );
            })
            )}
          </div>
        </div>
      </section>

      {/* 5. STUDIO SPACES / ROOMS */}
      <section className="section-padding bg-surface-section">
        <div className="container">
          <div className="section-header-flex">
            <div>
              <div className="studio-eyebrow">Không Gian Studio</div>
              <h2 className="section-title font-serif">03 Phòng Chụp Chuyên Biệt</h2>
              <p className="section-subtitle">
                Mỗi phòng chụp được setup với ánh sáng, phông nền và đạo cụ độc đáo
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActiveView('rooms')}
            >
              Khám Phá Chi Tiết Phòng Chụp
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="bps-rooms-preview-grid">
            {loading ? (
              <SkeletonCards count={3} />
            ) : (
              rooms.map((room) => (
              <article key={room.id} className="bps-room-preview-card">
                <div className="bps-room-preview-media">
                  <img
                    src={ROOM_PREVIEW_IMAGES[room.id] || ROOM_PREVIEW_IMAGES[1]}
                    alt={room.ten_phong}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="bps-room-preview-code tabular-nums">
                    PHÒNG 0{room.id}
                  </span>
                </div>
                <div className="bps-room-preview-body">
                  <div>
                    <span className="badge badge-gold">{room.phong_cach}</span>
                  </div>
                  <h3 className="bps-room-preview-title font-serif">{room.ten_phong}</h3>
                  <p className="bps-room-preview-desc">{room.mo_ta}</p>
                  <button
                    type="button"
                    className="btn-ghost btn-sm bps-room-preview-link"
                    onClick={() => setActiveView('rooms')}
                  >
                    Xem thông số phòng
                    <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))
            )}
          </div>
        </div>
      </section>

      {/* 6. 4-STEP BOOKING WORKFLOW */}
      <section className="section-padding">
        <div className="container">
          <div className="section-header text-center">
            <div className="studio-eyebrow">Quy Trình Chuyên Nghiệp</div>
            <h2 className="section-title font-serif">Đặt Lịch &amp; Nhận Ảnh Dễ Dàng</h2>
            <p className="section-subtitle">
              Trải nghiệm dịch vụ nhanh chóng, minh bạch và hoàn toàn trực tuyến
            </p>
          </div>

          <div className="bps-steps-grid">
            {WORKFLOW_STEPS.map(({ num, title, desc, Icon }) => (
              <div key={num} className="bps-step-card">
                <div className="bps-step-header">
                  <span className="bps-step-num tabular-nums">{num}</span>
                  <Icon size={20} strokeWidth={1.75} className="bps-step-icon" aria-hidden="true" />
                </div>
                <h3 className="font-serif">{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. DARKROOM EDITORIAL CTA BANNER */}
      <section className="bps-darkroom-cta">
        <div className="container">
          <div className="bps-darkroom-banner">
            <div>
              <div className="bps-darkroom-eyebrow">
                <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Sẵn Sàng Bắt Đầu Buổi Chụp</span>
              </div>
              <h2 className="bps-darkroom-title font-serif">
                Sẵn Sàng Cho Bộ Ảnh Của Riêng Bạn?
              </h2>
              <p className="bps-darkroom-desc">
                Đặt lịch ngay hôm nay để chủ động chọn concept, phòng chụp và khung giờ ưng ý nhất với quy trình thanh toán cọc qua VNPay an toàn.
              </p>
            </div>

            <div className="bps-darkroom-actions">
              <button
                type="button"
                className="bps-btn-linen"
                onClick={() => setActiveView('booking')}
              >
                <Calendar size={18} strokeWidth={1.75} aria-hidden="true" />
                Đặt Lịch Chụp Ngay Hôm Nay
              </button>
              <button
                type="button"
                className="bps-btn-darkroom-ghost"
                onClick={() => setActiveView('pricing')}
              >
                Xem Bảng Giá
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
