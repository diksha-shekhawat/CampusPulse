// ==============================================================================
// Rate Limiting Middleware (server/src/middleware/rateLimiter.js)
// ==============================================================================
// Protects sensitive authentication, password/OTP, write-action, and public API
// routes against brute-force and request flooding using express-rate-limit
// backed by rate-limit-redis (when REDIS_URL is set) or MemoryStore locally.

const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const { createRateLimitStore } = require("../config/redis");

/**
 * Key generator using authenticated user ID when available, falling back to
 * normalized IPv4/IPv6 client IP for unauthenticated requests.
 */
function ipOrUserKey(req) {
  if (req.user && req.user._id) {
    return `user:${req.user._id.toString()}`;
  }
  return ipKeyGenerator(req.ip || "unknown");
}

/**
 * Key generator strictly keyed by normalized client IP address.
 */
function ipOnlyKey(req) {
  return ipKeyGenerator(req.ip || "unknown");
}

/**
 * Factory to build consistent HTTP 429 rate limiters without duplicating config.
 */
function createLimiter({ prefix, windowMs, limit, message, keyGenerator }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    passOnStoreError: true,
    store: createRateLimitStore(prefix),
    keyGenerator,
    statusCode: 429,
    handler: (req, res) => {
      const resetTime = req.rateLimit && req.rateLimit.resetTime;
      const retryAfterSeconds = resetTime
        ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
        : Math.ceil(windowMs / 1000);

      res.status(429).json({
        success: false,
        message,
        retryAfterSeconds
      });
    }
  });
}

// 1. Strict limiter for Login & Registration endpoints (per IP)
const authRateLimiter = createLimiter({
  prefix: "rl:auth:",
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: Number(process.env.RATE_LIMIT_AUTH_MAX) || 10,
  keyGenerator: ipOnlyKey,
  message:
    "Too many authentication attempts from this IP. Please try again after 15 minutes."
});

// 2. Strict limiter for OTP / Password-change & recovery endpoints (per user or IP)
const otpRateLimiter = createLimiter({
  prefix: "rl:otp:",
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: Number(process.env.RATE_LIMIT_OTP_MAX) || 5,
  keyGenerator: ipOrUserKey,
  message:
    "Too many password or verification requests. Please wait 15 minutes before trying again."
});

// 3. Per-user limiter for write-sensitive student & organisation actions
const sensitiveActionRateLimiter = createLimiter({
  prefix: "rl:action:",
  windowMs: 60 * 1000, // 1 minute
  limit: Number(process.env.RATE_LIMIT_ACTION_MAX) || 30,
  keyGenerator: ipOrUserKey,
  message:
    "You are performing actions too quickly. Please slow down and try again shortly."
});

// 4. Public API limiter for open read endpoints (feeds, upcoming events, clubs, health)
const publicApiRateLimiter = createLimiter({
  prefix: "rl:public:",
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: Number(process.env.RATE_LIMIT_PUBLIC_MAX) || 100,
  keyGenerator: ipOrUserKey,
  message:
    "Too many requests to the Campus Pulse API. Please try again later."
});

module.exports = {
  authRateLimiter,
  otpRateLimiter,
  sensitiveActionRateLimiter,
  publicApiRateLimiter
};
