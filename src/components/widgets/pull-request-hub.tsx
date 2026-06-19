import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  GitPullRequest,
  GitMerge,
  MessageSquare,
  ExternalLink,
  CircleCheck,
  CircleAlert,
  CircleX,
  Send,
  FileDiff,
  ChevronDown,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn, formatRelativeTime } from "@/lib/utils"
import type { PullRequest } from "@/lib/types"

const PRIORITY_META: Record<
  PullRequest["priority"],
  { label: string; dot: string; text: string }
> = {
  critical: { label: "Critical", dot: "bg-destructive", text: "text-destructive" },
  high: { label: "High", dot: "bg-warning", text: "text-warning" },
  medium: { label: "Medium", dot: "bg-info", text: "text-info" },
  low: { label: "Low", dot: "bg-muted-foreground", text: "text-muted-foreground" },
}

function mergeMeta(state?: PullRequest["mergeable_state"]) {
  switch (state) {
    case "clean":
      return { icon: CircleCheck, text: "Mergeable", tone: "text-success" }
    case "blocked":
      return { icon: CircleX, text: "Blocked", tone: "text-destructive" }
    case "behind":
      return { icon: CircleAlert, text: "Behind base", tone: "text-warning" }
    case "unstable":
      return { icon: CircleAlert, text: "Checks failing", tone: "text-warning" }
    case "dirty":
      return { icon: CircleX, text: "Conflicts", tone: "text-destructive" }
    default:
      return { icon: CircleAlert, text: "Checking", tone: "text-muted-foreground" }
  }
}

