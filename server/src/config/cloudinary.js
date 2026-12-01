// ==============================================================================
// Cloudinary Configuration (server/src/config/cloudinary.js)
// ==============================================================================
// Configures Cloudinary v2 client and exposes helpers for streaming in-memory
// buffers directly to Cloudinary (zero server disk writes) and deleting assets.

const cloudinary = require("cloudinary").v2;

function getCloudinaryCredentials() {
  return {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  };
}

function isCloudinaryConfigured() {
  const { cloud_name, api_key, api_secret } = getCloudinaryCredentials();
  return Boolean(cloud_name && api_key && api_secret);
}

/**
 * Configure and return the Cloudinary SDK instance.
 */
function configureCloudinary() {
  const creds = getCloudinaryCredentials();
  cloudinary.config({
    cloud_name: creds.cloud_name,
    api_key: creds.api_key,
    api_secret: creds.api_secret,
    secure: true
  });
  return cloudinary;
}

/**
 * Upload an in-memory file buffer to Cloudinary via upload_stream.
 * @param {Buffer} buffer - File buffer from multer memoryStorage
 * @param {object} [options] - Optional Cloudinary upload options
 * @returns {Promise<{ secureUrl: string, publicId: string }>}
 */
function uploadImageBuffer(buffer, options = {}) {
  const client = configureCloudinary();
  return new Promise((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        folder: options.folder || "campuspulse/posts",
        resource_type: "image"
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id
        });
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Delete an image from Cloudinary by publicId.
 * @param {string} publicId
 */
async function deleteImageByPublicId(publicId) {
  if (!publicId || !isCloudinaryConfigured()) {
    return null;
  }
  const client = configureCloudinary();
  return client.uploader.destroy(publicId, { resource_type: "image" });
}

module.exports = {
  isCloudinaryConfigured,
  uploadImageBuffer,
  deleteImageByPublicId
};
