import { useEffect, useState } from "react"
import { Reorder, useDragControls } from "framer-motion"
import { Activity, GitPullRequest, Workflow, BarChart3, RotateCcw } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { WidgetFrame } from "./widget-frame"
import { ActivityHeatmap } from "./activity-heatmap"
import { PipelineCanvas } from "./pipeline-canvas"
import { PullRequestHub } from "./pull-request-hub"
import { AnalyticsPanelLazy } from "./analytics-panel.lazy"
import type { DashboardData } from "@/lib/types"

type WidgetId = "heatmap" | "pipeline" | "pulls" | "analytics"

interface WidgetDef {
  id: WidgetId
  title: string
  icon: LucideIcon
  description: string
  span: "full" | "half"
  render: (data: DashboardData) => React.ReactNode
}

const WIDGETS: Record<WidgetId, WidgetDef> = {
  heatmap: {
    id: "heatmap",
    title: "Activity Heatmap Matrix",
    icon: Activity,
    description: "A year of contributions · hover any cell",
    span: "full",
    render: (data) => (
      <ActivityHeatmap contributions={data.contributions} stats={data.contributionStats} />
    ),
  },
  pipeline: {
    id: "pipeline",
    title: "CI/CD Pipeline Canvas",
    icon: Workflow,
    description: "Live GitHub Actions node graph",
    span: "full",
    render: (data) => <PipelineCanvas runs={data.runs} />,
  },
  pulls: {
    id: "pulls",
    title: "Pull Request & Review Hub",
    icon: GitPullRequest,
    description: "Prioritized review queue",
    span: "half",
    render: (data) => <PullRequestHub pulls={data.pulls} />,
  },
  analytics: {
    id: "analytics",
    title: "Developer Analytics",
    icon: BarChart3,
    description: "Velocity · churn · languages",
    span: "half",
    render: (data) => <AnalyticsPanelLazy data={data} />,
  },
}

const DEFAULT_ORDER: WidgetId[] = ["heatmap", "pulls", "analytics", "pipeline"]
const STORAGE_KEY = "dev-dashboard:widget-order"

function loadOrder(): WidgetId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_ORDER
    const parsed = JSON.parse(raw) as WidgetId[]
    const valid = parsed.filter((id) => id in WIDGETS)
    const missing = DEFAULT_ORDER.filter((id) => !valid.includes(id))
    return [...valid, ...missing]
  } catch {
    return DEFAULT_ORDER
  }
}

export function WidgetGrid({ data }: { data: DashboardData }) {
  const [order, setOrder] = useState<WidgetId[]>(loadOrder)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(order))
  }, [order])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Drag the <span className="font-medium text-foreground">handle</span> on any widget to
          rebuild your workspace. Layout is saved automatically.
        </p>
        {JSON.stringify(order) !== JSON.stringify(DEFAULT_ORDER) && (
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-muted-foreground"
            onClick={() => setOrder(DEFAULT_ORDER)}
          >
            <RotateCcw className="size-3.5" /> Reset layout
          </Button>
        )}
      </div>

      <Reorder.Group
        axis="y"
        values={order}
        onReorder={setOrder}
        className="grid grid-cols-1 gap-4 xl:grid-cols-2"
      >
        {order.map((id) => (
          <WidgetItem key={id} def={WIDGETS[id]} data={data} />
        ))}
      </Reorder.Group>
    </div>
  )
}

function WidgetItem({ def, data }: { def: WidgetDef; data: DashboardData }) {
  const controls = useDragControls()
  return (
    <Reorder.Item
      value={def.id}
      dragListener={false}
      dragControls={controls}
      className={def.span === "full" ? "xl:col-span-2" : ""}
      whileDrag={{ scale: 1.01, zIndex: 50, cursor: "grabbing" }}
    >
      <WidgetFrame
        title={def.title}
        icon={def.icon}
        description={def.description}
        dragControls={controls}
      >
        {def.render(data)}
      </WidgetFrame>
    </Reorder.Item>
  )
}
