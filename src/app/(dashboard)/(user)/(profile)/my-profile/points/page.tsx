"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Coins,
  Calendar as CalendarIcon,
  Flame,
  TrendingUp,
  Clock,
  CheckCircle,
  ArrowRightLeft,
  Wallet,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { updateTotalPoints, updateProfile, setProfile } from "@/redux/slices/userProfileSlice";
import { userApiService } from "@/services/userApiServices";
import { format, isSameDay } from "date-fns";
import { useRouter } from "next/navigation";
import { MSG } from "@/constants/messages";
import { POINTS_CONFIG } from "@/constants/points";
import { getPointTypeIcon, getPointTypeColor } from "@/utils/points-helpers";
import {
  hasCheckedInToday,
  saveCheckinDate,
  todayString,
} from "@/utils/local-storage";

// ── types ─────────────────────────────────────────────────────────────────────

interface CheckInStatus {
  hasCheckedInToday: boolean;
  currentStreak: number;
  nextCheckInAvailable: Date | null;
}

interface CheckInCalendarData {
  date: string;
  points: number;
  streakCount: number;
}

interface PointsHistoryItem {
  _id: string;
  type: string;
  points: number;
  description: string;
  createdAt: string;
}

interface PointsSummary {
  pointsByType: {
    daily_checkin: number;
    referral_bonus: number;
    quest_reward: number;
    bonus: number;
    deduction: number;
    [key: string]: number;
  };
}

// ── component ─────────────────────────────────────────────────────────────────

