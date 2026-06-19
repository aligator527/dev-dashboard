import { useEffect, useState } from "react"
import {
  Search,
  Plus,
  GitBranch,
  FileCode2,
  Settings,
  Bell,
  Sun,
  Moon,
  RefreshCw,
  Menu,
  CircleDot,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CommandPalette } from "@/components/command-palette"
import { useSettings } from "@/hooks/use-settings"
import { cn, formatRelativeTime } from "@/lib/utils"
import type { DashboardData } from "@/lib/types"

interface TopNavProps {
  data: DashboardData | null
  loading: boolean
  lastUpdated: Date | null
  onRefresh: () => void
  onOpenSettings: () => void
  onToggleMobileSidebar: () => void
}

export function TopNav({
  data,
  loading,
  lastUpdated,
  onRefresh,
  onOpenSettings,
  onToggleMobileSidebar,
}: TopNavProps) {
  const { resolvedTheme, update } = useSettings()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const user = data?.user

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-glass-border glass px-4 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onToggleMobileSidebar}
        aria-label="Toggle navigation"
      >
        <Menu className="size-5" />
      </Button>

      <button
        onClick={() => setPaletteOpen(true)}
        className={cn(
          "group flex h-9 max-w-md flex-1 items-center gap-2 rounded-lg border border-input bg-background/40 px-3 text-sm text-muted-foreground transition-colors",
          "hover:border-ring/60 hover:bg-background/70",
        )}
      >
        <Search className="size-4" />
        <span className="hidden sm:inline">Search repositories, PRs, actions…</span>
        <span className="sm:hidden">Search…</span>
        <kbd className="ml-auto hidden items-center gap-0.5 rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] sm:flex">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        {lastUpdated && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="hidden items-center gap-1.5 rounded-full bg-secondary/50 px-2.5 py-1 text-xs text-muted-foreground lg:flex">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-success" />
                </span>
                Live
              </span>
            </TooltipTrigger>
            <TooltipContent>Updated {formatRelativeTime(lastUpdated)}</TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={onRefresh} aria-label="Refresh">
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Refresh data</TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="size-4" />
              <span className="hidden sm:inline">Create</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Quick create</DropdownMenuLabel>
            <DropdownMenuItem asChild>
              <a href="https://github.com/new" target="_blank" rel="noreferrer">
                <GitBranch /> New repository
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="https://gist.github.com" target="_blank" rel="noreferrer">
                <FileCode2 /> New gist
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="https://github.com/issues" target="_blank" rel="noreferrer">
                <CircleDot /> New issue
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => update({ theme: resolvedTheme === "dark" ? "light" : "dark" })}
              aria-label="Toggle theme"
            >
              {resolvedTheme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>

        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="size-4" />
          <span className="absolute right-2 top-2 size-1.5 rounded-full bg-destructive" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="ml-1 rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
              <Avatar>
                <AvatarImage src={user?.avatar_url} alt={user?.login} />
                <AvatarFallback>{(user?.login ?? "?").slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <div className="flex items-center gap-3 px-2 py-2">
              <Avatar className="size-10">
                <AvatarImage src={user?.avatar_url} alt={user?.login} />
                <AvatarFallback>{(user?.login ?? "?").slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user?.name ?? user?.login}</p>
                <p className="truncate text-xs text-muted-foreground">@{user?.login}</p>
              </div>
            </div>
            {data?.isDemo && (
              <div className="px-2 pb-1.5">
                <Badge variant="warning" className="w-full justify-center">
                  Demo data — connect in settings
                </Badge>
              </div>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <a href={user?.html_url} target="_blank" rel="noreferrer">
                View GitHub profile
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onOpenSettings}>
              <Settings /> Settings
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} data={data} />
    </header>
  )
}
