// In-memory store shared between /api/rewards/daily-login route handlers.
// Resets on server restart — acceptable for demo/evaluation purposes.
export const dailyLoginClaimsStore = new Map<string, string>() // userId → YYYY-MM-DD
export const DAILY_REWARD_AMOUNT = 50
