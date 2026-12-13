const crypto = require('crypto');
const path = require('path');
const supabase = require('../config/supabase');
const { AppError } = require('../utils/response');

const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || 'studio-albums';
const PUBLIC_BUCKET_NAME = process.env.SUPABASE_PUBLIC_BUCKET || 'studio-public';

const isHttpUrl = (value) => typeof value === 'string' && (/^https?:\/\//i.test(value) || value.startsWith('/'));

/**
 * Upload a file buffer to the private Supabase Storage bucket and return its storage path.
 */
const uploadBufferToStorage = async ({ buffer, originalName, mimeType, folder }) => {
  const ext = path.extname(originalName || '').toLowerCase() || '.jpg';
  const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const storagePath = `${folder}/${uniqueName}`;

  const { error } = await supabase.storage.from(BUCKET_NAME).upload(storagePath, buffer, {
    contentType: mimeType || 'image/jpeg',
    upsert: false,
  });

  if (error) {
    throw new AppError(`Lỗi upload ảnh lên Supabase Storage: ${error.message}`, 500, 'STORAGE_UPLOAD_FAILED');
  }

  return storagePath;
};

/**
 * Resolve an array of storage paths or external HTTP URLs into viewable/downloadable URLs.
 */
const resolveStorageUrls = async (pathsOrUrls, { expiresIn = 3600, download = false } = {}) => {
  const result = new Array(pathsOrUrls.length).fill(null);
  const storageIndices = [];
  const storagePaths = [];

  pathsOrUrls.forEach((item, idx) => {
    if (!item) {
      result[idx] = null;
    } else if (isHttpUrl(item)) {
      result[idx] = item;
    } else {
      storageIndices.push(idx);
      storagePaths.push(item);
    }
  });

  if (storagePaths.length > 0) {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrls(storagePaths, expiresIn, { download });

    if (error) {
      throw new AppError(`Lỗi tạo link xem ảnh bảo mật: ${error.message}`, 500, 'SIGNED_URL_FAILED');
    }

    (data || []).forEach((entry, i) => {
      const targetIdx = storageIndices[i];
      result[targetIdx] = entry.signedUrl || null;
    });
  }

  return result;
};

/**
 * Delete files from Supabase Storage (ignoring external HTTP URLs).
 */
const deleteFromStorage = async (pathsOrUrls) => {
  const storagePaths = (pathsOrUrls || []).filter((p) => p && !isHttpUrl(p));
  if (storagePaths.length === 0) return;
  await supabase.storage.from(BUCKET_NAME).remove(storagePaths);
};

/**
 * Upload a public image (e.g. concept cover) to Supabase Storage and return a directly usable URL.
 * Auto-creates the public bucket if needed, and falls back to a long-lived signed URL in BUCKET_NAME if public bucket creation is restricted.
 */
const uploadPublicImageToStorage = async ({ buffer, originalName, mimeType, folder = 'concepts' }) => {
  const safeFolder = String(folder || 'concepts').replace(/[^a-zA-Z0-9_-]/g, '') || 'concepts';
  const ext = path.extname(originalName || '').toLowerCase() || '.jpg';
  const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const storagePath = `${safeFolder}/${uniqueName}`;
  const contentType = mimeType || 'image/jpeg';

  let { error: pubErr } = await supabase.storage
    .from(PUBLIC_BUCKET_NAME)
    .upload(storagePath, buffer, { contentType, upsert: false });

  if (pubErr && /bucket.*not found|not found/i.test(String(pubErr.message || ''))) {
    const { error: createErr } = await supabase.storage.createBucket(PUBLIC_BUCKET_NAME, {
      public: true,
    });
    if (!createErr || /already exists/i.test(String(createErr.message || ''))) {
      const retry = await supabase.storage
        .from(PUBLIC_BUCKET_NAME)
        .upload(storagePath, buffer, { contentType, upsert: false });
      pubErr = retry.error;
    }
  }

  if (!pubErr) {
    const { data: pubData } = supabase.storage.from(PUBLIC_BUCKET_NAME).getPublicUrl(storagePath);
    if (pubData?.publicUrl) {
      return { url: pubData.publicUrl, path: storagePath, bucket: PUBLIC_BUCKET_NAME };
    }
  }

  // Fallback: upload to existing studio bucket and create a 1-year signed URL
  const { error: fallbackErr } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, buffer, { contentType, upsert: false });

  if (fallbackErr) {
    throw new AppError(
      `Lỗi upload ảnh lên Supabase Storage: ${fallbackErr.message}`,
      500,
      'STORAGE_UPLOAD_FAILED'
    );
  }

  const { data: signedData, error: signErr } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(storagePath, 60 * 60 * 24 * 365);

  if (signErr || !signedData?.signedUrl) {
    throw new AppError(
      `Lỗi tạo đường dẫn ảnh sau khi upload: ${signErr?.message || 'Không xác định'}`,
      500,
      'SIGNED_URL_FAILED'
    );
  }

  return { url: signedData.signedUrl, path: storagePath, bucket: BUCKET_NAME };
};

module.exports = {
  BUCKET_NAME,
  PUBLIC_BUCKET_NAME,
  isHttpUrl,
  uploadBufferToStorage,
  uploadPublicImageToStorage,
  resolveStorageUrls,
  deleteFromStorage,
};
