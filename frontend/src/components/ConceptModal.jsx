import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Shirt,
  DoorOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export default function ConceptModal({ concept, onClose, onBookNow }) {
  const [photoState, setPhotoState] = useState({ conceptId: null, idx: 0 });

  const conceptId = concept?.id ?? null;
  const photoList = concept
    ? concept.danh_sach_hinh_mau && concept.danh_sach_hinh_mau.length > 0
      ? concept.danh_sach_hinh_mau
      : [concept.hinh_dai_dien]
    : [];

  const activePhotoIdx =
    photoState.conceptId === conceptId && photoState.idx < photoList.length
      ? photoState.idx
      : 0;

  useEffect(() => {
    if (!concept) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft' && photoList.length > 1) {
        setPhotoState((prev) => {
          const current = prev.conceptId === conceptId ? prev.idx : 0;
          return {
            conceptId,
            idx: current === 0 ? photoList.length - 1 : current - 1,
          };
        });
      } else if (event.key === 'ArrowRight' && photoList.length > 1) {
        setPhotoState((prev) => {
          const current = prev.conceptId === conceptId ? prev.idx : 0;
          return {
            conceptId,
            idx: current === photoList.length - 1 ? 0 : current + 1,
          };
        });
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [concept, conceptId, photoList.length, onClose]);

  if (!concept) return null;

  const safeIdx = activePhotoIdx;

  const handlePrev = () => {
    setPhotoState({
      conceptId,
      idx: safeIdx === 0 ? photoList.length - 1 : safeIdx - 1,
    });
  };

  const handleNext = () => {
    setPhotoState({
      conceptId,
      idx: safeIdx === photoList.length - 1 ? 0 : safeIdx + 1,
    });
  };

  const formatFrame = (n) => String(n).padStart(2, '0');

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-content modal-content-lg concept-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="concept-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Đóng chi tiết concept"
        >
          <X size={19} aria-hidden="true" />
        </button>

        <div className="concept-modal-body">
          {/* Darkroom Gallery Carousel */}
          <div className="concept-modal-gallery">
            <div className="main-image-container">
              <img
                src={photoList[safeIdx]}
                alt={`${concept.ten_concept} — ảnh mẫu ${safeIdx + 1}`}
                className="main-image"
              />
              {photoList.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gallery-nav-btn prev"
                    onClick={handlePrev}
                    aria-label="Ảnh trước"
                  >
                    <ChevronLeft size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="gallery-nav-btn next"
                    onClick={handleNext}
                    aria-label="Ảnh tiếp theo"
                  >
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                  <div className="gallery-counter" aria-live="polite">
                    {formatFrame(safeIdx + 1)} / {formatFrame(photoList.length)}
                  </div>
                </>
              )}
            </div>

            {photoList.length > 1 && (
              <div className="thumbnail-list" role="tablist" aria-label="Danh sách ảnh mẫu">
                {photoList.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIdx}
                    aria-label={`Xem ảnh mẫu ${idx + 1}`}
                    className={`thumb-btn ${idx === safeIdx ? 'active' : ''}`}
                    onClick={() => setPhotoState({ conceptId, idx })}
                  >
                    <img src={imgUrl} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Editorial Lookbook Specs */}
          <div className="concept-modal-info">
            <div className="concept-modal-kicker">
              <span className="badge badge-gold">
                <Camera size={13} strokeWidth={1.85} aria-hidden="true" />
                <span>{concept.danh_muc_dich_vu?.ten_danh_muc || 'Concept Nghệ Thuật'}</span>
              </span>
            </div>

            <h2 id="concept-modal-title" className="concept-modal-title font-serif">
              {concept.ten_concept}
            </h2>
            <p className="concept-desc">{concept.mo_ta}</p>

            <div className="concept-feature-list">
              {concept.phong_chup && (
                <div className="concept-feature-item">
                  <div className="feature-icon" aria-hidden="true">
                    <DoorOpen size={17} strokeWidth={1.8} />
                  </div>
                  <div>
                    <div className="feature-label">Không Gian Phòng Chụp</div>
                    <div className="feature-value">{concept.phong_chup.ten_phong}</div>
                    {concept.phong_chup.phong_cach && (
                      <div className="feature-sub">{concept.phong_chup.phong_cach}</div>
                    )}
                  </div>
                </div>
              )}

              {concept.goi_y_trang_phuc && (
                <div className="concept-feature-item">
                  <div className="feature-icon" aria-hidden="true">
                    <Shirt size={17} strokeWidth={1.8} />
                  </div>
                  <div>
                    <div className="feature-label">Gợi Ý Phối Trang Phục</div>
                    <div className="feature-value">{concept.goi_y_trang_phuc}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="concept-modal-actions">
              <button
                type="button"
                className="btn-primary btn-block"
                onClick={() => {
                  onClose();
                  onBookNow(concept);
                }}
              >
                <Calendar size={17} strokeWidth={1.85} aria-hidden="true" />
                <span>Đặt Lịch Chụp Concept Này</span>
              </button>
              <p className="concept-modal-note">
                Giữ khung giờ riêng với khoản đặt cọc 30% qua VNPay
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
