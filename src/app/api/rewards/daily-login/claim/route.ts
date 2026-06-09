import { NextRequest, NextResponse } from "next/server"
import { dailyLoginClaimsStore, DAILY_REWARD_AMOUNT } from "@/lib/rewards-store"
import { MSG } from "@/constants/messages"

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization")
  if (!auth) return NextResponse.json({ success: false, error: MSG.API.UNAUTHORIZED }, { status: 401 })

  const userId = auth.replace("Bearer ", "") || MSG.ANONYMOUS
  const today = new Date().toISOString().split("T")[0]

  if (dailyLoginClaimsStore.get(userId) === today)
    return NextResponse.json({ success: false, error: MSG.API.ALREADY_CLAIMED_TODAY }, { status: 400 })

  dailyLoginClaimsStore.set(userId, today)
  return NextResponse.json({success: true, message: MSG.API.REWARD_CLAIMED, rewardAmount: DAILY_REWARD_AMOUNT,})
}
