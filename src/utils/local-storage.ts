/**
 * Typed localStorage helpers.
 * All keys live here so a rename never becomes a search-and-replace across
 * the whole codebase.  Guards against SSR (window === undefined) are built in.
 */

const STORAGE_KEYS = {
  DAILY_CHECKIN_DATE: "zelario:daily-checkin:last-date",
} as const

// ── date helpers ─────────────────────────────────────────────────────────────

/** Returns today as "YYYY-MM-DD" in local time. */
export function todayString(): string {
  return new Date().toISOString().split("T")[0]
}

// ── daily check-in ────────────────────────────────────────────────────────────

/** Returns the stored last check-in date, or null if not set / SSR. */
export function getStoredCheckinDate(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(STORAGE_KEYS.DAILY_CHECKIN_DATE)
}

/** Persists today's date as the last check-in date. */
export function saveCheckinDate(date: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEYS.DAILY_CHECKIN_DATE, date)
}

/** True when the stored date matches today — no API call needed. */
export function hasCheckedInToday(): boolean {
  return getStoredCheckinDate() === todayString()
}
