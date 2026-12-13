const express = require('express');
const {
  createVNPayPayment,
  handleVNPayReturn,
  handleVNPayIPN,
} = require('../controllers/paymentController');
const { authenticate } = require('../middlewares/authMiddleware');

const router = express.Router();

// ============================================================================
// NHÓM API CỔNG THANH TOÁN VNPAY (SANDBOX / PRODUCTION)
// ============================================================================

// POST /api/payments/vnpay/create (Cần đăng nhập)
// -> Tạo đường dẫn thanh toán VNPay có chữ ký HMAC-SHA512 cho tiền cọc 30% của đơn đặt lịch
router.post('/vnpay/create', authenticate, createVNPayPayment);

// GET /api/payments/vnpay/return (Public - xác thực bằng vnp_SecureHash)
// -> Frontend gọi sau khi VNPay redirect khách về để kiểm tra chữ ký & cập nhật trạng thái đơn
router.get('/vnpay/return', handleVNPayReturn);

// GET /api/payments/vnpay/ipn (Public - VNPay Server gọi ngầm)
// -> Webhook IPN chuẩn VNPay trả về { RspCode, Message }
router.get('/vnpay/ipn', handleVNPayIPN);

module.exports = router;
