import { useEffect, useMemo, useState } from "react"
import { GitBranch, GitPullRequest, Search, Star, CornerDownLeft } from "lucide-react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn, formatCompact } from "@/lib/utils"
import type { DashboardData } from "@/lib/types"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  data: DashboardData | null
}

export function CommandPalette({ open, onOpenChange, data }: CommandPaletteProps) {
  const [query, setQuery] = useState("")

  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const repos = (data?.repos ?? [])
      .filter((r) => !q || r.name.toLowerCase().includes(q) || (r.description ?? "").toLowerCase().includes(q))
      .slice(0, 5)
    const pulls = (data?.pulls ?? [])
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.repo.toLowerCase().includes(q))
      .slice(0, 4)
    return { repos, pulls }
  }, [query, data])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[18%] max-w-xl translate-y-0 gap-0 p-0 [&>button]:hidden">
        <div className="flex items-center gap-2 border-b border-glass-border px-4">
          <Search className="size-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search repositories, pull requests, actions…"
            className="h-12 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-2">
          {results.repos.length > 0 && (
            <Section title="Repositories">
              {results.repos.map((r) => (
                <CommandRow key={r.id} href={r.html_url} icon={<GitBranch className="size-4 text-info" />}>
                  <span className="truncate font-medium">{r.name}</span>
                  <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                    <Star className="size-3" /> {formatCompact(r.stargazers_count)}
                  </span>
                </CommandRow>
              ))}
            </Section>
          )}

          {results.pulls.length > 0 && (
            <Section title="Pull Requests">
              {results.pulls.map((p) => (
                <CommandRow
                  key={p.id}
                  href={p.html_url}
                  icon={<GitPullRequest className="size-4 text-success" />}
                >
                  <span className="truncate">{p.title}</span>
                  <Badge variant="secondary" className="ml-auto shrink-0">
                    {p.repo}
                  </Badge>
                </CommandRow>
              ))}
            </Section>
          )}

          {results.repos.length === 0 && results.pulls.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              No matches for &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-glass-border px-4 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CornerDownLeft className="size-3" /> to open
          </span>
          <span>Powered by GitHub REST API</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <p className="px-3 py-1.5 text-xs font-medium text-muted-foreground">{title}</p>
      <div className="flex flex-col">{children}</div>
    </div>
  )
}

function CommandRow({
  href,
  icon,
  children,
}: {
  href: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm outline-none transition-colors",
        "hover:bg-accent focus-visible:bg-accent",
      )}
    >
      {icon}
      {children}
    </a>
  )
}
