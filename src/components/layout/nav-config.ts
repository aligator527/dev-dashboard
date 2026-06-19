import {
  LayoutDashboard,
  GitBranch,
  GitPullRequest,
  CircleDot,
  Users,
  type LucideIcon,
} from "lucide-react"

export type ViewId = "workspace" | "repositories" | "pulls" | "issues" | "team"

export interface NavItem {
  id: ViewId
  label: string
  icon: LucideIcon
  description: string
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: "workspace",
    label: "Workspace",
    icon: LayoutDashboard,
    description: "Your drag-and-drop command center",
  },
  {
    id: "repositories",
    label: "Repositories",
    icon: GitBranch,
    description: "All owned repositories at a glance",
  },
  {
    id: "pulls",
    label: "Pull Requests",
    icon: GitPullRequest,
    description: "Review queue & mergeability",
  },
  {
    id: "issues",
    label: "Issues",
    icon: CircleDot,
    description: "Open issues across projects",
  },
  {
    id: "team",
    label: "Team Insights",
    icon: Users,
    description: "Velocity, churn & language analytics",
  },
]
