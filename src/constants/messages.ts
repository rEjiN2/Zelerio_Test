/**
 * Centralised user-facing string constants.
 * Import MSG wherever a toast title, button label, or description is needed.
 * Never inline raw strings in components — use these keys so copy changes
 * happen in one place.
 */
export const MSG = {
  API: {
    UNAUTHORIZED: "Unauthorized",
    ALREADY_CLAIMED_TODAY: "Already claimed today's reward",
    ALREADY_CHECKED_IN_TODAY: "Already checked in today",
    REWARD_CLAIMED : "Reward claimed successfully"
  },

  ANONYMOUS: "anonymous",

  AUTH: {
    DEMO_LOGIN_SUCCESS: "Demo login successful",
    DEMO_LOGIN_DESCRIPTION: "Signed in as demo user.",
    DEMO_LOGIN_FAILED: "Demo login failed",
    TRY_AGAIN: "Try again",
    WALLET_CONNECTED: "Wallet connected",
    WALLET_CONNECTED_DESCRIPTION: "You're signed in to Zelario.",
    CONNECTION_FAILED: "Connection failed",
  },

  CHECKIN: {
    SUCCESS_TITLE: "Daily Check-in Complete!",
    FAILED_TITLE: "Check-in Failed",
    ERROR: "Error performing check-in",
    STATUS_FAILED: "Failed to load check-in status",
    LOAD_ERROR: "Error loading check-in data",
    HISTORY_ERROR: "Error loading points history",
    BUTTON_CTA: "Check In Now",
    BUTTON_LOADING: "Checking In...",
    BUTTON_DONE: "Checked In Today",
    ALREADY_CHECKED_IN: "Already Checked In!",
    COME_BACK: "Come back tomorrow for your next",
    READY: "Claim your daily",
    LOAD_PROFILE_ERROR : "Could not load user profile",
  },

  REWARDS: {
    CLAIMED: "Reward claimed!",
    CLAIM_FAILED: "Failed to claim reward",
    LOAD_ERROR: "Could not load reward status",
    ALREADY_CLAIMED: "Already claimed today's reward",
  },
} as const
