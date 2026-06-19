import { useMemo, useState } from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts"
import { TrendingUp, GitCommitHorizontal, Code2, Scale } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn, formatCompact } from "@/lib/utils"
import type { DashboardData } from "@/lib/types"

const RANGES = [
  { value: "30", label: "30 days" },
  { value: "60", label: "60 days" },
  { value: "90", label: "90 days" },
]

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-glass-border glass px-3 py-2 text-xs shadow-xl">
      {label && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-semibold tabular-nums">{p.value.toLocaleString()}</span>
        </p>
      ))}
    </div>
  )
}

export default function AnalyticsPanel({ data }: { data: DashboardData }) {
  const [range, setRange] = useState("90")
  const [repo, setRepo] = useState("all")

  const series = useMemo(() => {
    const days = Number(range)
    return data.commitSeries.slice(-days).map((p) => ({
      ...p,
      label: new Date(p.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
    }))
  }, [data.commitSeries, range])

  const totals = useMemo(() => {
    const commits = series.reduce((s, p) => s + p.commits, 0)
    const additions = series.reduce((s, p) => s + p.additions, 0)
    const deletions = series.reduce((s, p) => s + p.deletions, 0)
    const avg = series.length ? commits / series.length : 0
    return { commits, additions, deletions, avg, churn: additions + deletions }
  }, [series])

  const languages = useMemo(() => {
    if (repo === "all") return data.languages
    const selected = data.repos.find((r) => r.full_name === repo)
    if (!selected?.language) return data.languages
    const match = data.languages.find((l) => l.name === selected.language)
    return match ? [match] : data.languages
  }, [data.languages, data.repos, repo])

  const langTotal = languages.reduce((s, l) => s + l.value, 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={repo} onValueChange={setRepo}>
          <SelectTrigger size="sm" className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All repositories</SelectItem>
            {data.repos.map((r) => (
              <SelectItem key={r.id} value={r.full_name}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto inline-flex rounded-lg bg-secondary/60 p-1">
          {RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => setRange(r.value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                range === r.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Kpi icon={GitCommitHorizontal} label="Commits" value={totals.commits} tone="text-primary" />
        <Kpi icon={TrendingUp} label="Avg / day" value={Math.round(totals.avg)} tone="text-info" />
        <Kpi icon={Scale} label="Churn" value={totals.churn} compact tone="text-warning" />
        <Kpi
          icon={Code2}
          label="Languages"
          value={data.languages.length}
          tone="text-success"
        />
      </div>

      <Tabs defaultValue="velocity">
        <TabsList>
          <TabsTrigger value="velocity">Velocity</TabsTrigger>
          <TabsTrigger value="churn">Code churn</TabsTrigger>
          <TabsTrigger value="languages">Languages</TabsTrigger>
        </TabsList>

        <TabsContent value="velocity">
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="velocityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <RTooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="commits"
                  name="Commits"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#velocityFill)"
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </TabsContent>

        <TabsContent value="churn">
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 10, right: 8, left: -16, bottom: 0 }} stackOffset="sign">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  tickFormatter={(v) => formatCompact(Math.abs(Number(v)))}
                />
                <RTooltip content={<ChartTooltip />} cursor={{ fill: "var(--accent)", opacity: 0.3 }} />
                <Bar dataKey="additions" name="Additions" stackId="churn" fill="var(--chart-3)" radius={[3, 3, 0, 0]} />
                <Bar
                  dataKey="deletions"
                  name="Deletions"
                  stackId="churn"
                  fill="var(--chart-5)"
                  radius={[0, 0, 3, 3]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TabsContent>

        <TabsContent value="languages">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-[220px] w-full max-w-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={languages}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={2}
                    stroke="var(--card)"
                    strokeWidth={2}
                  >
                    {languages.map((l) => (
                      <Cell key={l.name} fill={l.color} />
                    ))}
                  </Pie>
                  <RTooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2">
              {languages.map((l) => {
                const pct = langTotal ? Math.round((l.value / langTotal) * 100) : 0
                return (
                  <div key={l.name} className="flex items-center gap-2 text-sm">
                    <span className="size-3 rounded-sm" style={{ backgroundColor: l.color }} />
                    <span className="font-medium">{l.name}</span>
                    <span className="ml-auto text-muted-foreground tabular-nums">{pct}%</span>
                  </div>
                )
              })}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function Kpi({
  icon: Icon,
  label,
  value,
  tone,
  compact,
}: {
  icon: typeof TrendingUp
  label: string
  value: number
  tone: string
  compact?: boolean
}) {
  return (
    <div className="rounded-xl border border-glass-border bg-background/30 p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className={cn("size-3.5", tone)} />
        {label}
      </div>
      <p className="mt-1 text-xl font-semibold tabular-nums">
        {compact ? formatCompact(value) : value.toLocaleString()}
      </p>
    </div>
  )
}
