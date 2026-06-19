export interface GitHubUser {
  login: string
  name: string | null
  avatar_url: string
  html_url: string
  bio: string | null
  company: string | null
  location: string | null
  followers: number
  following: number
  public_repos: number
  created_at: string
}

export interface Repo {
  id: number
  name: string
  full_name: string
  description: string | null
  html_url: string
  language: string | null
  stargazers_count: number
  forks_count: number
  open_issues_count: number
  watchers_count: number
  pushed_at: string
  updated_at: string
  topics?: string[]
  visibility?: string
  fork: boolean
  default_branch: string
}

export interface PullRequest {
  id: number
  number: number
  title: string
  state: "open" | "closed"
  draft: boolean
  html_url: string
  created_at: string
  updated_at: string
  user: { login: string; avatar_url: string }
  repo: string
  labels: Array<{ name: string; color: string }>
  comments: number
  review_comments?: number
  additions?: number
  deletions?: number
  changed_files?: number
  mergeable_state?: "clean" | "dirty" | "blocked" | "unstable" | "unknown" | "behind"
  priority: "critical" | "high" | "medium" | "low"
  reviewers: Array<{ login: string; avatar_url: string }>
}

export type RunStatus = "queued" | "in_progress" | "completed"
export type RunConclusion =
  | "success"
  | "failure"
  | "cancelled"
  | "skipped"
  | "neutral"
  | "timed_out"
  | null

export interface WorkflowJob {
  id: number
  name: string
  status: RunStatus
  conclusion: RunConclusion
  started_at: string | null
  completed_at: string | null
}

export interface WorkflowRun {
  id: number
  name: string
  display_title: string
  head_branch: string
  event: string
  status: RunStatus
  conclusion: RunConclusion
  repo: string
  created_at: string
  updated_at: string
  html_url: string
  run_number: number
  actor: { login: string; avatar_url: string }
  jobs: WorkflowJob[]
}

export interface ContributionDay {
  date: string
  count: number
  prs: number
  issues: number
  reviews: number
  level: 0 | 1 | 2 | 3 | 4
}

export interface CommitPoint {
  date: string
  commits: number
  additions: number
  deletions: number
}

export interface ContributionStats {
  totalContributions: number
  totalCommits: number
  totalPRs: number
  totalReviews: number
  totalIssues: number
  longestStreak: number
}

export interface LanguageSlice {
  name: string
  value: number
  color: string
}

export interface DashboardData {
  user: GitHubUser
  repos: Repo[]
  pulls: PullRequest[]
  runs: WorkflowRun[]
  contributions: ContributionDay[]
  contributionStats: ContributionStats
  commitSeries: CommitPoint[]
  languages: LanguageSlice[]
  isDemo: boolean
  rateLimited: boolean
}
