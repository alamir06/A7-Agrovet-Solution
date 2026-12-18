const { PostHog } = require("posthog-node");

// Load a local .env file when the runtime supports it (Node 20.12+). Hosting
// platforms such as Render inject env vars directly, so a missing file is fine.
try {
  if (typeof process.loadEnvFile === "function") process.loadEnvFile();
} catch (_) {
  // no .env file — rely on the real environment
}

const token = process.env.POSTHOG_PROJECT_TOKEN;
const host  = process.env.POSTHOG_HOST;

// One PostHog client per process. `posthog` is null when the token is not
// configured, so call sites must guard: `posthog?.capture({ ... })`.
let posthog = null;

if (token) {
  posthog = new PostHog(token, {
    host,
    enableExceptionAutocapture: true,
    // Native PostHog Logs: only lines emitted via posthog.logger are exported.
    logs: { serviceName: "a7-qr-portal" },
  });

  // Flush queued events (bounded wait) when the process is asked to stop.
  const shutdown = () => {
    posthog
      .shutdown(3000)
      .catch(() => {})
      .finally(() => process.exit(0));
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
} else if (process.env.NODE_ENV !== "production") {
  console.warn(
    "POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured"
  );
}

module.exports = posthog;
