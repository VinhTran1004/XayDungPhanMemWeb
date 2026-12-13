#!/usr/bin/env node
/**
 * Script xóa sạch toàn bộ đơn đặt lịch (don_dat_lich) và các dữ liệu liên quan:
 *  1. File ảnh trên Supabase Storage (bucket studio-albums) thuộc bảng anh_album
 *  2. Bảng anh_album
 *  3. Bảng album
 *  4. Bảng chi_tiet_dich_vu_them
 *  5. Bảng lich_su_thanh_toan
 *  6. Bảng voucher (mặc định: xóa voucher sinh từ hủy đơn, reset trạng thái voucher do admin tạo;
 *     dùng --all-vouchers để xóa sạch toàn bộ bảng voucher)
 *  7. Bảng don_dat_lich
 *
 * KHÔNG đụng tới dữ liệu danh mục / tài khoản:
 *  nguoi_dung, danh_muc_dich_vu, phong_chup, concept, goi_dich_vu, dich_vu_cong_them, khung_gio_chup.
 *
 * Cách chạy (từ thư mục backend):
 *   npm run clear:bookings                          # Chạy xóa ngay lập tức
 *   node scripts/clearBookings.js --dry-run         # Xem trước số lượng bản ghi sẽ xóa
 *   node scripts/clearBookings.js --all-vouchers    # Xóa cả voucher do admin tạo thủ công
 *   node scripts/clearBookings.js --keep-storage    # Giữ lại file ảnh trên Supabase Storage
 */

const args = new Set(process.argv.slice(2));
const isDryRun = args.has('--dry-run');
const deleteAllVouchers = args.has('--all-vouchers');
const keepStorage = args.has('--keep-storage');
const showHelp = args.has('--help') || args.has('-h');

if (showHelp) {
  console.log(`
Sử dụng: node scripts/clearBookings.js [options]

Tùy chọn:
  --dry-run        Chỉ thống kê dữ liệu sẽ bị xóa, không thực hiện xóa
  --all-vouchers   Xóa toàn bộ bảng voucher (bao gồm cả voucher do admin tạo thủ công)
  --keep-storage   Không xóa file ảnh trên Supabase Storage
  --help, -h       Hiển thị hướng dẫn này
`);
  process.exit(0);
}

const supabase = require('../config/supabase');
const { BUCKET_NAME, isHttpUrl } = require('../services/storageService');

const isMissingTableOrColumnError = (error) => {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === '42703' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
};

const countRows = async (table, applyFilter) => {
  let query = supabase.from(table).select('*', { count: 'exact', head: true });
  if (typeof applyFilter === 'function') {
    query = applyFilter(query);
  }
  const { count, error } = await query;
  if (error) {
    if (isMissingTableOrColumnError(error)) return null;
    throw new Error(`Lỗi đếm bảng ${table}: ${error.message}`);
  }
  return count || 0;
};

