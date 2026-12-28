const rateLimit = require("express-rate-limit");

/**
 * Apply only to the login route to prevent brute-force attacks.
 * Allows 10 attempts per 15-minute window per IP address.
 */
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Only count failed attempts
  message: {
    success: false,
    message:
      "Too many login attempts from this IP address. Please try again in 15 minutes."
  },
  handler(req, res, next, options) {
    res.status(options.statusCode).json(options.message);
  }
});

/**
 * Slow automated public account creation. Count every attempt, including
 * successful registrations, so creating accounts cannot bypass the limit.
 */
const registrationRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again in an hour."
  },
  handler(req, res, next, options) {
    res.status(options.statusCode).json(options.message);
  }
});

/**
 * General API rate limiter — applied to all other API routes.
 * 200 requests per 15-minute window per IP.
 */
const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please slow down and try again shortly."
  },
  handler(req, res, next, options) {
    res.status(options.statusCode).json(options.message);
  }
});

module.exports = {
  loginRateLimiter,
  registrationRateLimiter,
  apiRateLimiter
};
