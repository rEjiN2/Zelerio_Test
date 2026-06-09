"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useDispatch, useSelector } from "react-redux"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { Gift, Award, Star, Zap, ChevronRight, Loader2, CheckCircle, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import type { RootState } from "@/redux/store"
import { updateTotalPoints } from "@/redux/slices/userProfileSlice"
import { userApiService } from "@/services/userApiServices"

gsap.registerPlugin(ScrollTrigger)

interface DailyLoginStatus {
  eligible: boolean
  lastClaimDate: string | null
  rewardAmount: number
}

const rewards = [
  {
    id: "daily-login",
    title: "Daily Login Bonus",
    description: "Earn 50 points daily just for checking in.",
    icon: <Gift className="w-8 h-8 text-purple-400" />,
    color: "from-purple-500/20 to-indigo-500/20",
    border: "group-hover:border-purple-500/50",
    clickable: true,
  },
  {
    id: "trading-milestones",
    title: "Trading Milestones",
    description: "Unlock exclusive badges by reaching trade volume goals.",
    icon: <Award className="w-8 h-8 text-blue-400" />,
    color: "from-blue-500/20 to-cyan-500/20",
    border: "group-hover:border-blue-500/50",
    clickable: false,
  },
  {
    id: "community-quests",
    title: "Community Quests",
    description: "Participate in governance and events to win tokens.",
    icon: <Star className="w-8 h-8 text-yellow-400" />,
    color: "from-yellow-500/20 to-orange-500/20",
    border: "group-hover:border-yellow-500/50",
    clickable: false,
  },
  {
    id: "membership",
    title: "Membership Program",
    description: "Invite friends and earn 5% of their trading fees forever.",
    icon: <Zap className="w-8 h-8 text-pink-400" />,
    color: "from-pink-500/20 to-rose-500/20",
    border: "group-hover:border-pink-500/50",
    clickable: false,
  },
]

export default function RewardsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const cardsRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const dispatch = useDispatch()

  const { isAuthenticated } = useSelector((state: RootState) => state.userAuth)
  const { profile } = useSelector((state: RootState) => state.userProfile)

  const [showModal, setShowModal] = useState(false)
  const [rewardStatus, setRewardStatus] = useState<DailyLoginStatus | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(false)
  const [claiming, setClaiming] = useState(false)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".reward-card",
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.2,
          scrollTrigger: {
            trigger: cardsRef.current,
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        }
      )

      gsap.fromTo(
        ".reward-header",
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
          },
        }
      )
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  const handleDailyLoginClick = async () => {
    if (!isAuthenticated) {
      router.push("/user/login?redirect=/")
      return
    }

    setLoadingStatus(true)
    setShowModal(true)
    setRewardStatus(null)

    try {
      const result = await userApiService.getDailyLoginStatus()
      if (result.success && result.data) {
        setRewardStatus(result.data)
      } else {
        toast.error("Could not load reward status")
        setShowModal(false)
      }
    } catch {
      toast.error("Could not load reward status")
      setShowModal(false)
    } finally {
      setLoadingStatus(false)
    }
  }

  const handleClaim = async () => {
    setClaiming(true)
    try {
      const result = await userApiService.claimDailyLoginReward()
      if (result.success && result.data) {
        toast.success("Reward claimed!", {
          description: result.data.message,
        })
        const currentPoints = profile?.totalPoints ?? 0
        dispatch(updateTotalPoints(currentPoints + result.data.rewardAmount))
        const today = new Date().toISOString().split("T")[0]
        setRewardStatus((prev) =>
          prev ? { ...prev, eligible: false, lastClaimDate: today } : prev
        )
      } else {
        toast.error(result.error || "Failed to claim reward")
      }
    } catch {
      toast.error("Failed to claim reward")
    } finally {
      setClaiming(false)
    }
  }

  return (
    <>
      <section ref={sectionRef} className="py-24 px-4 sm:px-6 lg:px-8 bg-black relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-purple-900/10 to-transparent pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-1/3 h-full bg-gradient-to-r from-blue-900/10 to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-16 reward-header">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6 text-white">
              Unlock{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
                Premium Rewards
              </span>
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Level up your Web3 journey. Complete quests, trade assets, and earn
              exclusive perks in the Zelario ecosystem.
            </p>
          </div>

          <div ref={cardsRef} className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {rewards.map((reward) => (
              <Card
                key={reward.id}
                onClick={reward.clickable ? handleDailyLoginClick : undefined}
                className={`reward-card group bg-gray-900/50 backdrop-blur-sm border-gray-800 transition-all duration-300 hover:transform hover:-translate-y-2 hover:shadow-2xl ${reward.border} ${reward.clickable ? "cursor-pointer" : ""}`}
              >
                <CardContent className="p-6 h-full flex flex-col items-center text-center relative overflow-hidden">
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${reward.color} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
                  />

                  <div className="relative z-10 bg-gray-900 p-4 rounded-full mb-6 group-hover:bg-gray-800 transition-colors">
                    {reward.icon}
                  </div>

                  <h3 className="relative z-10 text-xl font-bold text-white mb-3 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-gray-300">
                    {reward.title}
                  </h3>

                  <p className="relative z-10 text-gray-400 text-sm leading-relaxed">
                    {reward.description}
                  </p>

                  {reward.clickable && (
                    <span className="relative z-10 mt-4 text-xs text-purple-400 font-medium group-hover:text-purple-300">
                      Click to claim →
                    </span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center reward-header opacity-0">
            <Button
              size="lg"
              onClick={handleDailyLoginClick}
              className="group bg-white text-black hover:bg-gray-200 font-semibold px-8 py-6 rounded-full text-lg"
            >
              Start Earning
              <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </div>
      </section>

      {/* Daily Login Bonus Dialog */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-gray-900 border-gray-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Gift className="w-5 h-5 text-purple-400" />
              Daily Login Bonus
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Claim your daily reward points
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {loadingStatus ? (
              <div className="flex flex-col items-center gap-3 py-8">
                <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
                <p className="text-gray-400 text-sm">Checking reward status…</p>
              </div>
            ) : rewardStatus ? (
              <div className="space-y-6">
                {/* Reward amount */}
                <div className="flex flex-col items-center gap-1 py-4 bg-gray-800/50 rounded-xl border border-gray-700">
                  <span className="text-4xl font-bold text-white">
                    +{rewardStatus.rewardAmount}
                  </span>
                  <span className="text-sm text-gray-400">points reward</span>
                </div>

                {/* Status */}
                {rewardStatus.eligible ? (
                  <div className="flex items-center gap-3 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                    <Clock className="w-5 h-5 text-purple-400 shrink-0" />
                    <p className="text-sm text-purple-300">
                      You are eligible to claim today&apos;s reward!
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-green-400 shrink-0" />
                    <div>
                      <p className="text-sm text-green-300 font-medium">
                        Already claimed today!
                      </p>
                      {rewardStatus.lastClaimDate && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          Last claim: {rewardStatus.lastClaimDate}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Claim button */}
                <Button
                  onClick={handleClaim}
                  disabled={!rewardStatus.eligible || claiming}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50"
                >
                  {claiming ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Claiming…
                    </>
                  ) : rewardStatus.eligible ? (
                    "Claim Reward"
                  ) : (
                    "Come Back Tomorrow"
                  )}
                </Button>
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
