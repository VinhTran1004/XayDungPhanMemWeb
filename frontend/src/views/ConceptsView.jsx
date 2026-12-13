import React, { useState, useEffect } from 'react';
import { catalogApi } from '../api/client';
import {
  Aperture,
  Calendar,
  Camera,
  DoorOpen,
  Maximize2,
  RotateCcw,
  Search,
  Shirt,
  X,
} from 'lucide-react';
import './catalog.css';

function ConceptSkeletons({ count = 6 }) {
  return (
    <div className="bps-concepts-grid" aria-busy="true" aria-label="Đang tải danh sách concept">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="bps-skeleton-card" aria-hidden="true">
          <div className="bps-skeleton-block bps-skeleton-media" />
          <div className="bps-skeleton-block bps-skeleton-line short" />
          <div className="bps-skeleton-block bps-skeleton-line medium" />
          <div className="bps-skeleton-block bps-skeleton-line" />
        </div>
      ))}
    </div>
  );
}

export default function ConceptsView({ onSelectConcept, onOpenConceptDetail }) {
  const [concepts, setConcepts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedRoom, setSelectedRoom] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const [conceptsRes, catRes, roomsRes] = await Promise.all([
          catalogApi.getConcepts(),
          catalogApi.getCategories(),
          catalogApi.getRooms(),
        ]);

        if (conceptsRes.success && conceptsRes.data) {
          setConcepts(Array.isArray(conceptsRes.data) ? conceptsRes.data : []);
        }
        if (catRes.success && catRes.data) {
          setCategories(Array.isArray(catRes.data) ? catRes.data : []);
        }
        if (roomsRes.success && roomsRes.data) {
          setRooms(Array.isArray(roomsRes.data) ? roomsRes.data : []);
        }
      } catch (err) {
        console.error('Lỗi tải danh sách concept:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedRoom('all');
    setSearchQuery('');
  };

  // Filter logic (preserved 100%)
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredConcepts = (Array.isArray(concepts) ? concepts : []).filter((c) => {
    const matchCat =
      selectedCategory === 'all' ||
      c.danh_muc_id === Number(selectedCategory) ||
      c.danh_muc_dich_vu?.id === Number(selectedCategory);

    const matchRoom =
      selectedRoom === 'all' ||
      c.phong_chup_id === Number(selectedRoom) ||
      c.phong_chup?.id === Number(selectedRoom);

    const matchSearch =
      !normalizedQuery ||
      c.ten_concept.toLowerCase().includes(normalizedQuery) ||
      (c.mo_ta && c.mo_ta.toLowerCase().includes(normalizedQuery));

    return matchCat && matchRoom && matchSearch;
  });

  const hasActiveFilters =
    selectedCategory !== 'all' || selectedRoom !== 'all' || searchQuery.trim() !== '';

  return (
    <div className="bps-view">
      {/* EDITORIAL PAGE HEADER */}
      <section className="bps-page-hero">
        <div className="container">
          <div className="bps-page-hero-inner">
            <div>
              <div className="studio-eyebrow bps-eyebrow-rule">
                <Aperture size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Bộ Sưu Tập Studio</span>
              </div>
              <h1 className="bps-page-title font-serif">Concept Chụp Ảnh &amp; Portfolio</h1>
              <p className="bps-page-subtitle">
                Khám phá các phong cách chụp ảnh nghệ thuật được thiết kế độc quyền bởi đội ngũ Stylist &amp; Photographer của Bơ Photo Studio.
              </p>
            </div>
            {!loading && (
              <div className="badge badge-neutral tabular-nums">
                <Camera size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{concepts.length} Concept Lưu Trữ</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FILTER & PORTFOLIO ARCHIVE */}
      <section className="section-padding">
        <div className="container">
          <div className="bps-filter-panel" role="search" aria-label="Bộ lọc bộ sưu tập concept">
            <div className="bps-filter-top-row">
              <div className="bps-search-field">
                <label htmlFor="concept-search-input" className="sr-only">
                  Tìm kiếm tên concept hoặc phong cách
                </label>
                <Search
                  size={18}
                  strokeWidth={1.75}
                  className="bps-search-icon"
                  aria-hidden="true"
                />
                <input
                  id="concept-search-input"
                  type="search"
                  className="bps-search-input"
                  placeholder="Tìm kiếm tên concept, phong cách, mô tả..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="bps-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                  >
                    <X size={16} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="bps-select-wrap">
                <label htmlFor="concept-room-select" className="sr-only">
                  Lọc theo phòng chụp
                </label>
                <DoorOpen
                  size={17}
                  strokeWidth={1.75}
                  className="bps-select-icon"
                  aria-hidden="true"
                />
                <select
                  id="concept-room-select"
                  className="bps-filter-select"
                  value={selectedRoom}
                  onChange={(e) => setSelectedRoom(e.target.value)}
                >
                  <option value="all">Tất Cả Phòng Chụp</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.ten_phong}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bps-filter-bottom-row">
              <div
                className="bps-filter-pills"
                role="group"
                aria-label="Lọc theo danh mục dịch vụ"
              >
                <button
                  type="button"
                  className={`bps-filter-pill ${selectedCategory === 'all' ? 'active' : ''}`}
                  aria-pressed={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                >
                  Tất Cả Thể Loại
                </button>
                {categories.map((cat) => {
                  const active = selectedCategory === String(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`bps-filter-pill ${active ? 'active' : ''}`}
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(String(cat.id))}
                    >
                      {cat.ten_danh_muc}
                    </button>
                  );
                })}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={resetFilters}
                >
                  <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
                  Đặt lại
                </button>
              )}
            </div>
          </div>

          {/* LIVE RESULT SUMMARY */}
          {!loading && (
            <div className="bps-archive-meta">
              <div className="bps-archive-count tabular-nums" role="status" aria-live="polite">
                Hiển thị <strong>{filteredConcepts.length}</strong> / {concepts.length} concept
              </div>
            </div>
          )}

          {/* CONCEPTS LIST */}
          {loading ? (
            <ConceptSkeletons count={6} />
          ) : filteredConcepts.length === 0 ? (
            <div className="bps-empty-wrap">
              <div className="empty-state-box text-center">
                <Camera size={32} strokeWidth={1.5} color="var(--text-tertiary)" aria-hidden="true" />
                <h2 className="font-serif">Không tìm thấy concept phù hợp</h2>
                <p>
                  Thử thay đổi từ khóa tìm kiếm, chọn phòng chụp khác hoặc đặt lại toàn bộ bộ lọc.
                </p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={resetFilters}
                >
                  <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
                  Đặt lại bộ lọc
                </button>
              </div>
            </div>
          ) : (
            <div className="bps-concepts-grid">
              {filteredConcepts.map((concept) => {
                const sampleCount = Array.isArray(concept.danh_sach_hinh_mau)
                  ? concept.danh_sach_hinh_mau.length
                  : 0;
                return (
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
                        <span className="bps-concept-zoom-pill tabular-nums" aria-hidden="true">
                          <Maximize2 size={13} strokeWidth={1.75} />
                          {sampleCount > 1 ? `${sampleCount} ảnh mẫu` : 'Xem mẫu'}
                        </span>
                      </button>
                    </div>

                    <div className="bps-concept-body">
                      <div className="bps-concept-category">
                        {concept.danh_muc_dich_vu?.ten_danh_muc || 'Concept Nghệ Thuật'}
                      </div>
                      <h2 className="bps-concept-title font-serif">
                        <button
                          type="button"
                          className="bps-concept-title-btn"
                          onClick={() => onOpenConceptDetail(concept)}
                        >
                          {concept.ten_concept}
                        </button>
                      </h2>
                      <p className="bps-concept-summary">{concept.mo_ta}</p>

                      {concept.goi_y_trang_phuc && (
                        <div className="bps-concept-outfit">
                          <Shirt size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>
                            <strong>Trang phục gợi ý:</strong> {concept.goi_y_trang_phuc}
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
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
