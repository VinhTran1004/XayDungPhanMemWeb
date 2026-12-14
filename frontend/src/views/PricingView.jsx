import React, { useState, useEffect } from 'react';
import { catalogApi } from '../api/client';
import {
  Aperture,
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  CloudLightning,
  Gem,
  Layers,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import './catalog.css';

const formatVND = (amount) => new Intl.NumberFormat('vi-VN').format(Number(amount) || 0);

const ADDON_UNIT_LABELS = {
  nguoi: 'người',
  lan: 'lần',
  tam: 'tấm',
  bo: 'bộ',
  gio: 'giờ',
  buoi: 'buổi',
  goi: 'gói',
};

const formatAddonUnit = (unit) => {
  if (!unit) return 'lần';
  const key = String(unit).trim().toLowerCase();
  return ADDON_UNIT_LABELS[key] || unit;
};

function getAddonMeta(addon) {
  const name = (addon.ten_dich_vu || '').toLowerCase();
  if (name.includes('makeup') || name.includes('trang điểm')) {
    return {
      icon: <Palette size={22} strokeWidth={1.75} aria-hidden="true" />,
      badge: 'Khuyên Dùng',
      badgeClass: 'badge-brand',
      highlight: 'Mỹ phẩm high-end MAC & Dior chính hãng',
      category: 'Trang Điểm & Làm Tóc',
    };
  }
  if (name.includes('người') || name.includes('thêm')) {
    return {
      icon: <Users size={22} strokeWidth={1.75} aria-hidden="true" />,
      badge: 'Phổ Biến',
      badgeClass: 'badge-gold',
      highlight: 'Thêm phụ kiện & tối đa 8 người/ca chụp',
      category: 'Khách Chụp Kèm',
    };
  }
  if (name.includes('gốc') || name.includes('raw') || name.includes('toàn bộ')) {
    return {
      icon: <Camera size={22} strokeWidth={1.75} aria-hidden="true" />,
      badge: 'Bản Quyền',
      badgeClass: 'badge-neutral',
      highlight: 'Bàn giao file JPEG gốc 4K chất lượng cao',
      category: 'Dữ Liệu Ảnh Gốc',
    };
  }
  if (name.includes('photobook') || name.includes('album') || name.includes('in')) {
    return {
      icon: <BookOpen size={22} strokeWidth={1.75} aria-hidden="true" />,
      badge: 'Cao Cấp',
      badgeClass: 'badge-gold',
      highlight: 'Giấy mỹ thuật chống ẩm & tráng gương sang trọng',
      category: 'In Ấn Kỷ Niệm',
    };
  }
  return {
    icon: <Layers size={22} strokeWidth={1.75} aria-hidden="true" />,
    badge: 'Chuyên Sâu',
    badgeClass: 'badge-neutral',
    highlight: 'Chỉnh da, thon dáng & màu sắc chuẩn tạp chí',
    category: 'Hậu Kỳ Photoshop',
  };
}

function PackageSkeletons() {
  return (
    <div className="bps-packages-grid" aria-busy="true" aria-label="Đang tải bảng giá gói chụp">
      {[0, 1, 2].map((idx) => (
        <div key={idx} className="bps-skeleton-card" aria-hidden="true">
          <div className="bps-skeleton-block bps-skeleton-line short" />
          <div className="bps-skeleton-block bps-skeleton-line medium" />
          <div className="bps-skeleton-block bps-skeleton-line" />
          <div className="bps-skeleton-block bps-skeleton-line" />
          <div className="bps-skeleton-block bps-skeleton-line short" />
        </div>
      ))}
    </div>
  );
}

export default function PricingView({ setActiveView }) {
  const [packages, setPackages] = useState([]);
  const [addons, setAddons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPricing() {
      try {
        const [pkgRes, addonRes] = await Promise.all([
          catalogApi.getPackages(),
          catalogApi.getAddons(),
        ]);
        if (pkgRes.success) setPackages(Array.isArray(pkgRes.data) ? pkgRes.data : []);
        if (addonRes.success) setAddons(Array.isArray(addonRes.data) ? addonRes.data : []);
      } catch (err) {
        console.error('Lỗi tải bảng giá:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPricing();
  }, []);

  return (
    <div className="bps-view">
      {/* EDITORIAL PAGE HERO */}
      <section className="bps-page-hero">
        <div className="container">
          <div className="bps-page-hero-inner">
            <div>
              <div className="studio-eyebrow bps-eyebrow-rule">
                <Aperture size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Bảng Giá Dịch Vụ 2026</span>
              </div>
              <h1 className="bps-page-title font-serif">Bảng Giá Gói Chụp &amp; Phụ Phí</h1>
              <p className="bps-page-subtitle">
                Minh bạch quyền lợi — Không phát sinh chi phí ẩn. Đặt cọc trực tuyến 30% qua cổng VNPay để giữ phòng chụp và nhiếp ảnh gia, 70% còn lại thanh toán sau buổi chụp.
              </p>
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setActiveView('booking')}
            >
              <Calendar size={17} strokeWidth={1.75} aria-hidden="true" />
              Đặt Lịch Ngay
            </button>
          </div>
        </div>
      </section>

      {/* 1. PACKAGES SECTION */}
      <section className="section-padding">
        <div className="container">
          {loading ? (
            <PackageSkeletons />
          ) : (
            <div className="bps-packages-grid">
              {packages.map((pkg) => {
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
                      <h2 className="bps-package-name font-serif">{pkg.ten_goi}</h2>
                      <p className="bps-package-desc">{pkg.mo_ta}</p>
                      <div className="bps-package-price-row">
                        <span className="bps-package-price-num tabular-nums">
                          {formatVND(pkg.gia_co_ban)}
                        </span>
                        <span className="bps-package-price-unit">VNĐ</span>
                      </div>
                      <div className="bps-package-deposit-note tabular-nums">
                        Cọc VNPay 30%: <strong>{formatVND(depositAmount)} VNĐ</strong>
                      </div>
                    </div>

                    <ul className="bps-package-features">
                      <li className="bps-package-feature-item">
                        <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          Thời lượng ca chụp: <strong className="tabular-nums">{pkg.thoi_luong_phut} phút</strong>
                        </span>
                      </li>
                      <li className="bps-package-feature-item">
                        <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          Ảnh chỉnh sửa photoshop: <strong className="tabular-nums">{pkg.so_anh_chinh_sua} ảnh</strong>
                        </span>
                      </li>
                      <li className="bps-package-feature-item">
                        <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          Đổi tối đa: <strong className="tabular-nums">{pkg.so_trang_phuc_toi_da} bộ trang phục</strong>
                        </span>
                      </li>
                      <li className="bps-package-feature-item">
                        <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>Setup ánh sáng theo concept</span>
                      </li>
                      <li className="bps-package-feature-item">
                        <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>Hướng dẫn tạo dáng 1-1 cùng nhiếp ảnh gia</span>
                      </li>
                      {pkg.ma_goi === 'vip' && (
                        <li className="bps-package-feature-item is-vip-perk">
                          <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
                          <span>
                            <strong>Tặng kèm 01 ảnh gỗ để bàn tráng gương</strong>
                          </span>
                        </li>
                      )}
                    </ul>

                    <button
                      type="button"
                      className={`btn-block ${isPopular ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setActiveView('booking')}
                    >
                      <Calendar size={16} strokeWidth={1.75} aria-hidden="true" />
                      Đặt Gói Này
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          {/* 2. ADDONS & OPTIONAL SERVICES */}
          <div className="bps-addons-section">
            <div className="section-header-flex">
              <div>
                <div className="studio-eyebrow">Tùy Biến Theo Nhu Cầu</div>
                <h2 className="section-title font-serif">Dịch Vụ Cộng Thêm &amp; Phụ Phí</h2>
                <p className="section-subtitle">
                  Lựa chọn bổ sung linh hoạt để buổi chụp thêm trọn vẹn và hoàn hảo đúng mong muốn của bạn.
                </p>
              </div>
            </div>

            {loading ? (
              <PackageSkeletons />
            ) : (
              <div className="bps-addons-grid">
                {addons.map((addon) => {
                  const meta = getAddonMeta(addon);
                  return (
                    <article key={addon.id} className="bps-addon-card">
                      <div className="bps-addon-top">
                        <div className="bps-addon-icon">{meta.icon}</div>
                        <div className="bps-addon-badges">
                          <span className="bps-addon-cat">{meta.category}</span>
                          <span className={`badge ${meta.badgeClass}`}>{meta.badge}</span>
                        </div>
                      </div>

                      <div className="bps-addon-body">
                        <h3 className="bps-addon-title font-serif">{addon.ten_dich_vu}</h3>
                        <p className="bps-addon-desc">{addon.mo_ta}</p>
                        <div className="bps-addon-highlight">
                          <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
                          <span>{meta.highlight}</span>
                        </div>
                      </div>

                      <div className="bps-addon-footer">
                        <div>
                          <div className="bps-addon-price-val tabular-nums">
                            +{formatVND(addon.gia)} VNĐ
                          </div>
                          <div className="bps-addon-price-unit">/ {formatAddonUnit(addon.don_vi_tinh)}</div>
                        </div>

                        <button
                          type="button"
                          className="btn-outline-gold btn-sm"
                          onClick={() => setActiveView('booking')}
                        >
                          <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                          Đặt Kèm
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Studio Privileges Strip */}
            <div className="bps-privileges-strip" aria-label="Quyền lợi tiêu chuẩn tại studio">
              <div className="bps-privilege-item">
                <div className="bps-privilege-icon">
                  <Gem size={20} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <h3>100% Mỹ Phẩm Chính Hãng</h3>
                  <p>Mỹ phẩm MAC, NARS, Dior an toàn và phù hợp mọi làn da</p>
                </div>
              </div>

              <div className="bps-privilege-item">
                <div className="bps-privilege-icon">
                  <Camera size={20} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <h3>Thiết Bị Chụp Chuyên Nghiệp</h3>
                  <p>Máy ảnh Sony Alpha Master &amp; dàn đèn Godox / Profoto chuẩn studio</p>
                </div>
              </div>

              <div className="bps-privilege-item">
                <div className="bps-privilege-icon">
                  <CloudLightning size={20} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <h3>Đặt Lịch &amp; Thanh Toán An Toàn</h3>
                  <p>Giữ ca chụp thời gian thực và thanh toán đặt cọc 30% bảo mật qua VNPay</p>
                </div>
              </div>

              <div className="bps-privilege-item">
                <div className="bps-privilege-icon">
                  <Clock size={20} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <h3>Bàn Giao Đúng Hạn</h3>
                  <p>Ekip phục vụ đúng khung giờ đã đặt — Bàn giao ảnh hoàn thiện sau 3 - 5 ngày</p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. POLICIES LEDGER */}
          <section className="bps-policy-section" aria-labelledby="studio-policy-heading">
            <div className="bps-policy-header">
              <h2 id="studio-policy-heading" className="bps-policy-title font-serif">
                <ShieldCheck size={22} strokeWidth={1.75} aria-hidden="true" />
                Chính Sách Đổi &amp; Hủy Lịch Đặt Studio
              </h2>
              <button
                type="button"
                className="bps-inline-link"
                onClick={() => setActiveView('booking')}
              >
                Tiến hành đặt lịch
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="bps-policy-grid">
              <div className="bps-policy-card">
                <span className="bps-policy-num tabular-nums">01 · ĐỔI LỊCH</span>
                <h3>Chính sách Đổi Lịch (Reschedule)</h3>
                <p>
                  Khách hàng được hỗ trợ <strong>đổi lịch chụp miễn phí 01 lần</strong> khi thực hiện thông báo trước giờ chụp tối thiểu <strong>24 giờ</strong> (tùy thuộc vào khung giờ còn trống của phòng chụp).
                </p>
              </div>

              <div className="bps-policy-card">
                <span className="bps-policy-num tabular-nums">02 · HỦY TRƯỚC 48H</span>
                <h3>Chính sách Hủy Lịch Trước 48h</h3>
                <p>
                  Khi hủy lịch trước giờ chụp từ <strong>48 giờ trở lên</strong>: Khách hàng được lựa chọn nhận <strong>Voucher bảo lưu 100% tiền cọc</strong> (hạn dùng 6 tháng) hoặc hoàn lại <strong>50% tiền cọc</strong> qua tài khoản ngân hàng.
                </p>
              </div>

              <div className="bps-policy-card">
                <span className="bps-policy-num tabular-nums">03 · HỦY DƯỚI 48H</span>
                <h3>Hủy Lịch Dưới 48h</h3>
                <p>
                  Do chi phí chuẩn bị bối cảnh và thợ chụp đã được chốt, các đơn hủy trong vòng <strong>dưới 48 giờ</strong> sẽ không được hoàn cọc theo quy định.
                </p>
              </div>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
