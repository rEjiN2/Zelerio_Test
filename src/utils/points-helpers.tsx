import {
  CalendarIcon,
  Gift,
  Target,
  Trophy,
  ArrowRightLeft,
  Coins,
} from "lucide-react"

/**
 * Returns the icon element for a given point transaction type.
 * Add new cases here when new point types are introduced on the backend.
 */
export function getPointTypeIcon(type: string): React.ReactElement {
  const cls = "h-4 w-4 text-white"
  switch (type) {
    case "daily_checkin":
      return <CalendarIcon className={cls} />
    case "referral_bonus":
      return <Gift className={cls} />
    case "quest_reward":
      return <Target className={cls} />
    case "bonus":
      return <Trophy className={cls} />
    case "conversion_deduction":
    case "conversion_refund":
      return <ArrowRightLeft className={cls} />
    default:
      return <Coins className="h-4 w-4 text-slate-400" />
  }
}

/**
 * Returns the Badge className string for a given point transaction type.
 */
export function getPointTypeColor(type: string): string {
  switch (type) {
    case "daily_checkin":
    case "referral_bonus":
    case "quest_reward":
    case "bonus":
    case "deduction":
    case "conversion_deduction":
    case "conversion_refund":
      return "bg-slate-800 text-white border border-white/10"
    default:
      return "bg-slate-800 text-slate-300 border border-white/10"
  }
}
