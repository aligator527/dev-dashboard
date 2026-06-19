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

export function computeContributionStats(
  contributions: ContributionDay[],
  overrides: Partial<ContributionStats> = {},
): ContributionStats {
  let longest = 0
  let current = 0
  let total = 0
  let prs = 0
  let reviews = 0
  let issues = 0
  for (const d of contributions) {
    total += d.count
    prs += d.prs
    reviews += d.reviews
    issues += d.issues
    if (d.count > 0) {
      current += 1
      longest = Math.max(longest, current)
    } else current = 0
  }
  return {
    totalContributions: total,
    totalCommits: total,
    totalPRs: prs,
    totalReviews: reviews,
    totalIssues: issues,
    longestStreak: longest,
    ...overrides,
  }
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Rust: "#dea584",
  Go: "#00ADD8",
  CSS: "#563d7c",
  Shell: "#89e051",
  HTML: "#e34c26",
}

function seeded(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const rand = seeded(2026)

function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)]
}

function isoDaysAgo(days: number, jitterHours = 0): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(d.getHours() - Math.floor(rand() * jitterHours))
  return d.toISOString()
}

const REPO_NAMES = [
  "aurora-ui",
  "nebula-engine",
  "quantum-cli",
  "synapse-api",
  "pixel-forge",
  "orbit-scheduler",
  "cipher-vault",
  "lumen-design",
]

const REPO_DESC = [
  "Composable headless component system with motion primitives.",
  "High-performance rendering engine for data-dense dashboards.",
  "Zero-config developer CLI with intelligent caching.",
  "Edge-first API gateway with typed contracts.",
  "GPU-accelerated image pipeline for the web.",
  "Distributed cron & job orchestration platform.",
  "End-to-end encrypted secrets manager.",
  "Token-driven design system tooling.",
]

