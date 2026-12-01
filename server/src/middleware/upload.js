// ==============================================================================
// File Upload Middleware (server/src/middleware/upload.js)
// ==============================================================================
// Uses Multer memoryStorage so uploaded files stay in memory buffers and are
// streamed directly to Cloudinary without touching the server filesystem.

const multer = require("multer");

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif"
]);

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
    const error = new Error(
      "Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed."
    );
    error.statusCode = 400;
    return cb(error, false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES
  },
  fileFilter
});

/**
 * Middleware for single optional post image upload under field name "image".
 * Converts Multer errors into clean HTTP 400 responses.
 */
function uploadPostImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "Image size exceeds the 5 MB limit."
        });
      }
      return res.status(400).json({
        success: false,
        message: `File upload error: ${err.message}`
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || "Invalid file upload."
    });
  });
}

module.exports = {
  uploadPostImage,
  MAX_IMAGE_SIZE_BYTES,
  ALLOWED_IMAGE_MIME_TYPES
};
