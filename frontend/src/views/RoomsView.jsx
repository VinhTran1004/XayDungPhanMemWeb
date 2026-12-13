import React, { useState, useEffect } from 'react';
import { catalogApi } from '../api/client';
import {
  Aperture,
  ArrowRight,
  Calendar,
  Car,
  CheckCircle2,
  Coffee,
  Palette,
  Sparkles,
  Wind,
} from 'lucide-react';
import './catalog.css';

// Rich architectural metadata cho từng phòng chụp chuẩn studio cao cấp
const ROOM_META_CONFIG = {
  1: {
    name: 'Phòng 01 — Minimalist & Business Editorial',
    tagline: 'Tối Giản Hiện Đại & Chuẩn Mực Tạp Chí',
    heroImage: '/images/rooms/room-1-main.jpg',
    thumbnails: [
      '/images/rooms/room-1-main.jpg',
      '/images/rooms/room-1-detail-1.jpg',
      '/images/rooms/room-1-detail-2.jpg',
    ],
    specs: [
      { label: 'Diện tích', value: '55m² sàn bê tông mỹ thuật & trần cao 3.8m' },
      { label: 'Hệ thống đèn', value: '03 đèn Godox QT600II + Softbox bát giác 120cm & Parabolic' },
      { label: 'Phông nền', value: 'Phông cuốn vô cực 4 màu: Trắng tinh, Đen tuyền, Xám xi măng, Be cát' },
      { label: 'Tiện nghi riêng', value: 'Bàn makeup gương đèn LED chuẩn màu, máy là hơi nước đứng' },
      { label: 'Sức chứa', value: '1 - 6 người (Thoải mái cho chụp cá nhân, đôi & profile)' },
      { label: 'Điều hòa & âm thanh', value: 'Điều hòa Daikin 2 chiều âm trần & loa Marshall Acton' },
    ],
    concepts: [
      'Trắng Đen Tối Giản',
      'Profile Doanh Nhân & Brand Cá Nhân',
      'Beauty Chân Dung Nghệ Thuật',
      'Thời Trang Lookbook Tối Giản',
    ],
  },
  2: {
    name: 'Phòng 02 — Dreamy Floral & Soft Light Garden',
    tagline: 'Mộng Mơ Tự Nhiên & Nàng Thơ Lãng Mạn',
    heroImage: '/images/rooms/room-2-main.jpg',
    thumbnails: [
      '/images/rooms/room-2-main.jpg',
      '/images/rooms/room-2-detail-1.jpg',
      '/images/rooms/room-2-detail-2.jpg',
    ],
    specs: [
      { label: 'Diện tích', value: '65m² đón trọn vẹn ánh sáng tự nhiên qua cửa kính vòm lớn' },
      { label: 'Hệ thống đèn', value: 'Profoto D2 ánh sáng tản mềm (Diffuser 150cm) & đèn Godox SL150W' },
      { label: 'Phông nền & Decor', value: 'Bối cảnh hoa tươi nghệ thuật, rèm voan lụa trắng & thảm len vintage' },
      { label: 'Tiện nghi riêng', value: 'Góc makeup cổ điển, hoa cầm tay và giỏ mây đạo cụ đa dạng' },
      { label: 'Sức chứa', value: '1 - 8 người (Lý tưởng cho nàng thơ, couple & kỷ yếu bạn thân)' },
      { label: 'Điều hòa & âm thanh', value: 'Không gian thơm tinh dầu hoa oải hương & máy lạnh riêng biệt' },
    ],
    concepts: [
      'Nàng Thơ Vườn Hoa',
      'Cặp Đôi Vintage Lãng Mạn',
      'Kỷ Yếu Tốt Nghiệp Thanh Xuân',
      'Mẹ & Bé Yêu Thương',
    ],
  },
  3: {
    name: 'Phòng 03 — Creative & Y2K Color Pop',
    tagline: 'Sáng Tạo Phá Cách & Ánh Sáng RGB Đa Sắc',
    heroImage: '/images/rooms/room-3-main.jpg',
    thumbnails: [
      '/images/rooms/room-3-main.jpg',
      '/images/rooms/room-3-detail-1.jpg',
      '/images/rooms/room-3-detail-2.jpg',
    ],
    specs: [
      { label: 'Diện tích', value: '50m² trang bị hệ thống rèm nhung & tường màu pastel cá tính' },
      { label: 'Hệ thống đèn', value: 'Dàn đèn LED RGB đổi 16 triệu màu + đèn rọi tổ ong & gel màu nghệ thuật' },
      { label: 'Phông nền & Decor', value: 'Phông tương phản (Xanh bơ, Hồng kẹo, Vàng mustard) & đạo cụ retro' },
      { label: 'Hiệu ứng đặc biệt', value: 'Máy tạo khói sân khấu mini & quạt gió tạo hiệu ứng tóc bay' },
      { label: 'Sức chứa', value: '1 - 8 người (Thoải mái tạo dáng nhóm bạn & phong cách streetwear)' },
      { label: 'Điều hòa & âm thanh', value: 'Điều hòa 2 chiều công suất lớn & hệ thống âm thanh sôi động' },
    ],
    concepts: [
      'Cá Tính Y2K Nổi Loạn',
      'Cyberpunk Ánh Sáng Neon',
      'Thời Trang High-Streetwear',
      'Nhóm Bạn Besties Phá Cách',
    ],
  },
};

