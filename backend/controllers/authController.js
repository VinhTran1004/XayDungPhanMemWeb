const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const supabase = require('../config/supabase');
const { AppError, sendSuccess } = require('../utils/response');
const { USER_PUBLIC_FIELDS } = require('../middlewares/authMiddleware');

const registerSchema = z.object({
  ho_ten: z.string({ required_error: 'Vui lòng nhập họ tên' }).trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  email: z.string({ required_error: 'Vui lòng nhập email' }).trim().email('Email không đúng định dạng'),
  so_dien_thoai: z
    .string({ required_error: 'Vui lòng nhập số điện thoại' })
    .trim()
    .regex(/^(0|\+84)[0-9]{8,10}$/, 'Số điện thoại không hợp lệ'),
  mat_khau: z.string({ required_error: 'Vui lòng nhập mật khẩu' }).min(6, 'Mật khẩu tối thiểu 6 ký tự').max(100),
});

const loginSchema = z.object({
  email: z.string({ required_error: 'Vui lòng nhập email' }).trim().email('Email không đúng định dạng'),
  mat_khau: z.string({ required_error: 'Vui lòng nhập mật khẩu' }).min(1, 'Vui lòng nhập mật khẩu'),
});

const googleLoginSchema = z.object({
  credential: z.string({ required_error: 'Thiếu mã xác thực Google (credential)' }).min(10, 'Mã xác thực Google không hợp lệ'),
});

const facebookLoginSchema = z.object({
  code: z.string({ required_error: 'Thiếu mã xác thực Facebook (code)' }).min(5, 'Mã xác thực Facebook không hợp lệ'),
  redirect_uri: z.string({ required_error: 'Thiếu redirect_uri' }).url('redirect_uri không hợp lệ'),
});

const signAccessToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new AppError('Hệ thống chưa cấu hình JWT_SECRET', 500, 'SERVER_CONFIG_ERROR');
  }
  return jwt.sign(
    { id: user.id, email: user.email, vai_tro: user.vai_tro },
    jwtSecret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const stripPassword = (user) => {
  const { mat_khau: _removed, ...publicUser } = user;
  return publicUser;
};

/**
 * POST /api/auth/register
 * Register a new customer account (`vai_tro = 'khach_hang'`).
 */
const register = async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const email = parsed.email.toLowerCase();

    const { data: existingUser, error: checkError } = await supabase
      .from('nguoi_dung')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (checkError) {
      throw new AppError(`Lỗi kiểm tra email: ${checkError.message}`, 500, 'DATABASE_ERROR');
    }

    if (existingUser) {
      throw new AppError('Email này đã được đăng ký', 409, 'EMAIL_EXISTS');
    }

    const hashedPassword = await bcrypt.hash(parsed.mat_khau, 10);

    const { data: createdUser, error: insertError } = await supabase
      .from('nguoi_dung')
      .insert([
        {
          ho_ten: parsed.ho_ten,
          email,
          so_dien_thoai: parsed.so_dien_thoai,
          mat_khau: hashedPassword,
          vai_tro: 'khach_hang',
          trang_thai: true,
        },
      ])
      .select(USER_PUBLIC_FIELDS)
      .single();

    if (insertError) {
      throw new AppError(`Không thể tạo tài khoản: ${insertError.message}`, 400, 'CREATE_USER_FAILED');
    }

    const token = signAccessToken(createdUser);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Đăng ký tài khoản thành công',
      data: {
        token,
        user: createdUser,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/login
 * Authenticate user with email & password and issue a JWT.
 */
const login = async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const email = parsed.email.toLowerCase();

    const { data: user, error } = await supabase
      .from('nguoi_dung')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (error) {
      throw new AppError(`Lỗi đăng nhập: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!user) {
      throw new AppError('Email hoặc mật khẩu không chính xác', 401, 'INVALID_CREDENTIALS');
    }

    if (user.trang_thai === false) {
      throw new AppError('Tài khoản của bạn đã bị khóa', 403, 'ACCOUNT_DISABLED');
    }

    const isMatch = await bcrypt.compare(parsed.mat_khau, user.mat_khau || '');
    if (!isMatch) {
      throw new AppError('Email hoặc mật khẩu không chính xác', 401, 'INVALID_CREDENTIALS');
    }

    const publicUser = stripPassword(user);
    const token = signAccessToken(publicUser);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Đăng nhập thành công',
      data: {
        token,
        user: publicUser,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/google
 * Verify Google ID Token (GIS credential), find or create customer account, and issue a JWT.
 */
const googleLogin = async (req, res, next) => {
  try {
    const parsed = googleLoginSchema.parse(req.body || {});
    const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!googleClientId) {
      throw new AppError('Hệ thống chưa cấu hình GOOGLE_CLIENT_ID', 500, 'SERVER_CONFIG_ERROR');
    }

    // Xác thực Google ID Token trực tiếp qua Google tokeninfo endpoint
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(parsed.credential)}`
    );
    const tokenInfo = await verifyRes.json().catch(() => ({}));

    if (!verifyRes.ok || tokenInfo.error_description || !tokenInfo.email) {
      throw new AppError('Token đăng nhập Google không hợp lệ hoặc đã hết hạn', 401, 'INVALID_GOOGLE_TOKEN');
    }

    const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
    const isEmailVerified = tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';

    if (tokenInfo.aud !== googleClientId || !validIssuers.includes(tokenInfo.iss) || !isEmailVerified) {
      throw new AppError('Thông tin xác thực Google không khớp với ứng dụng', 401, 'INVALID_GOOGLE_AUDIENCE');
    }

    const email = String(tokenInfo.email).trim().toLowerCase();
    const googleName = String(tokenInfo.name || email.split('@')[0]).trim().slice(0, 120);
    const googlePicture = tokenInfo.picture ? String(tokenInfo.picture).trim() : null;

    const { data: existingUser, error: fetchError } = await supabase
      .from('nguoi_dung')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (fetchError) {
      throw new AppError(`Lỗi truy vấn tài khoản: ${fetchError.message}`, 500, 'DATABASE_ERROR');
    }

    let userRecord = existingUser;

    if (userRecord) {
      if (userRecord.trang_thai === false) {
        throw new AppError('Tài khoản của bạn đã bị khóa', 403, 'ACCOUNT_DISABLED');
      }

      // Cập nhật ảnh đại diện Google nếu tài khoản chưa có avatar
      if (!userRecord.anh_dai_dien && googlePicture) {
        const { data: updatedUser } = await supabase
          .from('nguoi_dung')
          .update({ anh_dai_dien: googlePicture })
          .eq('id', userRecord.id)
          .select(USER_PUBLIC_FIELDS)
          .maybeSingle();
        if (updatedUser) {
          userRecord = updatedUser;
        }
      }
    } else {
      // Tạo mới tài khoản khách hàng nếu đăng nhập Google lần đầu
      const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      const { data: createdUser, error: insertError } = await supabase
        .from('nguoi_dung')
        .insert([
          {
            ho_ten: googleName,
            email,
            so_dien_thoai: '',
            mat_khau: randomPasswordHash,
            vai_tro: 'khach_hang',
            anh_dai_dien: googlePicture,
            trang_thai: true,
          },
        ])
        .select(USER_PUBLIC_FIELDS)
        .single();

      if (insertError) {
        throw new AppError(`Không thể tạo tài khoản từ Google: ${insertError.message}`, 400, 'CREATE_USER_FAILED');
      }

      userRecord = createdUser;
    }

    const publicUser = stripPassword(userRecord);
    const token = signAccessToken(publicUser);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Đăng nhập bằng Google thành công',
      data: {
        token,
        user: publicUser,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/facebook
 * Exchange Facebook OAuth authorization code for an access token, verify user profile via Graph API,
 * find or create customer account, and issue a JWT.
 */
const facebookLogin = async (req, res, next) => {
  try {
    const parsed = facebookLoginSchema.parse(req.body || {});
    const fbAppId = (process.env.FACEBOOK_APP_ID || '').trim();
    const fbAppSecret = (process.env.FACEBOOK_APP_SECRET || '').trim();

    if (!fbAppId || !fbAppSecret) {
      throw new AppError('Hệ thống chưa cấu hình FACEBOOK_APP_ID hoặc FACEBOOK_APP_SECRET', 500, 'SERVER_CONFIG_ERROR');
    }

    // Bước 1: Đổi authorization code lấy access_token từ Facebook Graph API
    const tokenParams = new URLSearchParams({
      client_id: fbAppId,
      client_secret: fbAppSecret,
      redirect_uri: parsed.redirect_uri,
      code: parsed.code,
    });

    const tokenRes = await fetch(`https://graph.facebook.com/v20.0/oauth/access_token?${tokenParams.toString()}`);
    const tokenData = await tokenRes.json().catch(() => ({}));

    if (!tokenRes.ok || !tokenData.access_token) {
      const fbMsg = tokenData?.error?.message || 'Mã xác thực Facebook không hợp lệ hoặc đã hết hạn';
      throw new AppError(fbMsg, 401, 'INVALID_FACEBOOK_CODE');
    }

    // Bước 2: Ký appsecret_proof và lấy thông tin hồ sơ người dùng Facebook
    const appsecretProof = crypto
      .createHmac('sha256', fbAppSecret)
      .update(tokenData.access_token)
      .digest('hex');

    const profileParams = new URLSearchParams({
      fields: 'id,name,email,picture.type(large)',
      access_token: tokenData.access_token,
      appsecret_proof: appsecretProof,
    });

    const profileRes = await fetch(`https://graph.facebook.com/v20.0/me?${profileParams.toString()}`);
    const fbProfile = await profileRes.json().catch(() => ({}));

    if (!profileRes.ok || !fbProfile.id) {
      const fbMsg = fbProfile?.error?.message || 'Không thể lấy thông tin tài khoản từ Facebook';
      throw new AppError(fbMsg, 401, 'FACEBOOK_PROFILE_FAILED');
    }

    // Một số tài khoản Facebook đăng ký bằng SĐT không trả email -> tạo email định danh nội bộ theo Facebook ID
    const email = fbProfile.email
      ? String(fbProfile.email).trim().toLowerCase()
      : `fb_${fbProfile.id}@facebook.local`;
    const fbName = String(fbProfile.name || `Facebook User ${fbProfile.id}`).trim().slice(0, 120);
    const fbPicture = fbProfile.picture?.data?.url ? String(fbProfile.picture.data.url).trim() : null;

    const { data: existingUser, error: fetchError } = await supabase
      .from('nguoi_dung')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (fetchError) {
      throw new AppError(`Lỗi truy vấn tài khoản: ${fetchError.message}`, 500, 'DATABASE_ERROR');
    }

    let userRecord = existingUser;

    if (userRecord) {
      if (userRecord.trang_thai === false) {
        throw new AppError('Tài khoản của bạn đã bị khóa', 403, 'ACCOUNT_DISABLED');
      }

      if (!userRecord.anh_dai_dien && fbPicture) {
        const { data: updatedUser } = await supabase
          .from('nguoi_dung')
          .update({ anh_dai_dien: fbPicture })
          .eq('id', userRecord.id)
          .select(USER_PUBLIC_FIELDS)
          .maybeSingle();
        if (updatedUser) {
          userRecord = updatedUser;
        }
      }
    } else {
      const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      const { data: createdUser, error: insertError } = await supabase
        .from('nguoi_dung')
        .insert([
          {
            ho_ten: fbName,
            email,
            so_dien_thoai: '',
            mat_khau: randomPasswordHash,
            vai_tro: 'khach_hang',
            anh_dai_dien: fbPicture,
            trang_thai: true,
          },
        ])
        .select(USER_PUBLIC_FIELDS)
        .single();

      if (insertError) {
        throw new AppError(`Không thể tạo tài khoản từ Facebook: ${insertError.message}`, 400, 'CREATE_USER_FAILED');
      }

      userRecord = createdUser;
    }

    const publicUser = stripPassword(userRecord);
    const token = signAccessToken(publicUser);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Đăng nhập bằng Facebook thành công',
      data: {
        token,
        user: publicUser,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/auth/me
 * Return current authenticated user profile.
 */
const getMe = async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Lấy thông tin tài khoản thành công',
    data: req.user,
  });
};

module.exports = {
  register,
  login,
  googleLogin,
  facebookLogin,
  getMe,
};