export function buildMockData(login = "octodev"): DashboardData {
  const user: GitHubUser = {
    login,
    name: "Ada Vega",
    avatar_url: `https://avatars.githubusercontent.com/u/9919?v=4`,
    html_url: `https://github.com/${login}`,
    bio: "Building delightful developer tools. Design-engineer hybrid.",
    company: "@aurora-labs",
    location: "Berlin, DE",
    followers: 4820,
    following: 312,
    public_repos: REPO_NAMES.length,
    created_at: "2014-03-12T00:00:00Z",
  }

  const langs = Object.keys(LANG_COLORS)
  const repos: Repo[] = REPO_NAMES.map((name, i) => ({
    id: 1000 + i,
    name,
    full_name: `${login}/${name}`,
    description: REPO_DESC[i],
    html_url: `https://github.com/${login}/${name}`,
    language: langs[i % langs.length],
    stargazers_count: Math.floor(rand() * 9000) + 120,
    forks_count: Math.floor(rand() * 800) + 10,
    open_issues_count: Math.floor(rand() * 40),
    watchers_count: Math.floor(rand() * 500),
    pushed_at: isoDaysAgo(Math.floor(rand() * 14), 24),
    updated_at: isoDaysAgo(Math.floor(rand() * 14), 24),
    topics: ["typescript", "react", "tooling"].slice(0, 1 + Math.floor(rand() * 3)),
    visibility: "public",
    fork: false,
    default_branch: "main",
  }))

  const priorities = ["critical", "high", "medium", "low"] as const
  const prTitles = [
    "feat: streaming SSR with partial hydration",
    "fix: race condition in token refresh",
    "perf: memoize heatmap matrix render path",
    "refactor: extract pipeline graph layout engine",
    "feat: drag-and-drop widget persistence",
    "chore: bump radix + tailwind to latest",
    "fix: dark-mode contrast on glass surfaces",
    "feat: real-time workflow log streaming",
  ]
  const mergeStates = ["clean", "blocked", "unstable", "behind", "dirty"] as const
  const pulls: PullRequest[] = prTitles.map((title, i) => ({
    id: 5000 + i,
    number: 1420 - i * 7,
    title,
    state: "open",
    draft: rand() > 0.8,
    html_url: `https://github.com/${login}/${pick(REPO_NAMES)}/pull/${1420 - i}`,
    created_at: isoDaysAgo(Math.floor(rand() * 9), 24),
    updated_at: isoDaysAgo(Math.floor(rand() * 3), 24),
    user: { login: pick(["maya-r", "leo.k", "sora", "kenji", login]), avatar_url: `https://i.pravatar.cc/80?img=${10 + i}` },
    repo: pick(REPO_NAMES),
    labels: [
      pick([
        { name: "feature", color: "8b5cf6" },
        { name: "bug", color: "ef4444" },
        { name: "performance", color: "f59e0b" },
        { name: "design", color: "06b6d4" },
      ]),
    ],
    comments: Math.floor(rand() * 18),
    review_comments: Math.floor(rand() * 12),
    additions: Math.floor(rand() * 800) + 20,
    deletions: Math.floor(rand() * 400),
    changed_files: Math.floor(rand() * 24) + 1,
    mergeable_state: pick([...mergeStates]),
    priority: priorities[Math.min(3, Math.floor(rand() * 4))],
    reviewers: Array.from({ length: 1 + Math.floor(rand() * 3) }).map((_, r) => ({
      login: pick(["maya-r", "leo.k", "sora", "kenji"]),
      avatar_url: `https://i.pravatar.cc/80?img=${20 + r + i}`,
    })),
  }))

  const jobNames = ["setup", "lint", "test", "build", "e2e", "deploy"]
  const runs: WorkflowRun[] = Array.from({ length: 6 }).map((_, i) => {
    const failing = i === 1
    const running = i === 0
    const statuses = jobNames.map((name, j) => {
      let status: WorkflowRun["jobs"][number]["status"] = "completed"
      let conclusion: WorkflowRun["jobs"][number]["conclusion"] = "success"
      if (running) {
        if (j < 3) {
          status = "completed"
        } else if (j === 3) {
          status = "in_progress"
          conclusion = null
        } else {
          status = "queued"
          conclusion = null
        }
      } else if (failing) {
        if (j < 2) {
          conclusion = "success"
        } else if (j === 2) {
          conclusion = "failure"
        } else {
          status = "completed"
          conclusion = "skipped"
        }
      }
      return {
        id: 70000 + i * 10 + j,
        name,
        status,
        conclusion,
        started_at: isoDaysAgo(0, 3),
        completed_at: status === "completed" ? isoDaysAgo(0, 2) : null,
      }
    })
    return {
      id: 80000 + i,
      name: pick(["CI", "Release", "Deploy Preview", "Nightly"]),
      display_title: prTitles[i % prTitles.length],
      head_branch: pick(["main", "feat/heatmap", "fix/auth", "release/2.0"]),
      event: pick(["push", "pull_request", "schedule"]),
      status: running ? "in_progress" : "completed",
      conclusion: running ? null : failing ? "failure" : "success",
      repo: pick(REPO_NAMES),
      created_at: isoDaysAgo(0, 6),
      updated_at: isoDaysAgo(0, 1),
      html_url: `https://github.com/${login}/actions`,
      run_number: 2048 - i,
      actor: { login, avatar_url: user.avatar_url },
      jobs: statuses,
    }
  })

  const contributions = buildContributions()
  const commitSeries = buildCommitSeries()

  const languages: LanguageSlice[] = (() => {
    const totals: Record<string, number> = {}
    repos.forEach((r) => {
      if (r.language) totals[r.language] = (totals[r.language] ?? 0) + r.stargazers_count + 200
    })
    return Object.entries(totals)
      .map(([name, value]) => ({ name, value, color: LANG_COLORS[name] ?? "#888" }))
      .sort((a, b) => b.value - a.value)
  })()

  return {
    user,
    repos,
    pulls,
    runs,
    contributions,
    contributionStats: computeContributionStats(contributions),
    commitSeries,
    languages,
    isDemo: true,
    rateLimited: false,
  }
}

export function buildContributions(): ContributionDay[] {
  const days: ContributionDay[] = []
  const today = new Date()
  const start = new Date(today)
  start.setDate(start.getDate() - 364)
  for (let i = 0; i < 365; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const dow = d.getDay()
    const weekday = dow !== 0 && dow !== 6
    const base = rand()
    let count = 0
    if (base > 0.25) count = Math.floor(rand() * (weekday ? 16 : 7))
    if (rand() > 0.93) count += Math.floor(rand() * 20)
    const level = count === 0 ? 0 : count < 4 ? 1 : count < 8 ? 2 : count < 14 ? 3 : 4
    days.push({
      date: d.toISOString().slice(0, 10),
      count,
      prs: count > 0 ? Math.floor(rand() * 3) : 0,
      issues: count > 0 ? Math.floor(rand() * 2) : 0,
      reviews: count > 0 ? Math.floor(rand() * 4) : 0,
      level: level as ContributionDay["level"],
    })
  }
  return days
}

export function buildCommitSeries(): CommitPoint[] {
  const points: CommitPoint[] = []
  const today = new Date()
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const commits = Math.floor(rand() * 18) + (rand() > 0.7 ? 12 : 0)
    points.push({
      date: d.toISOString().slice(0, 10),
      commits,
      additions: commits * (40 + Math.floor(rand() * 120)),
      deletions: commits * (10 + Math.floor(rand() * 60)),
    })
  }
  return points
}

export const LANGUAGE_COLORS = LANG_COLORS
