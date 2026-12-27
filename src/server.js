const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const helmet = require("helmet");

dotenv.config({
  path: path.join(__dirname, "../.env")
});

const connectDB = require("./config/db");
const {
  apiRateLimiter,
  loginRateLimiter
} = require("./middleware/rateLimitMiddleware");

const queueRoutes = require("./routes/queueRoutes");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const adminAppointmentRoutes = require("./routes/adminAppointmentRoutes");
const staffRoutes = require("./routes/staffRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// Trust the Render reverse-proxy so secure cookies work over HTTPS
app.set("trust proxy", 1);

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing from .env");
}

if (
  process.env.NODE_ENV === "production" &&
  process.env.SESSION_SECRET.length < 32
) {
  throw new Error("SESSION_SECRET must be at least 32 characters in production.");
}

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is missing from .env");
}

// ─── Security Headers ────────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://accounts.google.com/gsi/client"],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
          "https://accounts.google.com/gsi/style"
        ],
        imgSrc: ["'self'", "data:", "https://lh3.googleusercontent.com"],
        connectSrc: ["'self'", "https://accounts.google.com/gsi/"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        objectSrc: ["'none'"],
        frameSrc: ["'self'", "https://accounts.google.com/"]
      }
    }
  })
);

// ─── Body Parsers ─────────────────────────────────────────────────────────────
// Allow slightly larger payloads specifically for compressed base64 profile photos.
app.use("/api/auth/profile", express.json({ limit: "512kb" }));
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

// ─── NoSQL Injection Sanitization ─────────────────────────────────────────────
// express-mongo-sanitize is incompatible with Express 5 (req.query is read-only).
// This lightweight middleware sanitizes req.body only, which covers all
// JSON API requests. Mongoose schema validation provides a second layer.
function sanitizeBody(obj) {
  if (!obj || typeof obj !== "object") return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
    } else {
      sanitizeBody(obj[key]);
    }
  }
}

app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") {
    sanitizeBody(req.body);
  }
  next();
});

// ─── Session Middleware ───────────────────────────────────────────────────────
// Must run before protected API routes.
app.use(
  session({
    name: "clinic.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: "sessions",
      ttl: 24 * 60 * 60
    }),
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);

// ─── Static Files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "../public")));

// ─── API Routes ───────────────────────────────────────────────────────────────
// Apply a shared baseline limit before route-specific authentication limits.
app.use("/api", apiRateLimiter);
app.use("/api/auth", loginRateLimiter, authRoutes);
app.use("/api/queue", queueRoutes);
app.use("/api/appointments", appointmentRoutes);
// Mount the staff-accessible appointment endpoints before the admin router.
// The admin router has a router-wide Admin guard that would otherwise catch
// /api/admin/appointments requests before their Staff/Admin guard runs.
app.use("/api/admin/appointments", adminAppointmentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/staff", staffRoutes);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "CarePoint API is running",
    timestamp: new Date().toISOString()
  });
});

// ─── 404 Handler ──────────────────────────────────────────────────────────────
app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({
      success: false,
      message: "API endpoint not found."
    });
  }
  next();
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const isDev = process.env.NODE_ENV !== "production";
  console.error("Unhandled error:", err.stack || err.message);

  res.status(err.status || 500).json({
    success: false,
    message: isDev
      ? err.message
      : "An unexpected server error occurred. Please try again."
  });
});

// ─── Server Startup ───────────────────────────────────────────────────────────
async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`CarePoint server running at http://localhost:${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
