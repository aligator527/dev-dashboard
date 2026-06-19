import type { ReactNode } from "react"
import type { DragControls } from "framer-motion"
import { GripVertical, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface WidgetFrameProps {
  title: string
  icon: LucideIcon
  description?: string
  action?: ReactNode
  children: ReactNode
  dragControls?: DragControls
  className?: string
  contentClassName?: string
}

export function WidgetFrame({
  title,
  icon: Icon,
  description,
  action,
  children,
  dragControls,
  className,
  contentClassName,
}: WidgetFrameProps) {
  return (
    <Card className={cn("group/widget h-full overflow-hidden", className)}>
      <CardHeader className="flex-row items-center gap-3 space-y-0 border-b border-glass-border pb-4">
        {dragControls && (
          <button
            aria-label="Drag to reorder"
            onPointerDown={(e) => {
              e.preventDefault()
              dragControls.start(e)
            }}
            className="cursor-grab touch-none rounded-md p-1 text-muted-foreground/50 opacity-0 transition-opacity hover:text-foreground group-hover/widget:opacity-100 active:cursor-grabbing"
          >
            <GripVertical className="size-4" />
          </button>
        )}
        <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <CardTitle className="truncate text-sm">{title}</CardTitle>
          {description && (
            <p className="truncate text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </CardHeader>
      <CardContent className={cn("pt-4", contentClassName)}>{children}</CardContent>
    </Card>
  )
}