function RoomSkeletons() {
  return (
    <div className="bps-rooms-spread-list" aria-busy="true" aria-label="Đang tải danh sách phòng chụp">
      {[0, 1].map((idx) => (
        <div key={idx} className="bps-room-spread" aria-hidden="true">
          <div className="bps-skeleton-block bps-room-hero-frame" />
          <div className="bps-room-info bps-skeleton-room-info">
            <div className="bps-skeleton-block bps-skeleton-line short" />
            <div className="bps-skeleton-block bps-skeleton-line medium" />
            <div className="bps-skeleton-block bps-skeleton-line" />
            <div className="bps-skeleton-block bps-skeleton-line" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RoomsView({ setActiveView }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePhotoByRoom, setActivePhotoByRoom] = useState({});

  useEffect(() => {
    async function fetchRooms() {
      try {
        const res = await catalogApi.getRooms();
        if (res.success && res.data) {
          setRooms(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('Lỗi tải danh sách phòng:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchRooms();
  }, []);

  const handleSelectPhoto = (roomId, thumbIdx) => {
    setActivePhotoByRoom((prev) => ({
      ...prev,
      [roomId]: thumbIdx,
    }));
  };

  return (
    <div className="bps-view">
      {/* EDITORIAL PAGE HERO */}
      <section className="bps-page-hero">
        <div className="container">
          <div className="bps-page-hero-inner">
            <div>
              <div className="studio-eyebrow bps-eyebrow-rule">
                <Aperture size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Không Gian Nghệ Thuật &amp; Ánh Sáng</span>
              </div>
              <h1 className="bps-page-title font-serif">03 Không Gian Phòng Chụp Studio</h1>
              <p className="bps-page-subtitle">
                Được thiết kế kiến trúc và phong cách riêng biệt, trang bị 100% điều hòa âm trần và hệ thống ánh sáng chuyên nghiệp Godox / Profoto.
              </p>
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setActiveView('booking')}
            >
              <Calendar size={17} strokeWidth={1.75} aria-hidden="true" />
              Đặt Lịch Phòng Chụp
            </button>
          </div>
        </div>
      </section>

      {/* ROOMS SHOWCASE LIST */}
      <section className="section-padding">
        <div className="container">
          {loading ? (
            <RoomSkeletons />
          ) : (
            <div className="bps-rooms-spread-list">
              {rooms.map((room, index) => {
                const meta = ROOM_META_CONFIG[room.id] || ROOM_META_CONFIG[1];
                const activeIdx = activePhotoByRoom[room.id] ?? 0;
                const activeHeroUrl =
                  activeIdx === 0
                    ? meta.heroImage
                    : (meta.thumbnails[activeIdx] || meta.heroImage).replace('w=400', 'w=1200');

                return (
                  <article
                    key={room.id}
                    className={`bps-room-spread ${index % 2 === 1 ? 'is-reversed' : ''}`}
                  >
                    {/* Cột ảnh phòng tương tác */}
                    <div className="bps-room-gallery">
                      <div className="bps-room-hero-frame">
                        <img
                          src={activeHeroUrl}
                          alt={`${room.ten_phong} — góc chụp ${activeIdx + 1}`}
                          loading={index === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                        />
                        <span className="bps-room-badge-top tabular-nums">
                          PHÒNG 0{room.id}
                        </span>
                      </div>

                      <div className="bps-room-tagline-bar">
                        <span>{meta.tagline}</span>
                        <span className="bps-room-photo-count tabular-nums">
                          {activeIdx + 1} / {meta.thumbnails.length}
                        </span>
                      </div>

                      <div
                        className="bps-room-thumbs"
                        role="group"
                        aria-label={`Chọn góc ảnh xem trước của ${room.ten_phong}`}
                      >
                        {meta.thumbnails.map((thumb, idx) => {
                          const isSelected = activeIdx === idx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              className={`bps-room-thumb-btn ${isSelected ? 'active' : ''}`}
                              aria-pressed={isSelected}
                              aria-label={`Xem góc chụp ${idx + 1} của phòng 0${room.id}`}
                              onClick={() => handleSelectPhoto(room.id, idx)}
                            >
                              <img
                                src={thumb}
                                alt={`Góc chụp ${idx + 1} — ${room.ten_phong}`}
                                loading="lazy"
                                decoding="async"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Cột thông tin kỹ thuật */}
                    <div className="bps-room-info">
                      <div className="bps-room-meta-row">
                        <span className="badge badge-gold">
                          <Sparkles size={13} strokeWidth={1.75} aria-hidden="true" />
                          {room.phong_cach}
                        </span>
                        <span className="bps-room-code tabular-nums">
                          BO-STUDIO-RM{room.id}
                        </span>
                      </div>

                      <h2 className="bps-room-title font-serif">{meta.name}</h2>
                      <p className="bps-room-desc">{room.mo_ta}</p>

                      {/* Thông số kỹ thuật phòng */}
                      <div className="bps-room-specs">
                        {meta.specs.map((spec, sIdx) => (
                          <div key={sIdx} className="bps-spec-item">
                            <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
                            <div>
                              <span className="bps-spec-label">{spec.label}:</span>{' '}
                              <span className="bps-spec-val">{spec.value}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Concept phù hợp */}
                      <div className="bps-room-concepts">
                        <div className="bps-room-concepts-title">
                          <Palette size={15} strokeWidth={1.75} aria-hidden="true" />
                          <span>Concept tiêu biểu phù hợp phòng này:</span>
                        </div>
                        <div className="bps-room-concept-chips">
                          {meta.concepts.map((c, cIdx) => (
                            <span key={cIdx} className="bps-room-concept-chip">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Hành động */}
                      <div className="bps-room-actions">
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => setActiveView('booking')}
                        >
                          <Calendar size={16} strokeWidth={1.75} aria-hidden="true" />
                          Đặt Lịch Chụp Phòng Này
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setActiveView('concepts')}
                        >
                          Xem Tất Cả Concept
                          <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* STUDIO AMENITIES & INFRASTRUCTURE */}
          <div className="bps-amenities-section">
            <div className="section-header text-center">
              <div className="studio-eyebrow">Hạ Tầng Đạt Chuẩn</div>
              <h2 className="section-title font-serif">Tiện Nghi &amp; Cơ Sở Vật Chất Studio</h2>
              <p className="section-subtitle">
                Mọi góc nhỏ tại Bơ Photo Studio đều được chăm chút tỉ mỉ mang lại sự thoải mái nhất cho khách hàng.
              </p>
            </div>

            <div className="bps-amenities-grid">
              <div className="bps-amenity-card">
                <div className="bps-amenity-icon">
                  <Wind size={24} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3>100% Điều Hòa Âm Trần</h3>
                <p>
                  Hệ thống máy lạnh âm trần 2 chiều công suất lớn đảm bảo không gian luôn mát mẻ, khô ráo trong suốt buổi chụp.
                </p>
              </div>

              <div className="bps-amenity-card">
                <div className="bps-amenity-icon">
                  <Sparkles size={24} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3>Phòng Makeup &amp; Thay Đồ Riêng</h3>
                <p>
                  Bàn trang điểm gương đèn LED 5500K chuẩn màu, máy sấy tóc Dyson và bàn ủi hơi nước đứng chuyên dụng.
                </p>
              </div>

              <div className="bps-amenity-card">
                <div className="bps-amenity-icon">
                  <Coffee size={24} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3>Lounge Chờ &amp; Trà Bánh Miễn Phí</h3>
                <p>
                  Sofa êm ái, wifi tốc độ cao, nhạc nền nhẹ nhàng cùng trà bánh và nước khoáng phục vụ miễn phí cho khách và người thân.
                </p>
              </div>

              <div className="bps-amenity-card">
                <div className="bps-amenity-icon">
                  <Car size={24} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3>Bãi Đậu Xe Ô Tô &amp; Xe Máy An Ninh</h3>
                <p>
                  Mặt tiền rộng rãi, đỗ ô tô và xe máy thuận tiện có bảo vệ túc trực 24/7 an tâm tuyệt đối.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
