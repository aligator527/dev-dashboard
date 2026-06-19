import { lazy, Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import type { DashboardData } from "@/lib/types"

const AnalyticsPanel = lazy(() => import("./analytics-panel"))

function AnalyticsFallback() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-9 w-48 rounded-lg" />
      <Skeleton className="h-[260px] w-full rounded-xl" />
    </div>
  )
}

export function AnalyticsPanelLazy({ data }: { data: DashboardData }) {
  return (
    <Suspense fallback={<AnalyticsFallback />}>
      <AnalyticsPanel data={data} />
    </Suspense>
  )
}
