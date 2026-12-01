// ==============================================================================
// Authentication Routes (server/src/routes/authRoutes.js)
// ==============================================================================
// Defines all auth-related endpoints per Section 5 of the V1 Blueprint.

const express = require("express");
const router = express.Router();

const {
  registerStudent,
  loginStudent,
  loginOrganisation,
  changeOrganisationPassword,
  loginAdmin,
  getMe,
  logout
} = require("../controllers/authController");

const { protect, authorize } = require("../middleware/auth");
const { authRateLimiter, otpRateLimiter } = require("../middleware/rateLimiter");

// ------------------------------------------------------------------------------
// Public Routes
// ------------------------------------------------------------------------------

// Student Registration & Login (IP-based rate limit against brute-force/spam)
router.post("/student/register", authRateLimiter, registerStudent);
router.post("/student/login", authRateLimiter, loginStudent);

// Organisation Login
router.post("/organisation/login", authRateLimiter, loginOrganisation);

// Admin Login
router.post("/admin/login", authRateLimiter, loginAdmin);

// Logout (clears cookie)
router.post("/logout", logout);

// ------------------------------------------------------------------------------
// Protected Routes
// ------------------------------------------------------------------------------

// Get current session info (requires valid cookie)
router.get("/me", protect, getMe);

// Organisation password change (first-login requirement, per-user rate limit)
router.post(
  "/organisation/change-password",
  protect,
  authorize("organisation"),
  otpRateLimiter,
  changeOrganisationPassword
);

module.exports = router;
