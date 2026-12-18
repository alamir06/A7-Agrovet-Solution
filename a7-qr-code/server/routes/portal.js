const express     = require("express");
const path        = require("path");
const SOCIAL_LINKS = require("../config");
const posthog     = require("../posthog");
const { randomUUID } = require("crypto");

const router = express.Router();

// ─── Main Portal Page ─────────────────────────────────────────────────────────
// Serves the landing page and injects social links as JSON so the
// front-end deep-linking script always reads from the single source of truth.
router.get("/", (req, res) => {
  // The app has no accounts, so this is a personless event with a throwaway id.
  posthog?.capture({
    distinctId: randomUUID(),
    event: "portal_page_viewed",
    properties: { $process_person_profile: false },
  });
  res.sendFile(path.join(__dirname, "../../public/index.html"));
});

// ─── API: Social Links (JSON) ──────────────────────────────────────────────────
// Front-end calls GET /api/links to receive the live social links config.
// When you update server/config.js, the UI updates automatically on next load.
router.get("/api/links", (req, res) => {
  res.json(SOCIAL_LINKS);
});

// ─── Redirect Helper ──────────────────────────────────────────────────────────
// GET /go/:platform  →  redirects to webUrl of that platform.
// Useful for QR codes that encode https://yourdomain.com/go/facebook etc.
router.get("/go/:platform", (req, res) => {
  const platform = req.params.platform.toLowerCase();
  const link = SOCIAL_LINKS[platform];

  if (!link) {
    posthog?.logger.warn("redirect requested for unknown platform", { platform: platform.slice(0, 50) });
    return res.status(404).send("Platform not found.");
  }

  posthog?.capture({
    distinctId: randomUUID(),
    event: "social_channel_redirected",
    properties: { platform, $process_person_profile: false },
  });

  posthog?.logger.info("redirecting to social channel", { platform });
  res.redirect(302, link.webUrl);
});

module.exports = router;
