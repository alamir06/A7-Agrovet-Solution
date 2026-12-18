const express = require("express");
const path    = require("path");
const helmet  = require("helmet");
const morgan  = require("morgan");

const posthog = require("./posthog"); // initialize PostHog once at startup
const portalRouter = require("./routes/portal");

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Security & Logging Middleware ────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false })); // CSP disabled so CDN fonts load cleanly
app.use(morgan("dev"));

// ─── Static Assets ────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "..", "public")));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/", portalRouter);

// ─── 404 Fallback ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).send("<h2>404 — Page not found.</h2>");
});

// ─── Error Handler (reports unhandled route errors to PostHog) ───────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  try {
    posthog?.captureException(err, {
      properties: {
        $request_path: req.path,
        $request_method: req.method,
      },
    });
  } catch (_) {
    // never let analytics break error handling
  }
  try {
    posthog?.logger.error("unhandled route error", {
      request_path: req.path,
      request_method: req.method,
      error_name: err && err.name,
    });
  } catch (_) {
    // never let logging break error handling
  }
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(err.status || err.statusCode || 500).send("<h2>500 — Something went wrong.</h2>");
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  posthog?.logger.info("qr portal server started", { port: Number(PORT) || String(PORT) });
  console.log("─────────────────────────────────────────────────────");
  console.log("  A7 Agrovet Solution — QR Portal Server Running");
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log("─────────────────────────────────────────────────────");
});

module.exports = app;
