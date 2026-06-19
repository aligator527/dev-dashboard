import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Play,
  RotateCw,
  ScrollText,
  CircleCheck,
  CircleX,
  CircleDashed,
  Loader2,
  GitBranch,
  ChevronRight,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn, formatRelativeTime } from "@/lib/utils"
import type { WorkflowJob, WorkflowRun } from "@/lib/types"

function jobVisual(job: WorkflowJob) {
  if (job.status === "in_progress")
    return { icon: Loader2, color: "text-warning", ring: "ring-warning/50", bg: "bg-warning/10", spin: true }
  if (job.status === "queued")
    return { icon: CircleDashed, color: "text-muted-foreground", ring: "ring-border", bg: "bg-muted/30", spin: false }
  if (job.conclusion === "failure")
    return { icon: CircleX, color: "text-destructive", ring: "ring-destructive/60", bg: "bg-destructive/10", spin: false }
  if (job.conclusion === "skipped")
    return { icon: CircleDashed, color: "text-muted-foreground", ring: "ring-border", bg: "bg-muted/30", spin: false }
  return { icon: CircleCheck, color: "text-success", ring: "ring-success/50", bg: "bg-success/10", spin: false }
}

function runStatusBadge(run: WorkflowRun) {
  if (run.status !== "completed")
    return { label: "Running", variant: "warning" as const }
  if (run.conclusion === "failure") return { label: "Failed", variant: "destructive" as const }
  if (run.conclusion === "success") return { label: "Passed", variant: "success" as const }
  return { label: run.conclusion ?? "Done", variant: "secondary" as const }
}