export default function PointsPage() {
  const dispatch = useDispatch();
  const { profile } = useSelector((state: RootState) => state.userProfile);
  const router = useRouter();

  const [checkInStatus, setCheckInStatus] = useState<CheckInStatus | null>(null);
  const [checkInCalendar, setCheckInCalendar] = useState<CheckInCalendarData[]>([]);
  const [pointsHistory, setPointsHistory] = useState<PointsHistoryItem[]>([]);
  const [pointsSummary, setPointsSummary] = useState<PointsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);


  const fetchUserProfile = async () => {
    try {
      const result = await userApiService.getProfile();
      if (result.data) dispatch(setProfile(result.data));
    } catch {
      toast.error(MSG.CHECKIN.LOAD_PROFILE_ERROR);
    }
  };

  const fetchCheckInStatus = async () => {
    try {
      const result = await userApiService.getCheckInStatus();
      if (result.success) {
        setCheckInStatus(result.data!);
      } else {
        toast.error(MSG.CHECKIN.STATUS_FAILED);
      }
    } catch {
      toast.error(MSG.CHECKIN.LOAD_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const fetchCheckInCalendar = async (month: number, year: number) => {
    try {
      const result = await userApiService.getCheckInCalendar(month, year);
      if (result.success && result.data) {
        const data = result.data as unknown as { checkIns?: CheckInCalendarData[] };
        setCheckInCalendar(data.checkIns ?? []);
      }
    } catch {
      // calendar errors are non-fatal
    }
  };

  const fetchPointsHistory = async (page: number) => {
    try {
      const result = await userApiService.getPointsHistory(page, 10);
      if (result.success && result.data) {
        const data = result.data as unknown as {
          history?: PointsHistoryItem[];
          summary?: PointsSummary;
          total?: number;
        };
        if (page === 1) {
          setPointsHistory(data.history ?? []);
        } else {
          setPointsHistory((prev) => [...prev, ...(data.history ?? [])]);
        }
        setPointsSummary(data.summary ?? null);
        setHistoryTotal(data.total ?? 0);
      }
    } catch {
      toast.error(MSG.CHECKIN.HISTORY_ERROR);
    }
  };

  // ── initial load ──────────────────────────────────────────────────────────

  useEffect(() => {
    // Always load profile first so totalPoints is accurate before any click.
    fetchUserProfile();

    // Optimistic check: if localStorage already shows checked-in today,
    // skip the network round-trip and show the "claimed" state immediately.
    if (hasCheckedInToday()) {
      setCheckInStatus({
        hasCheckedInToday: true,
        currentStreak: profile?.dailyCheckin?.streak ?? 0,
        nextCheckInAvailable: null,
      });
      setLoading(false);
    } else {
      fetchCheckInStatus();
    }

    const month = new Date().getMonth() + 1;
    const year = new Date().getFullYear();
    fetchCheckInCalendar(month, year);
    fetchPointsHistory(1);
  }, []);

  // ── actions ───────────────────────────────────────────────────────────────

  const performDailyCheckIn = async () => {
    setCheckingIn(true);
    try {
      const result = await userApiService.performDailyCheckIn();
      if (result.success && result.data) {
        const today = todayString();

        // 1. Persist to localStorage so page refreshes keep the claimed state
        saveCheckinDate(today);

        // 2. Update local UI state immediately — no re-fetch needed
        setCheckInStatus({
          hasCheckedInToday: true,
          currentStreak: result.data.streakCount,
          nextCheckInAvailable: null,
        });

        // 3. Update Redux store (header points counter, etc.)
        const newTotal = (profile?.totalPoints ?? 0) + result.data.pointsAwarded;
        dispatch(updateTotalPoints(newTotal));
        dispatch(
          updateProfile({
            dailyCheckin: {
              ...profile?.dailyCheckin,
              lastCheckIn: new Date().toISOString(),
              streak: result.data.streakCount,
            },
          })
        );

        toast.success(MSG.CHECKIN.SUCCESS_TITLE, {
          description: result.data.message,
        });

        // 4. Refresh calendar + history in the background (fire-and-forget)
        fetchCheckInCalendar(new Date().getMonth() + 1, new Date().getFullYear());
        fetchPointsHistory(1);
      } else {
        toast.error(MSG.CHECKIN.FAILED_TITLE, { description: result.error });
      }
    } catch {
      toast.error(MSG.CHECKIN.ERROR);
    } finally {
      setCheckingIn(false);
    }
  };

  // ── helpers ───────────────────────────────────────────────────────────────

  const isCheckInDay = (date: Date) =>
    checkInCalendar.some((c) => isSameDay(new Date(c.date), date));

  // ── render ────────────────────────────────────────────────────────────────

  if (loading) return <PointsSkeleton />;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-white">Points & Rewards</h1>
        <div className="text-6xl font-bold text-white">{profile?.totalPoints ?? 0}</div>
        <p className="text-slate-400">Total Points Earned</p>

        <div className="flex justify-center gap-4 mt-6">
          <Button
            onClick={() => router.push("/my-profile/points-conversion")}
            className="bg-white text-black hover:bg-slate-200 px-6 py-3 rounded-lg shadow-lg"
          >
            <ArrowRightLeft className="h-5 w-5 mr-2" />
            Convert to CVC
          </Button>
          <Button
            onClick={() => router.push("/trade/swap")}
            variant="outline"
            className="border-white/10 text-white hover:bg-white/10 px-6 py-3"
          >
            <Wallet className="h-5 w-5 mr-2" />
            Buy Crypto
          </Button>
        </div>
      </div>

      {/* Daily Check-in Card */}
      <Card className="bg-slate-900/50 backdrop-blur-xl border-white/10">
        <CardHeader>
          <CardTitle className="text-white text-xl flex items-center gap-3">
            <Flame className="h-6 w-6 text-orange-400" />
            Daily Check-in
            <Badge className="bg-white/10 text-orange-400 border border-white/10">
              {checkInStatus?.currentStreak ?? 0} Day Streak
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            {checkInStatus?.hasCheckedInToday ? (
              <div className="space-y-4">
                <CheckCircle className="h-16 w-16 text-green-400 mx-auto" />
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {MSG.CHECKIN.ALREADY_CHECKED_IN}
                  </h3>
                  <p className="text-slate-400">
                    {MSG.CHECKIN.COME_BACK} {POINTS_CONFIG.DAILY_CHECKIN_REWARD} points
                  </p>
                  {checkInStatus.nextCheckInAvailable && (
                    <p className="text-sm text-slate-300 mt-2">
                      Next check-in:{" "}
                      {format(
                        new Date(checkInStatus.nextCheckInAvailable),
                        "MMM dd, yyyy"
                      )}
                    </p>
                  )}
                </div>
                <Button
                  disabled
                  className="bg-green-700/40 text-green-300 border border-green-700/50 px-8 py-3 rounded-lg cursor-not-allowed"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {MSG.CHECKIN.BUTTON_DONE}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <Clock className="h-16 w-16 text-white mx-auto" />
                <div>
                  <h3 className="text-xl font-bold text-white">Ready to Check In!</h3>
                  <p className="text-slate-400 mb-4">
                    {MSG.CHECKIN.READY} {POINTS_CONFIG.DAILY_CHECKIN_REWARD} points
                  </p>
                  <Button
                    onClick={performDailyCheckIn}
                    disabled={checkingIn}
                    className="bg-white text-black hover:bg-slate-200 px-8 py-3 rounded-lg shadow-lg"
                  >
                    {checkingIn ? MSG.CHECKIN.BUTTON_LOADING : MSG.CHECKIN.BUTTON_CTA}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="calendar" className="space-y-6">
        <TabsList className="grid grid-cols-2 w-full bg-slate-900 border border-white/10">
          <TabsTrigger
            value="calendar"
            className="text-slate-400 data-[state=active]:bg-white data-[state=active]:text-black"
          >
            Check-in Calendar
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="text-slate-400 data-[state=active]:bg-white data-[state=active]:text-black"
          >
            Points History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar">
          <Card className="bg-slate-900/50 backdrop-blur-xl border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Check-in Calendar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  className="rounded-md border-slate-700"
                  required={false}
                  modifiers={{ checkedIn: (date: Date) => isCheckInDay(date) }}
                  modifiersStyles={{
                    checkedIn: {
                      backgroundColor: "rgb(34 197 94)",
                      color: "white",
                      fontWeight: "bold",
                    },
                  }}
                />
              </div>
              <div className="mt-6 flex justify-center">
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full" />
                    <span className="text-slate-300">Checked In</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-slate-600 rounded-full" />
                    <span className="text-slate-300">Not Checked In</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="bg-slate-900/50 backdrop-blur-xl border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Points History</CardTitle>
            </CardHeader>
            <CardContent>
              {pointsHistory.length === 0 ? (
                <div className="text-center py-12">
                  <Coins className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-xl font-medium text-slate-300 mb-2">
                    No Points History
                  </h3>
                  <p className="text-slate-400">
                    Start checking in daily to earn points!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pointsSummary && (
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                      {[
                        { label: "Daily Check-in", key: "daily_checkin" },
                        { label: "Referrals", key: "referral_bonus" },
                        { label: "Quests", key: "quest_reward" },
                        { label: "Bonus", key: "bonus" },
                        { label: "Deductions", key: "deduction", negative: true },
                      ].map(({ label, key, negative }) => (
                        <div
                          key={key}
                          className="bg-slate-800/50 border border-white/10 rounded-lg p-3 text-center"
                        >
                          <div className="text-sm text-slate-300">{label}</div>
                          <div className="font-bold text-white">
                            {negative ? "-" : ""}
                            {pointsSummary.pointsByType[key] ?? 0}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-3">
                    {pointsHistory.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between p-4 bg-slate-800/30 rounded-lg border border-white/10 hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-slate-800 rounded-lg">
                            {getPointTypeIcon(item.type)}
                          </div>
                          <div>
                            <h4 className="text-white font-medium">{item.description}</h4>
                            <p className="text-slate-400 text-sm">
                              {format(new Date(item.createdAt), "MMM dd, yyyy 'at' HH:mm")}
                            </p>
                          </div>
                        </div>
                        <Badge className={`${getPointTypeColor(item.type)} font-mono`}>
                          {item.points > 0 ? "+" : ""}
                          {item.points}
                        </Badge>
                      </div>
                    ))}
                  </div>

                  {pointsHistory.length < historyTotal && (
                    <div className="text-center pt-4">
                      <Button
                        onClick={() => {
                          fetchPointsHistory(historyPage + 1);
                          setHistoryPage((prev) => prev + 1);
                        }}
                        variant="outline"
                        className="border-white/10 text-white hover:bg-white/10"
                      >
                        Load More
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── skeleton ──────────────────────────────────────────────────────────────────

function PointsSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <Skeleton className="h-12 w-64 mx-auto bg-slate-700" />
        <Skeleton className="h-16 w-32 mx-auto bg-slate-700" />
        <Skeleton className="h-6 w-40 mx-auto bg-slate-700" />
      </div>
      <Card className="bg-slate-800/50">
        <CardHeader>
          <Skeleton className="h-6 w-48 bg-slate-700" />
        </CardHeader>
        <CardContent className="space-y-6">
          <Skeleton className="h-32 w-full bg-slate-700" />
        </CardContent>
      </Card>
    </div>
  );
}