export function PullRequestHub({ pulls }: { pulls: PullRequest[] }) {
  const [expanded, setExpanded] = useState<number | null>(pulls[0]?.id ?? null)
  const [filter, setFilter] = useState<PullRequest["priority"] | "all">("all")

  const grouped = useMemo(() => {
    const counts: Record<string, number> = { all: pulls.length }
    for (const p of pulls) counts[p.priority] = (counts[p.priority] ?? 0) + 1
    return counts
  }, [pulls])

  const visible = useMemo(
    () => (filter === "all" ? pulls : pulls.filter((p) => p.priority === filter)),
    [pulls, filter],
  )

  if (pulls.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No open pull requests. You&rsquo;re all caught up.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {(["all", "critical", "high", "medium", "low"] as const).map((key) => {
          const count = grouped[key] ?? 0
          if (key !== "all" && count === 0) return null
          const meta = key === "all" ? null : PRIORITY_META[key]
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                filter === key
                  ? "border-primary/40 bg-primary/10 text-foreground"
                  : "border-glass-border text-muted-foreground hover:bg-accent/40",
              )}
            >
              {meta && <span className={cn("size-1.5 rounded-full", meta.dot)} />}
              {key === "all" ? "All" : meta!.label}
              <span className="tabular-nums opacity-70">{count}</span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-2">
        {visible.map((pr) => {
          const meta = PRIORITY_META[pr.priority]
          const merge = mergeMeta(pr.mergeable_state)
          const isOpen = expanded === pr.id
          return (
            <div
              key={pr.id}
              className={cn(
                "overflow-hidden rounded-xl border transition-colors",
                isOpen ? "border-primary/30 bg-primary/[0.03]" : "border-glass-border bg-background/20",
              )}
            >
              <button
                onClick={() => setExpanded(isOpen ? null : pr.id)}
                className="flex w-full items-start gap-3 p-3 text-left outline-none"
              >
                <span className={cn("mt-1 size-2 shrink-0 rounded-full", meta.dot)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <GitPullRequest className="size-3.5 shrink-0 text-success" />
                    <span className="truncate text-sm font-medium">{pr.title}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {pr.repo} #{pr.number}
                    </span>
                    <span className={cn("flex items-center gap-1", merge.tone)}>
                      <merge.icon className="size-3" /> {merge.text}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="size-3" /> {pr.comments}
                    </span>
                    {pr.draft && <Badge variant="secondary">Draft</Badge>}
                    {pr.labels.slice(0, 2).map((l) => (
                      <span
                        key={l.name}
                        className="rounded-full px-1.5 py-0.5 text-[10px]"
                        style={{
                          backgroundColor: `${l.color}22`,
                          color: l.color,
                        }}
                      >
                        {l.name}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <div className="flex -space-x-2">
                    {pr.reviewers.slice(0, 3).map((r, i) => (
                      <Avatar key={i} className="size-6 ring-2 ring-card">
                        <AvatarImage src={r.avatar_url} alt={r.login} />
                        <AvatarFallback>{r.login.slice(0, 1).toUpperCase()}</AvatarFallback>
                      </Avatar>
                    ))}
                  </div>
                  <ChevronDown
                    className={cn(
                      "size-4 text-muted-foreground transition-transform",
                      isOpen && "rotate-180",
                    )}
                  />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <PrDetail pr={pr} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PrDetail({ pr }: { pr: PullRequest }) {
  const [comment, setComment] = useState("")
  const [posted, setPosted] = useState<string[]>([])
  const merge = mergeMeta(pr.mergeable_state)

  const submit = () => {
    if (!comment.trim()) return
    setPosted((p) => [...p, comment.trim()])
    setComment("")
  }

  return (
    <div className="border-t border-glass-border px-3 pb-3 pt-3">
      <div className="mb-3 grid grid-cols-3 gap-2 text-center text-xs">
        <Stat label="Files" value={pr.changed_files ?? 0} icon={FileDiff} tone="text-info" />
        <Stat label="Additions" value={pr.additions ?? 0} prefix="+" tone="text-success" />
        <Stat label="Deletions" value={pr.deletions ?? 0} prefix="-" tone="text-destructive" />
      </div>

      <div
        className={cn(
          "mb-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
          pr.mergeable_state === "clean"
            ? "border-success/30 bg-success/5"
            : "border-warning/30 bg-warning/5",
        )}
      >
        <merge.icon className={cn("size-4", merge.tone)} />
        <span className="font-medium">{merge.text}</span>
        <span className="text-muted-foreground">
          · opened by @{pr.user.login} {formatRelativeTime(pr.created_at)}
        </span>
      </div>

      {posted.length > 0 && (
        <div className="mb-3 space-y-2">
          {posted.map((c, i) => (
            <div key={i} className="flex gap-2 rounded-lg bg-secondary/40 p-2 text-xs">
              <Avatar className="size-6">
                <AvatarFallback>Yo</AvatarFallback>
              </Avatar>
              <div>
                <span className="font-medium">you</span>
                <span className="ml-1 text-muted-foreground">just now</span>
                <p className="mt-0.5">{c}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Leave an inline review comment…"
          className="h-9"
        />
        <Button size="icon" onClick={submit} aria-label="Send comment">
          <Send className="size-4" />
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" className="gap-1.5" disabled={pr.mergeable_state !== "clean"}>
          <GitMerge className="size-3.5" /> Merge PR
        </Button>
        <Button size="sm" variant="outline" className="gap-1.5" asChild>
          <a href={pr.html_url} target="_blank" rel="noreferrer">
            <ExternalLink className="size-3.5" /> Review in GitHub
          </a>
        </Button>
        <Button size="sm" variant="ghost" className="gap-1.5" asChild>
          <a href={`${pr.html_url}/files`} target="_blank" rel="noreferrer">
            <FileDiff className="size-3.5" /> View diff
          </a>
        </Button>
      </div>
    </div>
  )
}

function Stat({
  label,
  value,
  prefix,
  icon: Icon,
  tone,
}: {
  label: string
  value: number
  prefix?: string
  icon?: typeof FileDiff
  tone: string
}) {
  return (
    <div className="rounded-lg border border-glass-border bg-background/30 py-2">
      <p className={cn("flex items-center justify-center gap-1 font-semibold tabular-nums", tone)}>
        {Icon && <Icon className="size-3.5" />}
        {prefix}
        {value.toLocaleString()}
      </p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  )
}
