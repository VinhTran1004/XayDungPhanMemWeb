# Bơ Photo Studio — Website Đặt Lịch Chụp Ảnh Trực Tuyến

Đồ án môn học **Xây dựng Phần mềm Web** — **Nhóm 8**.  
Website triển khai trực tuyến: https://nhom8xdpmw.vercel.app

## Thông tin nhóm thực hiện
- **Giảng viên hướng dẫn:** Thầy Trần Văn Hùng
- **Thành viên:**
  - **Trần Quang Vinh** — Backend (Node.js, Express.js RESTful API, Supabase PostgreSQL, VNPay)
  - **Huỳnh Minh Trí** — Frontend (React 19, Vite, UI/UX khách hàng & Admin Dashboard)

## Công nghệ sử dụng
- **Frontend:** React 19, Vite, Lucide Icons, CSS Design System
- **Backend:** Node.js, Express.js, Zod, Multer
- **Cơ sở dữ liệu & Lưu trữ:** Supabase (PostgreSQL, Supabase Storage)
- **Bảo mật & Thanh toán:** JWT, bcryptjs, VNPay / VietQR
- **Triển khai:** Vercel

## Chức năng chính
- **Khách hàng:** Khám phá concept & bảng giá, xem phòng chụp, kiểm tra ca trống theo thời gian thực, đặt lịch & giữ chỗ 15 phút, áp mã Voucher, thanh toán cọc 30%, đổi lịch / hủy lịch bảo lưu cọc.
- **Quản trị viên (Admin):** Dashboard thống kê doanh thu & tỷ lệ sử dụng phòng/gói chụp, quản lý toàn diện (CRUD) đơn đặt lịch, concept, gói dịch vụ, phòng chụp, người dùng, nhiếp ảnh gia và voucher.

## Chạy dự án ở môi trường Local
```bash
# Cài đặt và chạy Frontend
cd frontend
npm install
npm run dev

# Cài đặt và chạy Backend
cd backend
npm install
npm run dev
```