export function PipelineCanvas({ runs }: { runs: WorkflowRun[] }) {
  const [selectedId, setSelectedId] = useState<number | null>(runs[0]?.id ?? null)
  const [logsFor, setLogsFor] = useState<WorkflowJob | null>(null)
  const [retrying, setRetrying] = useState<number | null>(null)

  useEffect(() => {
    if (runs.length && !runs.some((r) => r.id === selectedId)) {
      setSelectedId(runs[0].id)
    }
  }, [runs, selectedId])

  const selected = useMemo(
    () => runs.find((r) => r.id === selectedId) ?? runs[0],
    [runs, selectedId],
  )

  const handleRetry = (run: WorkflowRun) => {
    setRetrying(run.id)
    window.setTimeout(() => setRetrying(null), 1600)
  }

  if (!selected) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No workflow runs found.</p>
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
      <div className="flex max-h-[320px] flex-col gap-1.5 overflow-y-auto pr-1">
        {runs.map((run) => {
          const badge = runStatusBadge(run)
          const isActive = run.id === selected.id
          return (
            <button
              key={run.id}
              onClick={() => setSelectedId(run.id)}
              className={cn(
                "flex flex-col gap-1 rounded-lg border px-3 py-2 text-left transition-colors outline-none",
                isActive
                  ? "border-primary/40 bg-primary/5"
                  : "border-transparent hover:border-glass-border hover:bg-accent/40",
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    badge.variant === "warning" && "animate-pulse bg-warning",
                    badge.variant === "destructive" && "bg-destructive",
                    badge.variant === "success" && "bg-success",
                    badge.variant === "secondary" && "bg-muted-foreground",
                  )}
                />
                <span className="truncate text-xs font-medium">{run.name}</span>
                <ChevronRight
                  className={cn(
                    "ml-auto size-3.5 shrink-0 text-muted-foreground transition-transform",
                    isActive && "translate-x-0.5 text-primary",
                  )}
                />
              </div>
              <span className="truncate pl-4 text-[11px] text-muted-foreground">
                {run.repo} · #{run.run_number}
              </span>
            </button>
          )
        })}
      </div>

      <div className="min-w-0 rounded-xl border border-glass-border bg-grid bg-background/20 p-4">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge variant={runStatusBadge(selected).variant} className="gap-1">
            {selected.status !== "completed" && <Loader2 className="size-3 animate-spin" />}
            {runStatusBadge(selected).label}
          </Badge>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <GitBranch className="size-3.5" /> {selected.head_branch}
          </span>
          <span className="text-xs text-muted-foreground">
            updated {formatRelativeTime(selected.updated_at)}
          </span>
          <div className="ml-auto flex gap-1.5">
            <Button
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={() => handleRetry(selected)}
              disabled={retrying === selected.id}
            >
              {retrying === selected.id ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RotateCw className="size-3.5" />
              )}
              Re-run
            </Button>
            <Button size="sm" variant="ghost" className="gap-1" asChild>
              <a href={selected.html_url} target="_blank" rel="noreferrer">
                <Play className="size-3.5" /> Open
              </a>
            </Button>
          </div>
        </div>

        <p className="mb-4 truncate text-sm font-medium">{selected.display_title}</p>

        <div className="overflow-x-auto pb-2">
          <div className="flex items-stretch gap-0">
            {selected.jobs.map((job, i) => {
              const v = jobVisual(job)
              const isLast = i === selected.jobs.length - 1
              return (
                <div key={job.id} className="flex items-center">
                  <motion.button
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => setLogsFor(job)}
                    className={cn(
                      "group/node relative flex w-[120px] flex-col items-center gap-2 rounded-xl border bg-card/70 p-3 text-center ring-1 transition-all hover:-translate-y-0.5 hover:shadow-glow",
                      v.ring,
                      job.conclusion === "failure" && "shadow-[0_0_24px_-6px_var(--destructive)]",
                    )}
                  >
                    <span className={cn("grid size-9 place-items-center rounded-lg", v.bg)}>
                      <v.icon className={cn("size-5", v.color, v.spin && "animate-spin")} />
                    </span>
                    <span className="w-full truncate text-xs font-medium">{job.name}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {job.status === "in_progress"
                        ? "running"
                        : job.status === "queued"
                          ? "queued"
                          : (job.conclusion ?? "done")}
                    </span>
                    {job.conclusion === "failure" && (
                      <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
                        !
                      </span>
                    )}
                  </motion.button>

                  {!isLast && (
                    <svg width="34" height="60" viewBox="0 0 34 60" className="shrink-0">
                      <line
                        x1="0"
                        y1="30"
                        x2="34"
                        y2="30"
                        className={cn(
                          "stroke-2",
                          job.status === "in_progress"
                            ? "stroke-warning"
                            : job.conclusion === "failure"
                              ? "stroke-destructive/40"
                              : job.conclusion === "success"
                                ? "stroke-success/60"
                                : "stroke-border",
                        )}
                        strokeDasharray={job.status === "in_progress" ? "5 4" : undefined}
                        style={
                          job.status === "in_progress"
                            ? { animation: "flow 1.6s linear infinite" }
                            : undefined
                        }
                      />
                    </svg>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {logsFor && <LogPanel job={logsFor} run={selected} onClose={() => setLogsFor(null)} />}
      </AnimatePresence>
    </div>
  )
}

function LogPanel({
  job,
  run,
  onClose,
}: {
  job: WorkflowJob
  run: WorkflowRun
  onClose: () => void
}) {
  const lines = useMemo(() => synthLogs(job), [job])
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/50 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-t-2xl border border-glass-border glass shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center gap-2 border-b border-glass-border px-4 py-3">
          <ScrollText className="size-4 text-primary" />
          <span className="text-sm font-medium">
            {run.name} / {job.name}
          </span>
          <Badge variant="secondary" className="ml-2">
            {job.conclusion ?? job.status}
          </Badge>
          <Button variant="ghost" size="icon-sm" className="ml-auto" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>
        <pre className="max-h-[60vh] overflow-auto bg-background/40 p-4 font-mono text-xs leading-relaxed">
          {lines.map((l, i) => (
            <div key={i} className={cn("flex gap-3", l.tone)}>
              <span className="select-none text-muted-foreground/50">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{l.text}</span>
            </div>
          ))}
        </pre>
      </motion.div>
    </motion.div>
  )
}

function synthLogs(job: WorkflowJob): { text: string; tone: string }[] {
  const base = [
    { text: `> Setting up job: ${job.name}`, tone: "text-muted-foreground" },
    { text: "> Checking out repository @ HEAD", tone: "" },
    { text: "> Restoring cache… hit (key: deps-v3)", tone: "text-info" },
    { text: `> Running ${job.name} step`, tone: "" },
  ]
  if (job.conclusion === "failure") {
    base.push(
      { text: "✗ Error: assertion failed in module/auth.test.ts", tone: "text-destructive" },
      { text: "  Expected 200 but received 401", tone: "text-destructive" },
      { text: "> Process exited with code 1", tone: "text-destructive" },
    )
  } else if (job.status === "in_progress") {
    base.push({ text: "… executing (37%)", tone: "text-warning" })
  } else if (job.conclusion === "skipped") {
    base.push({ text: "> Skipped — dependency not met", tone: "text-muted-foreground" })
  } else {
    base.push({ text: "✓ Completed successfully in 42s", tone: "text-success" })
  }
  return base
}
