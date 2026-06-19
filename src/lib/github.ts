import { buildContributions, computeContributionStats } from "./mock"
import { LANGUAGE_COLORS } from "./mock"
import type {
  CommitPoint,
  ContributionDay,
  ContributionStats,
  DashboardData,
  GitHubUser,
  LanguageSlice,
  PullRequest,
  Repo,
  WorkflowRun,
} from "./types"

const API = "https://api.github.com"
const GRAPHQL = "https://api.github.com/graphql"

function contributionLevel(count: number): ContributionDay["level"] {
  if (count === 0) return 0
  if (count < 4) return 1
  if (count < 8) return 2
  if (count < 14) return 3
  return 4
}

export class RateLimitError extends Error {
  constructor() {
    super("GitHub API rate limit reached")
    this.name = "RateLimitError"
  }
}

function headers(token?: string): HeadersInit {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  }
  if (token) h.Authorization = `Bearer ${token}`
  return h
}

async function gh<T>(path: string, token?: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: headers(token) })
  if (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") {
    throw new RateLimitError()
  }
  if (!res.ok) {
    throw new Error(`GitHub ${res.status}: ${res.statusText} (${path})`)
  }
  return res.json() as Promise<T>
}

async function graphql<T>(query: string, variables: Record<string, unknown>, token: string): Promise<T> {
  const res = await fetch(GRAPHQL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  })
  if (res.status === 403 || res.status === 429) throw new RateLimitError()
  if (!res.ok) throw new Error(`GitHub GraphQL ${res.status}: ${res.statusText}`)
  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> }
  if (json.errors?.length) throw new Error(json.errors[0].message)
  if (!json.data) throw new Error("GitHub GraphQL returned no data")
  return json.data
}

const PRIORITY_LABELS: Record<string, PullRequest["priority"]> = {
  critical: "critical",
  urgent: "critical",
  "priority: critical": "critical",
  high: "high",
  "priority: high": "high",
  bug: "high",
  medium: "medium",
  low: "low",
}

function derivePriority(labels: Array<{ name: string }>, draft: boolean): PullRequest["priority"] {
  for (const l of labels) {
    const key = l.name.toLowerCase()
    if (PRIORITY_LABELS[key]) return PRIORITY_LABELS[key]
  }
  return draft ? "low" : "medium"
}

export async function fetchDashboard(username: string, token?: string): Promise<DashboardData> {
  const user = await gh<GitHubUser>(`/users/${username}`, token)

  const reposRaw = await gh<Repo[]>(
    `/users/${username}/repos?sort=pushed&per_page=12&type=owner`,
    token,
  )
  const repos = reposRaw.filter((r) => !r.fork)

  // Pull requests across the user's most active repos (best-effort, parallel).
  const topRepos = repos.slice(0, 6)
  const pullsNested = await Promise.all(
    topRepos.map(async (repo) => {
      try {
        const list = await gh<RawPull[]>(
          `/repos/${repo.full_name}/pulls?state=open&per_page=10&sort=updated&direction=desc`,
          token,
        )
        return list.map((p) => mapPull(p, repo.name))
      } catch {
        return [] as PullRequest[]
      }
    }),
  )
  const pulls = pullsNested.flat().sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority))

  // Workflow runs from the most recently pushed repos.
  const runsNested = await Promise.all(
    topRepos.slice(0, 4).map(async (repo) => {
      try {
        const data = await gh<{ workflow_runs: RawRun[] }>(
          `/repos/${repo.full_name}/actions/runs?per_page=4`,
          token,
        )
        const runs = data.workflow_runs ?? []
        return Promise.all(runs.map((run) => hydrateRun(run, repo.name, token)))
      } catch {
        return [] as WorkflowRun[]
      }
    }),
  )
  const runs = runsNested
    .flat()
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    .slice(0, 8)

  const languages = await fetchLanguages(repos, token)

  let contributions: ContributionDay[] | null = null
  let contributionStats: ContributionStats | null = null
  let commitSeries: CommitPoint[] | null = null

  // Preferred path: the GraphQL contributions graph (accurate, all-repo, includes
  // private contributions). Requires an authenticated token.
  if (token) {
    try {
      const graph = await fetchContributionsGraphQL(username, token)
      contributions = graph.contributions
      contributionStats = graph.stats
      await augmentContributionsWithEvents(contributions, username, token)
      const churn = await fetchChurn(graph.committedRepos, username, token)
      commitSeries = buildCommitSeriesFromContributions(contributions, churn)
    } catch {
      contributions = null
      contributionStats = null
      commitSeries = null
    }
  }

  // Fallback path: approximate from REST events + per-repo commits (rate-limited,
  // best-effort) when GraphQL is unavailable or no token is configured.
  if (!contributions || !commitSeries) {
    commitSeries = await fetchCommitSeries(topRepos, token)
    contributions = await fetchContributionsREST(username, token, commitSeries)
    contributionStats = computeContributionStats(contributions)
  }

  return {
    user,
    repos,
    pulls,
    runs,
    languages,
    commitSeries,
    contributions,
    contributionStats: contributionStats ?? computeContributionStats(contributions),
    isDemo: false,
    rateLimited: false,
  }
}

