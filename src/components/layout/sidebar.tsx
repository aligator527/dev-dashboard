import { motion } from "framer-motion"
import { PanelLeftClose, PanelLeft, Sparkles } from "lucide-react"
import { GithubMark } from "@/components/github-mark"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { NAV_ITEMS, type ViewId } from "./nav-config"

interface SidebarProps {
  active: ViewId
  onSelect: (id: ViewId) => void
  collapsed: boolean
  onToggle: () => void
  counts: Partial<Record<ViewId, number>>
}

export function Sidebar({ active, onSelect, collapsed, onToggle, counts }: SidebarProps) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 248 }}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className="sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-glass-border glass md:flex"
    >
      <div className="flex h-16 items-center gap-2.5 px-4">
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_4px_16px_-4px_var(--glow)]">
          <GithubMark className="size-5" />
        </div>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            className="min-w-0 leading-tight"
          >
            <p className="truncate text-sm font-semibold">DevPulse</p>
            <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
              <Sparkles className="size-3 text-primary" /> Dashboard
            </p>
          </motion.div>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3 py-2">
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.id
          const count = counts[item.id]
          const button = (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={cn(
                "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none",
                "focus-visible:ring-[3px] focus-visible:ring-ring/40",
                isActive
                  ? "text-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                collapsed && "justify-center",
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 -z-10 rounded-xl bg-accent/70 ring-1 ring-glass-border"
                  transition={{ type: "spring", stiffness: 400, damping: 34 }}
                />
              )}
              <item.icon
                className={cn("size-[18px] shrink-0", isActive && "text-primary")}
              />
              {!collapsed && <span className="flex-1 text-left">{item.label}</span>}
              {!collapsed && count !== undefined && count > 0 && (
                <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-secondary-foreground tabular-nums">
                  {count}
                </span>
              )}
            </button>
          )

          return collapsed ? (
            <Tooltip key={item.id}>
              <TooltipTrigger asChild>{button}</TooltipTrigger>
              <TooltipContent side="right">
                <p className="font-medium">{item.label}</p>
                <p className="text-muted-foreground">{item.description}</p>
              </TooltipContent>
            </Tooltip>
          ) : (
            button
          )
        })}
      </nav>

      <div className="border-t border-glass-border p-3">
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "default"}
          onClick={onToggle}
          className={cn("w-full text-muted-foreground", collapsed && "w-auto")}
        >
          {collapsed ? <PanelLeft className="size-4" /> : <PanelLeftClose className="size-4" />}
          {!collapsed && <span className="ml-1">Collapse</span>}
        </Button>
      </div>
    </motion.aside>
  )
}
