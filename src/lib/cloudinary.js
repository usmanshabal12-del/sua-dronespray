import { v2 as cloudinary } from 'cloudinary';

function ensureConfigured() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local.'
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

/**
 * Uploads a Buffer to Cloudinary under sua-dronespray/scans.
 */
export async function uploadCropImageToCloudinary(buffer, mimeType, userId) {
  ensureConfigured();

  const base64 = buffer.toString('base64');
  const dataUri = `data:${mimeType};base64,${base64}`;

  const result = await cloudinary.uploader.upload(dataUri, {
    folder: `sua-dronespray/scans/${userId}`,
    resource_type: 'image',
    transformation: [{ width: 1024, crop: 'limit', quality: 'auto:good' }],
  });

  return {
    secureUrl: result.secure_url,
    publicId: result.public_id,
  };
}
