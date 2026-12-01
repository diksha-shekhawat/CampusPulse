// ==============================================================================
// Post Routes (server/src/routes/postRoutes.js)
// ==============================================================================
// Defines endpoints for feeds, post creation, voting, and event registrations.

const express = require("express");
const router = express.Router();

const {
  createPost,
  getFeed,
  votePoll,
  registerEvent,
  getUpcomingEvents,
  getMyPosts,
  deletePost,
  toggleLikePost,
  removeLikePost,
  toggleSavePost,
  removeSavePost,
  getSavedPosts
} = require("../controllers/postController");

const { protect, authorize } = require("../middleware/auth");
const { uploadPostImage } = require("../middleware/upload");
const {
  publicApiRateLimiter,
  sensitiveActionRateLimiter
} = require("../middleware/rateLimiter");

// Helper for public/optional auth (so logged-in students get personalized vote/RSVP status)
const optionalAuth = async (req, res, next) => {
  if ((req.cookies && req.cookies.token) || req.headers.authorization) {
    return protect(req, res, next);
  }
  next();
};

// ------------------------------------------------------------------------------
// Feed & Public Interaction Routes
// ------------------------------------------------------------------------------

// Student Feed (supports ?tab=following and ?tab=discover)
router.get("/feed", optionalAuth, publicApiRateLimiter, getFeed);

// Today & Tomorrow Upcoming Events Spotlight
router.get("/upcoming-events", optionalAuth, publicApiRateLimiter, getUpcomingEvents);

// Student Bookmarked / Saved Posts
router.get("/saved", protect, authorize("student"), publicApiRateLimiter, getSavedPosts);

// ------------------------------------------------------------------------------
// Student Action Routes
// ------------------------------------------------------------------------------

// Cast a vote on a poll (Student only)
router.post("/:id/vote", protect, authorize("student"), sensitiveActionRateLimiter, votePoll);

// RSVP / Register for an event (Student only)
router.post("/:id/register", protect, authorize("student"), sensitiveActionRateLimiter, registerEvent);

// Like / Unlike a post (Student only)
router.post("/:id/like", protect, authorize("student"), sensitiveActionRateLimiter, toggleLikePost);
router.delete("/:id/like", protect, authorize("student"), sensitiveActionRateLimiter, removeLikePost);

// Save / Unsave a post bookmark (Student only)
router.post("/:id/save", protect, authorize("student"), sensitiveActionRateLimiter, toggleSavePost);
router.delete("/:id/save", protect, authorize("student"), sensitiveActionRateLimiter, removeSavePost);

// ------------------------------------------------------------------------------
// Organisation Content Management Routes
// ------------------------------------------------------------------------------

// Create a new post (Organisation only, optional image upload via Multer -> Cloudinary)
router.post("/", protect, authorize("organisation"), sensitiveActionRateLimiter, uploadPostImage, createPost);

// Get all posts published by the logged-in organisation
router.get("/my-posts", protect, authorize("organisation"), publicApiRateLimiter, getMyPosts);

// Delete a post (Organisation owner or Admin)
router.delete("/:id", protect, authorize("organisation", "admin"), sensitiveActionRateLimiter, deletePost);

module.exports = router;