interface RawPull {
  id: number
  number: number
  title: string
  state: "open" | "closed"
  draft: boolean
  html_url: string
  created_at: string
  updated_at: string
  user: { login: string; avatar_url: string }
  labels: Array<{ name: string; color: string }>
  comments?: number
  requested_reviewers?: Array<{ login: string; avatar_url: string }>
}

function mapPull(p: RawPull, repo: string): PullRequest {
  return {
    id: p.id,
    number: p.number,
    title: p.title,
    state: p.state,
    draft: p.draft,
    html_url: p.html_url,
    created_at: p.created_at,
    updated_at: p.updated_at,
    user: { login: p.user?.login ?? "unknown", avatar_url: p.user?.avatar_url ?? "" },
    repo,
    labels: (p.labels ?? []).map((l) => ({ name: l.name, color: `#${l.color}` })),
    comments: p.comments ?? 0,
    priority: derivePriority(p.labels ?? [], p.draft),
    reviewers: (p.requested_reviewers ?? []).map((r) => ({
      login: r.login,
      avatar_url: r.avatar_url,
    })),
  }
}

function priorityRank(p: PullRequest["priority"]): number {
  return { critical: 0, high: 1, medium: 2, low: 3 }[p]
}

interface RawRun {
  id: number
  name: string
  display_title: string
  head_branch: string
  event: string
  status: WorkflowRun["status"]
  conclusion: WorkflowRun["conclusion"]
  created_at: string
  updated_at: string
  html_url: string
  run_number: number
  actor: { login: string; avatar_url: string }
  jobs_url: string
}

async function hydrateRun(run: RawRun, repo: string, token?: string): Promise<WorkflowRun> {
  let jobs: WorkflowRun["jobs"] = []
  try {
    const path = run.jobs_url.replace(API, "")
    const res = await gh<{ jobs: WorkflowRun["jobs"] }>(path, token)
    jobs = res.jobs ?? []
  } catch {
    jobs = []
  }
  return {
    id: run.id,
    name: run.name,
    display_title: run.display_title,
    head_branch: run.head_branch,
    event: run.event,
    status: run.status,
    conclusion: run.conclusion,
    repo,
    created_at: run.created_at,
    updated_at: run.updated_at,
    html_url: run.html_url,
    run_number: run.run_number,
    actor: run.actor,
    jobs: jobs.map((j) => ({
      id: j.id,
      name: j.name,
      status: j.status,
      conclusion: j.conclusion,
      started_at: j.started_at,
      completed_at: j.completed_at,
    })),
  }
}

