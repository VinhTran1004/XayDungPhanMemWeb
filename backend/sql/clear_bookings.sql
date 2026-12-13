-- Script SQL xóa sạch toàn bộ đơn đặt lịch và các dữ liệu liên quan
-- Chạy trong Supabase Dashboard -> SQL Editor
-- Lưu ý: Script này KHÔNG xóa file ảnh trên Supabase Storage.
--        Nếu muốn xóa cả file trên Storage, hãy dùng Node script: backend/scripts/clearBookings.js

BEGIN;

-- 1. Gỡ liên kết voucher <-> don_dat_lich (nếu bảng voucher đã được tạo)
DO $$
BEGIN
  IF to_regclass('public.voucher') IS NOT NULL THEN
    -- Gỡ FK voucher_id trên đơn đặt lịch
    UPDATE public.don_dat_lich SET voucher_id = NULL WHERE voucher_id IS NOT NULL;

    -- Reset lại voucher do admin tạo thủ công (nếu đã dùng cho đơn bị xóa)
    UPDATE public.voucher
    SET da_su_dung = false,
        don_dat_lich_su_dung_id = NULL,
        ngay_su_dung = NULL
    WHERE don_dat_lich_goc_id IS NULL
      AND don_dat_lich_su_dung_id IS NOT NULL;

    -- Xóa các voucher được sinh ra từ việc hủy đơn đặt lịch
    DELETE FROM public.voucher WHERE don_dat_lich_goc_id IS NOT NULL;

    -- Nếu muốn xóa SẠCH cả voucher do admin tạo thủ công, bỏ comment dòng dưới:
    -- TRUNCATE TABLE public.voucher RESTART IDENTITY CASCADE;
  END IF;
END $$;

-- 2. Xóa sạch dữ liệu các bảng liên quan tới đơn đặt lịch và reset lại sequence ID về 1
TRUNCATE TABLE
  public.anh_album,
  public.album,
  public.chi_tiet_dich_vu_them,
  public.lich_su_thanh_toan,
  public.don_dat_lich
RESTART IDENTITY CASCADE;

COMMIT;
