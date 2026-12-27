require("dotenv").config();

// Read all settings in ONE place so the rest of the code never touches process.env directly.
module.exports = {
  port: process.env.PORT || 4000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET || "dev-only-secret", // always set a real one in production
  clientOrigin: process.env.CLIENT_ORIGIN || "*",
  simEnabled: process.env.SIM_ENABLED !== "false",
  simBallMs: Number(process.env.SIM_BALL_MS) || 3000, // one ball every 3 seconds
  simOvers: Number(process.env.SIM_OVERS) || 5, // overs per innings in the demo match
  vapid: {
    // keys for real push notifications. Generate: npx web-push generate-vapid-keys
    publicKey: process.env.VAPID_PUBLIC_KEY,
    privateKey: process.env.VAPID_PRIVATE_KEY,
    subject: process.env.VAPID_SUBJECT || "mailto:admin@example.com",
  },
  llm: {
    apiKey: process.env.LLM_API_KEY, // optional: without it we use template commentary + rule-based answers
    baseUrl: process.env.LLM_BASE_URL || "https://api.groq.com/openai/v1",
    model: process.env.LLM_MODEL || "llama-3.1-8b-instant",
  },
};