async function fetchLanguages(repos: Repo[], token?: string): Promise<LanguageSlice[]> {
  const totals: Record<string, number> = {}
  await Promise.all(
    repos.slice(0, 8).map(async (repo) => {
      try {
        const langs = await gh<Record<string, number>>(
          `/repos/${repo.full_name}/languages`,
          token,
        )
        for (const [name, bytes] of Object.entries(langs)) {
          totals[name] = (totals[name] ?? 0) + bytes
        }
      } catch {
        /* ignore individual repo failures */
      }
    }),
  )
  let palette = 1
  return Object.entries(totals)
    .map(([name, value]) => ({
      name,
      value,
      color: LANGUAGE_COLORS[name] ?? `var(--chart-${((palette++ % 5) + 1)})`,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
}

interface RawCommit {
  commit: { author: { date: string } }
}

async function fetchCommitSeries(repos: Repo[], token?: string): Promise<CommitPoint[]> {
  const byDay = new Map<string, CommitPoint>()
  const today = new Date()
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    byDay.set(key, { date: key, commits: 0, additions: 0, deletions: 0 })
  }
  const since = new Date()
  since.setDate(since.getDate() - 90)
  await Promise.all(
    repos.slice(0, 4).map(async (repo) => {
      try {
        const commits = await gh<RawCommit[]>(
          `/repos/${repo.full_name}/commits?per_page=100&since=${since.toISOString()}`,
          token,
        )
        for (const c of commits) {
          const key = c.commit?.author?.date?.slice(0, 10)
          const point = key ? byDay.get(key) : undefined
          if (point) {
            point.commits += 1
            point.additions += 60
            point.deletions += 24
          }
        }
      } catch {
        /* ignore */
      }
    }),
  )
  return [...byDay.values()]
}

/* -------------------------------------------------------------------------- */
/* Contributions — GraphQL (accurate) path                                    */
/* -------------------------------------------------------------------------- */

interface GraphQLContributions {
  user: {
    contributionsCollection: {
      totalCommitContributions: number
      totalIssueContributions: number
      totalPullRequestContributions: number
      totalPullRequestReviewContributions: number
      contributionCalendar: {
        totalContributions: number
        weeks: Array<{ contributionDays: Array<{ date: string; contributionCount: number }> }>
      }
      commitContributionsByRepository: Array<{
        repository: { nameWithOwner: string }
        contributions: { totalCount: number }
      }>
    }
  }
}

const CONTRIB_QUERY = `
query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
      commitContributionsByRepository(maxRepositories: 10) {
        repository { nameWithOwner }
        contributions { totalCount }
      }
    }
  }
}`

async function fetchContributionsGraphQL(
  username: string,
  token: string,
): Promise<{ contributions: ContributionDay[]; stats: ContributionStats; committedRepos: string[] }> {
  const data = await graphql<GraphQLContributions>(CONTRIB_QUERY, { login: username }, token)
  const collection = data.user.contributionsCollection

  const contributions: ContributionDay[] = collection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({
      date: d.date,
      count: d.contributionCount,
      prs: 0,
      issues: 0,
      reviews: 0,
      level: contributionLevel(d.contributionCount),
    }))

  const baseStats = computeContributionStats(contributions, {
    totalContributions: collection.contributionCalendar.totalContributions,
    totalCommits: collection.totalCommitContributions,
    totalPRs: collection.totalPullRequestContributions,
    totalReviews: collection.totalPullRequestReviewContributions,
    totalIssues: collection.totalIssueContributions,
  })

  const committedRepos = collection.commitContributionsByRepository
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)
    .map((r) => r.repository.nameWithOwner)

  return { contributions, stats: baseStats, committedRepos }
}

interface RawEvent {
  type: string
  created_at: string
  payload?: { size?: number }
}

