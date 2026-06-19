import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { GitCommitHorizontal, GitPullRequest, CircleCheckBig, Flame } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { ContributionDay, ContributionStats } from "@/lib/types"

const LEVEL_BG = [
  "bg-muted/40",
  "bg-success/30",
  "bg-success/55",
  "bg-success/80",
  "bg-success",
]

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const WEEKDAYS = ["", "Mon", "", "Wed", "", "Fri", ""]

function groupIntoWeeks(days: ContributionDay[]): (ContributionDay | null)[][] {
  if (days.length === 0) return []
  const weeks: (ContributionDay | null)[][] = []
  const first = new Date(days[0].date)
  const leadingBlanks = first.getDay()
  let current: (ContributionDay | null)[] = Array(leadingBlanks).fill(null)
  for (const day of days) {
    current.push(day)
    if (current.length === 7) {
      weeks.push(current)
      current = []
    }
  }
  if (current.length > 0) {
    while (current.length < 7) current.push(null)
    weeks.push(current)
  }
  return weeks
}

export function ActivityHeatmap({
  contributions,
  stats,
}: {
  contributions: ContributionDay[]
  stats: ContributionStats
}) {
  const [hovered, setHovered] = useState<ContributionDay | null>(null)

  const weeks = useMemo(() => groupIntoWeeks(contributions), [contributions])

  const monthLabels = useMemo(() => {
    const labels: { index: number; label: string }[] = []
    let lastMonth = -1
    weeks.forEach((week, i) => {
      const firstReal = week.find((d): d is ContributionDay => d !== null)
      if (!firstReal) return
      const month = new Date(firstReal.date).getMonth()
      if (month !== lastMonth) {
        labels.push({ index: i, label: MONTHS[month] })
        lastMonth = month
      }
    })
    return labels
  }, [weeks])

  return (
    <TooltipProvider>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            icon={GitCommitHorizontal}
            label="Contributions"
            value={stats.totalContributions}
            tone="text-primary"
          />
          <Stat icon={GitPullRequest} label="PRs opened" value={stats.totalPRs} tone="text-info" />
          <Stat icon={CircleCheckBig} label="Reviews" value={stats.totalReviews} tone="text-success" />
          <Stat
            icon={Flame}
            label="Longest streak"
            value={stats.longestStreak}
            suffix="d"
            tone="text-warning"
          />
        </div>

        <div className="overflow-x-auto pb-1" style={{ perspective: "1200px" }}>
          <div className="inline-flex min-w-full flex-col gap-2">
            <div className="flex pl-8 text-[10px] text-muted-foreground">
              <div className="relative h-3 flex-1">
                {monthLabels.map((m) => (
                  <span
                    key={`${m.index}-${m.label}`}
                    className="absolute"
                    style={{ left: `${m.index * 15}px` }}
                  >
                    {m.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex w-6 flex-col justify-between py-[1px] text-[10px] text-muted-foreground">
                {WEEKDAYS.map((d, i) => (
                  <span key={i} className="h-[11px] leading-[11px]">
                    {d}
                  </span>
                ))}
              </div>

              <motion.div
                className="flex gap-[3px]"
                whileHover={{ rotateX: 8, rotateY: -6 }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
                style={{ transformStyle: "preserve-3d" }}
              >
                {weeks.map((week, wi) => (
                  <div key={wi} className="flex flex-col gap-[3px]">
                    {week.map((day, di) =>
                      day ? (
                        <Tooltip key={day.date} delayDuration={60}>
                          <TooltipTrigger asChild>
                            <motion.button
                              onHoverStart={() => setHovered(day)}
                              onHoverEnd={() => setHovered(null)}
                              whileHover={{ scale: 1.55, z: 24 }}
                              transition={{ type: "spring", stiffness: 400, damping: 22 }}
                              className={cn(
                                "size-[11px] rounded-[3px] outline-none ring-offset-background",
                                LEVEL_BG[day.level],
                                "focus-visible:ring-2 focus-visible:ring-ring",
                                hovered && hovered.date === day.date && "ring-1 ring-primary",
                              )}
                              style={{ transformStyle: "preserve-3d" }}
                            />
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            <HeatmapTooltip day={day} />
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <div key={`blank-${wi}-${di}`} className="size-[11px] rounded-[3px]" />
                      ),
                    )}
                  </div>
                ))}
              </motion.div>
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-1 text-[10px] text-muted-foreground">
              <span>Less</span>
              {LEVEL_BG.map((bg, i) => (
                <span key={i} className={cn("size-[11px] rounded-[3px]", bg)} />
              ))}
              <span>More</span>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}

function HeatmapTooltip({ day }: { day: ContributionDay }) {
  const date = new Date(day.date).toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  })
  return (
    <div className="space-y-1">
      <p className="font-semibold">
        {day.count} contribution{day.count === 1 ? "" : "s"}
      </p>
      <p className="text-muted-foreground">{date}</p>
      <div className="mt-1 flex gap-3 border-t border-glass-border pt-1 text-[11px]">
        <span className="flex items-center gap-1 text-info">
          <GitPullRequest className="size-3" /> {day.prs} PRs
        </span>
        <span className="flex items-center gap-1 text-success">
          <CircleCheckBig className="size-3" /> {day.reviews} reviews
        </span>
        <span className="flex items-center gap-1 text-warning">
          <CircleCheckBig className="size-3" /> {day.issues} issues
        </span>
      </div>
    </div>
  )
}

function Stat({
  icon: Icon,
  label,
  value,
  suffix,
  tone,
}: {
  icon: typeof Flame
  label: string
  value: number
  suffix?: string
  tone: string
}) {
  return (
    <div className="rounded-xl border border-glass-border bg-background/30 p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className={cn("size-3.5", tone)} />
        {label}
      </div>
      <p className="mt-1 text-xl font-semibold tabular-nums">
        {value.toLocaleString()}
        {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
      </p>
    </div>
  )
}
