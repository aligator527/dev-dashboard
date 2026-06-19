import { motion } from "framer-motion"
import {
  Star,
  GitFork,
  CircleDot,
  ExternalLink,
  Eye,
  ArrowUpRight,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn, formatCompact, formatRelativeTime } from "@/lib/utils"
import { LANGUAGE_COLORS } from "@/lib/mock"
import type { DashboardData, Repo } from "@/lib/types"

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
}
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
}

function langColor(language: string | null): string {
  if (!language) return "var(--muted-foreground)"
  return LANGUAGE_COLORS[language] ?? "var(--chart-2)"
}

function RepoCard({ repo }: { repo: Repo }) {
  return (
    <motion.a
      variants={item}
      href={repo.html_url}
      target="_blank"
      rel="noreferrer"
      className="group block"
    >
      <Card className="h-full gap-0 transition-all duration-200 hover:-translate-y-1 hover:shadow-glow">
        <CardContent className="flex h-full flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: langColor(repo.language) }}
              />
              <h3 className="truncate font-semibold">{repo.name}</h3>
            </div>
            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </div>

          <p className="line-clamp-2 flex-1 text-sm text-muted-foreground">
            {repo.description ?? "No description provided."}
          </p>

          {repo.topics && repo.topics.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {repo.topics.slice(0, 3).map((t) => (
                <Badge key={t} variant="secondary" className="text-[10px]">
                  {t}
                </Badge>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {repo.language && (
              <span className="flex items-center gap-1" style={{ color: langColor(repo.language) }}>
                {repo.language}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Star className="size-3.5" /> {formatCompact(repo.stargazers_count)}
            </span>
            <span className="flex items-center gap-1">
              <GitFork className="size-3.5" /> {formatCompact(repo.forks_count)}
            </span>
            <span className="ml-auto">{formatRelativeTime(repo.pushed_at)}</span>
          </div>
        </CardContent>
      </Card>
    </motion.a>
  )
}

export function RepositoriesView({ data }: { data: DashboardData }) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {data.repos.map((repo) => (
        <RepoCard key={repo.id} repo={repo} />
      ))}
    </motion.div>
  )
}

export function IssuesView({ data }: { data: DashboardData }) {
  const withIssues = [...data.repos]
    .filter((r) => r.open_issues_count > 0)
    .sort((a, b) => b.open_issues_count - a.open_issues_count)

  if (withIssues.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
          <CircleDot className="size-8 text-success" />
          <p className="font-medium">No open issues</p>
          <p className="text-sm text-muted-foreground">Every tracked repository is clear.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="flex flex-col gap-2">
      {withIssues.map((repo) => (
        <motion.div key={repo.id} variants={item}>
          <Card className="gap-0">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="grid size-9 place-items-center rounded-lg bg-warning/12 text-warning">
                <CircleDot className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{repo.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {repo.open_issues_count} open issue{repo.open_issues_count === 1 ? "" : "s"} ·{" "}
                  {formatCompact(repo.watchers_count)} watching
                </p>
              </div>
              <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                <Eye className="size-3.5" /> {formatRelativeTime(repo.updated_at)}
              </span>
              <Button variant="outline" size="sm" className="gap-1.5" asChild>
                <a href={`${repo.html_url}/issues`} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-3.5" /> View
                </a>
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  )
}

export function PageHeader({
  title,
  subtitle,
  className,
  children,
}: {
  title: string
  subtitle?: string
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gradient">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}