/** Best-effort enrichment of recent days with per-day PR / issue / review counts. */
async function augmentContributionsWithEvents(
  contributions: ContributionDay[],
  username: string,
  token: string | undefined,
): Promise<void> {
  const index = new Map(contributions.map((d) => [d.date, d]))
  try {
    const events = await gh<RawEvent[]>(`/users/${username}/events?per_page=100`, token)
    for (const e of events) {
      const day = index.get(e.created_at?.slice(0, 10))
      if (!day) continue
      if (e.type === "PullRequestEvent") day.prs += 1
      if (e.type === "IssuesEvent") day.issues += 1
      if (e.type === "PullRequestReviewEvent") day.reviews += 1
    }
  } catch {
    /* enrichment is optional */
  }
}

interface ContributorStats {
  author: { login: string } | null
  weeks: Array<{ w: number; a: number; d: number; c: number }>
}

/** Real per-user weekly additions/deletions from the stats API (handles 202). */
async function fetchChurn(
  repos: string[],
  username: string,
  token: string,
): Promise<Map<string, { a: number; d: number }>> {
  const byDate = new Map<string, { a: number; d: number }>()
  const cutoff = Date.now() - 95 * 24 * 3600 * 1000

  const getStats = async (repo: string): Promise<ContributorStats[] | null> => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(`${API}/repos/${repo}/stats/contributors`, { headers: headers(token) })
      if (res.status === 202) {
        await new Promise((r) => setTimeout(r, 1500))
        continue
      }
      if (!res.ok) return null
      const text = await res.text()
      if (!text) return null
      return JSON.parse(text) as ContributorStats[]
    }
    return null
  }

  await Promise.all(
    repos.slice(0, 4).map(async (repo) => {
      try {
        const stats = await getStats(repo)
        const mine = stats?.find((s) => s.author?.login?.toLowerCase() === username.toLowerCase())
        if (!mine) return
        for (const week of mine.weeks) {
          const start = week.w * 1000
          if (start < cutoff) continue
          // Spread the week's churn across its seven days for a smooth daily series.
          for (let day = 0; day < 7; day++) {
            const key = new Date(start + day * 24 * 3600 * 1000).toISOString().slice(0, 10)
            const entry = byDate.get(key) ?? { a: 0, d: 0 }
            entry.a += Math.round(week.a / 7)
            entry.d += Math.round(week.d / 7)
            byDate.set(key, entry)
          }
        }
      } catch {
        /* skip repos whose stats can't be computed */
      }
    }),
  )

  return byDate
}

function buildCommitSeriesFromContributions(
  contributions: ContributionDay[],
  churn: Map<string, { a: number; d: number }>,
): CommitPoint[] {
  return contributions.slice(-90).map((d) => {
    const c = churn.get(d.date)
    return {
      date: d.date,
      commits: d.count,
      additions: c?.a ?? 0,
      deletions: c?.d ?? 0,
    }
  })
}

/* -------------------------------------------------------------------------- */
/* Contributions — REST fallback (no token / GraphQL unavailable)             */
/* -------------------------------------------------------------------------- */

async function fetchContributionsREST(
  username: string,
  token: string | undefined,
  commitSeries: CommitPoint[],
): Promise<ContributionDay[]> {
  // Approximate a full-year heatmap from public events + commit series, falling
  // back to a synthesized calendar so the widget always renders richly.
  const base = buildContributions().map((d) => ({ ...d, count: 0, level: 0 as const, prs: 0, issues: 0, reviews: 0 }))
  const index = new Map(base.map((d) => [d.date, d]))

  for (const point of commitSeries) {
    const day = index.get(point.date)
    if (day) day.count += point.commits
  }

  try {
    const events = await gh<RawEvent[]>(`/users/${username}/events/public?per_page=100`, token)
    for (const e of events) {
      const day = index.get(e.created_at?.slice(0, 10))
      if (!day) continue
      if (e.type === "PushEvent") day.count += e.payload?.size ?? 1
      if (e.type === "PullRequestEvent") day.prs += 1
      if (e.type === "IssuesEvent") day.issues += 1
      if (e.type === "PullRequestReviewEvent") day.reviews += 1
    }
  } catch {
    /* keep commit-derived approximation */
  }

  return base.map((d) => ({ ...d, level: contributionLevel(d.count) }))
}
