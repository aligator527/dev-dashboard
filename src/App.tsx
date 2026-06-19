import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  MapPin,
  Building2,
  Users,
  GitBranch,
  AlertTriangle,
  X,
  GitPullRequest,
} from "lucide-react"
import { Sidebar } from "@/components/layout/sidebar"
import { TopNav } from "@/components/layout/top-nav"
import { NAV_ITEMS, type ViewId } from "@/components/layout/nav-config"
import { SettingsDialog } from "@/components/settings-dialog"
import { WidgetGrid } from "@/components/widgets/widget-grid"
import { PullRequestHub } from "@/components/widgets/pull-request-hub"
import { AnalyticsPanelLazy } from "@/components/widgets/analytics-panel.lazy"
import { ActivityHeatmap } from "@/components/widgets/activity-heatmap"
import { WidgetFrame } from "@/components/widgets/widget-frame"
import { RepositoriesView, IssuesView, PageHeader } from "@/components/views"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDashboard } from "@/hooks/use-dashboard"
import { cn, formatCompact } from "@/lib/utils"
import type { DashboardData } from "@/lib/types"

export default function App() {
  const { data, loading, error, lastUpdated, refetch } = useDashboard()
  const [view, setView] = useState<ViewId>("workspace")
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [dismissedError, setDismissedError] = useState<string | null>(null)

  const counts = useMemo<Partial<Record<ViewId, number>>>(
    () => ({
      repositories: data?.repos.length ?? 0,
      pulls: data?.pulls.length ?? 0,
      issues: data?.repos.reduce((s, r) => s + r.open_issues_count, 0) ?? 0,
    }),
    [data],
  )

  const activeNav = NAV_ITEMS.find((n) => n.id === view)!

  return (
    <div className="flex min-h-screen">
      <Sidebar
        active={view}
        onSelect={setView}
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        counts={counts}
      />

      <MobileSidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        active={view}
        onSelect={(id) => {
          setView(id)
          setMobileOpen(false)
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          data={data}
          loading={loading}
          lastUpdated={lastUpdated}
          onRefresh={refetch}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleMobileSidebar={() => setMobileOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 md:px-6">
          {error && dismissedError !== error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm">
              <AlertTriangle className="size-4 shrink-0 text-warning" />
              <span className="flex-1">{error}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSettingsOpen(true)}
                className="h-7"
              >
                Open settings
              </Button>
              <button onClick={() => setDismissedError(error)} aria-label="Dismiss">
                <X className="size-4 text-muted-foreground" />
              </button>
            </div>
          )}

          {loading && !data ? (
            <LoadingState />
          ) : data ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col gap-6"
              >
                {view === "workspace" && (
                  <>
                    <ProfileBanner data={data} />
                    <WidgetGrid data={data} />
                  </>
                )}

                {view === "repositories" && (
                  <>
                    <PageHeader
                      title="Repositories"
                      subtitle={`${data.repos.length} owned repositories, sorted by recent activity`}
                    />
                    <RepositoriesView data={data} />
                  </>
                )}

                {view === "pulls" && (
                  <>
                    <PageHeader
                      title="Pull Requests"
                      subtitle="Prioritized review queue with mergeability and inline comments"
                    />
                    <WidgetFrame
                      title="Code Review Hub"
                      icon={GitPullRequest}
                      description={`${data.pulls.length} open pull requests`}
                    >
                      <PullRequestHub pulls={data.pulls} />
                    </WidgetFrame>
                  </>
                )}

                {view === "issues" && (
                  <>
                    <PageHeader
                      title="Issues"
                      subtitle="Open issues across your repositories"
                    />
                    <IssuesView data={data} />
                  </>
                )}

                {view === "team" && (
                  <>
                    <PageHeader
                      title="Team Insights"
                      subtitle="Velocity, code churn and contribution analytics"
                    />
                    <div className="grid grid-cols-1 gap-4">
                      <WidgetFrame
                        title="Developer Analytics"
                        icon={activeNav.icon}
                        description="Velocity · churn · language distribution"
                      >
                        <AnalyticsPanelLazy data={data} />
                      </WidgetFrame>
                      <WidgetFrame
                        title="Contribution Matrix"
                        icon={Users}
                        description="A year of activity"
                      >
                        <ActivityHeatmap
                          contributions={data.contributions}
                          stats={data.contributionStats}
                        />
                      </WidgetFrame>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          ) : null}
        </main>
      </div>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  )
}

function ProfileBanner({ data }: { data: DashboardData }) {
  const { user } = data
  return (
    <div className="relative overflow-hidden rounded-2xl border border-glass-border glass p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-primary/20 blur-3xl" />
      <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Avatar className="size-16 ring-2 ring-primary/30">
          <AvatarImage src={user.avatar_url} alt={user.login} />
          <AvatarFallback>{user.login.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">{user.name ?? user.login}</h1>
            <Badge variant="secondary">@{user.login}</Badge>
            {data.isDemo && <Badge variant="warning">Demo</Badge>}
          </div>
          {user.bio && <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{user.bio}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {user.company && (
              <span className="flex items-center gap-1">
                <Building2 className="size-3.5" /> {user.company}
              </span>
            )}
            {user.location && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" /> {user.location}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-5 sm:gap-6">
          <Metric icon={Users} label="Followers" value={user.followers} />
          <Metric icon={Users} label="Following" value={user.following} />
          <Metric icon={GitBranch} label="Repos" value={user.public_repos} />
        </div>
      </div>
    </div>
  )
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users
  label: string
  value: number
}) {
  return (
    <div className="text-center">
      <p className="text-lg font-semibold tabular-nums">{formatCompact(value)}</p>
      <p className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
        <Icon className="size-3" /> {label}
      </p>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-xl xl:col-span-2" />
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    </div>
  )
}

function MobileSidebar({
  open,
  onClose,
  active,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  active: ViewId
  onSelect: (id: ViewId) => void
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-background/60 backdrop-blur-sm md:hidden"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-64 flex-col border-r border-glass-border glass p-3"
          >
            <div className="flex items-center justify-between px-2 py-3">
              <span className="font-semibold">DevPulse</span>
              <Button variant="ghost" size="icon-sm" onClick={onClose}>
                <X className="size-4" />
              </Button>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((nav) => (
                <button
                  key={nav.id}
                  onClick={() => onSelect(nav.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active === nav.id
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent/50",
                  )}
                >
                  <nav.icon className={cn("size-[18px]", active === nav.id && "text-primary")} />
                  {nav.label}
                </button>
              ))}
            </nav>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