const fetchAllAlbumStoragePaths = async () => {
  const paths = new Set();
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('anh_album')
      .select('duong_dan_anh_tho, duong_dan_anh_hoan_thien')
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Lỗi đọc danh sách ảnh từ anh_album: ${error.message}`);
    }

    if (!data || data.length === 0) break;

    for (const row of data) {
      if (row.duong_dan_anh_tho && !isHttpUrl(row.duong_dan_anh_tho)) {
        paths.add(row.duong_dan_anh_tho);
      }
      if (row.duong_dan_anh_hoan_thien && !isHttpUrl(row.duong_dan_anh_hoan_thien)) {
        paths.add(row.duong_dan_anh_hoan_thien);
      }
    }

    if (data.length < pageSize) break;
    from += pageSize;
  }

  return Array.from(paths);
};

const deleteStorageInChunks = async (paths, chunkSize = 100) => {
  let removed = 0;
  for (let i = 0; i < paths.length; i += chunkSize) {
    const chunk = paths.slice(i, i + chunkSize);
    const { error } = await supabase.storage.from(BUCKET_NAME).remove(chunk);
    if (error) {
      console.warn(`⚠️ Cảnh báo khi xóa batch storage (${i + 1}-${i + chunk.length}): ${error.message}`);
    } else {
      removed += chunk.length;
    }
  }
  return removed;
};

const main = async () => {
  if (!process.env.SUPABASE_URL || !(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY)) {
    console.error('❌ Thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY / SUPABASE_KEY trong backend/.env');
    process.exit(1);
  }

  console.log('🔍 Đang kiểm tra dữ liệu đơn đặt lịch hiện tại trên Supabase...\n');

  const [
    donDatLichCount,
    chiTietDichVuCount,
    lichSuThanhToanCount,
    albumCount,
    anhAlbumCount,
    voucherTotalCount,
    voucherFromBookingCount,
    voucherUsedByBookingCount,
    storagePaths,
  ] = await Promise.all([
    countRows('don_dat_lich'),
    countRows('chi_tiet_dich_vu_them'),
    countRows('lich_su_thanh_toan'),
    countRows('album'),
    countRows('anh_album'),
    countRows('voucher'),
    countRows('voucher', (q) => q.not('don_dat_lich_goc_id', 'is', null)),
    countRows('voucher', (q) => q.is('don_dat_lich_goc_id', null).not('don_dat_lich_su_dung_id', 'is', null)),
    fetchAllAlbumStoragePaths(),
  ]);

  const hasVoucherTable = voucherTotalCount !== null;

  console.log('📊 TỔNG QUAN DỮ LIỆU SẼ ĐƯỢC DỌN DẸP:');
  console.log(`   - don_dat_lich (Đơn đặt lịch):             ${donDatLichCount}`);
  console.log(`   - chi_tiet_dich_vu_them (Dịch vụ thêm):    ${chiTietDichVuCount}`);
  console.log(`   - lich_su_thanh_toan (Thanh toán):         ${lichSuThanhToanCount}`);
  console.log(`   - album (Album ảnh):                       ${albumCount}`);
  console.log(`   - anh_album (Bản ghi ảnh):                 ${anhAlbumCount}`);
  if (hasVoucherTable) {
    if (deleteAllVouchers) {
      console.log(`   - voucher (Xóa TOÀN BỘ):                   ${voucherTotalCount}`);
    } else {
      console.log(`   - voucher (Xóa voucher sinh từ hủy đơn):   ${voucherFromBookingCount}`);
      console.log(`   - voucher (Reset trạng thái chưa dùng):    ${voucherUsedByBookingCount}`);
    }
  } else {
    console.log('   - voucher:                                 (Bảng chưa tồn tại, bỏ qua)');
  }
  if (keepStorage) {
    console.log(`   - Supabase Storage (${BUCKET_NAME}):       BỎ QUA (--keep-storage)`);
  } else {
    console.log(`   - Supabase Storage (${BUCKET_NAME}):       ${storagePaths.length} file ảnh`);
  }

  console.log('\n🛡️  Các bảng danh mục & tài khoản (nguoi_dung, concept, goi_dich_vu, phong_chup, khung_gio_chup...) SẼ ĐƯỢC GIỮ NGUYÊN.');

  if (isDryRun) {
    console.log('\n✅ Chế độ --dry-run hoàn tất. Không có dữ liệu nào bị thay đổi.');
    return;
  }

  console.log('\n🧹 Bắt đầu xóa dữ liệu...');

  // 1. Xóa file ảnh trên Supabase Storage
  if (!keepStorage && storagePaths.length > 0) {
    const removedCount = await deleteStorageInChunks(storagePaths);
    console.log(`   ✔ Đã xóa ${removedCount}/${storagePaths.length} file ảnh trên Storage (${BUCKET_NAME})`);
  }

  // 2. Xóa bảng anh_album
  {
    const { error } = await supabase.from('anh_album').delete().gte('id', 0);
    if (error) throw new Error(`Lỗi xóa bảng anh_album: ${error.message}`);
    console.log('   ✔ Đã xóa sạch bảng anh_album');
  }

  // 3. Xóa bảng album
  {
    const { error } = await supabase.from('album').delete().gte('id', 0);
    if (error) throw new Error(`Lỗi xóa bảng album: ${error.message}`);
    console.log('   ✔ Đã xóa sạch bảng album');
  }

  // 4. Xóa bảng chi_tiet_dich_vu_them
  {
    const { error } = await supabase.from('chi_tiet_dich_vu_them').delete().gte('id', 0);
    if (error) throw new Error(`Lỗi xóa bảng chi_tiet_dich_vu_them: ${error.message}`);
    console.log('   ✔ Đã xóa sạch bảng chi_tiet_dich_vu_them');
  }

  // 5. Xóa bảng lich_su_thanh_toan
  {
    const { error } = await supabase.from('lich_su_thanh_toan').delete().gte('id', 0);
    if (error) throw new Error(`Lỗi xóa bảng lich_su_thanh_toan: ${error.message}`);
    console.log('   ✔ Đã xóa sạch bảng lich_su_thanh_toan');
  }

  // 6. Gỡ liên kết và dọn dẹp bảng voucher (nếu tồn tại)
  if (hasVoucherTable) {
    const { error: unlinkBookingErr } = await supabase
      .from('don_dat_lich')
      .update({ voucher_id: null })
      .not('voucher_id', 'is', null);

    if (unlinkBookingErr && !isMissingTableOrColumnError(unlinkBookingErr)) {
      throw new Error(`Lỗi gỡ liên kết voucher_id ở don_dat_lich: ${unlinkBookingErr.message}`);
    }

    if (deleteAllVouchers) {
      const { error: delVoucherErr } = await supabase.from('voucher').delete().gte('id', 0);
      if (delVoucherErr) throw new Error(`Lỗi xóa bảng voucher: ${delVoucherErr.message}`);
      console.log('   ✔ Đã xóa sạch toàn bộ bảng voucher');
    } else {
      const { error: resetVoucherErr } = await supabase
        .from('voucher')
        .update({
          da_su_dung: false,
          don_dat_lich_su_dung_id: null,
          ngay_su_dung: null,
        })
        .is('don_dat_lich_goc_id', null)
        .not('don_dat_lich_su_dung_id', 'is', null);

      if (resetVoucherErr) {
        throw new Error(`Lỗi reset trạng thái voucher thủ công: ${resetVoucherErr.message}`);
      }

      const { error: delBookingVoucherErr } = await supabase
        .from('voucher')
        .delete()
        .not('don_dat_lich_goc_id', 'is', null);

      if (delBookingVoucherErr) {
        throw new Error(`Lỗi xóa voucher sinh từ đơn đặt lịch: ${delBookingVoucherErr.message}`);
      }

      console.log('   ✔ Đã xóa voucher sinh từ hủy đơn và reset voucher admin về trạng thái chưa sử dụng');
    }
  }

  // 7. Xóa bảng don_dat_lich
  {
    const { error } = await supabase.from('don_dat_lich').delete().gte('id', 0);
    if (error) throw new Error(`Lỗi xóa bảng don_dat_lich: ${error.message}`);
    console.log('   ✔ Đã xóa sạch bảng don_dat_lich');
  }

  console.log('\n🎉 Hoàn tất! Toàn bộ đơn đặt lịch và dữ liệu liên quan đã được xóa sạch.');
};

main().catch((err) => {
  console.error('\n❌ Thực thi thất bại:', err.message);
  process.exit(1);
});
