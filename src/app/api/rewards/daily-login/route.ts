import { NextRequest, NextResponse } from "next/server"
import { dailyLoginClaimsStore, DAILY_REWARD_AMOUNT } from "@/lib/rewards-store"
import { MSG } from "@/constants/messages"

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization")
  if (!auth) return NextResponse.json({ success: false, error: MSG.API.UNAUTHORIZED }, { status: 401 })

  const userId = auth.replace("Bearer ", "") || "anonymous"
  const today = new Date().toISOString().split("T")[0]
  const lastClaimDate = dailyLoginClaimsStore.get(userId) ?? null
  const eligible = lastClaimDate !== today

  return NextResponse.json({ eligible, lastClaimDate, rewardAmount: DAILY_REWARD_AMOUNT })
}
