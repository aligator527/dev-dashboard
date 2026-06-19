import { useEffect, useState } from "react"
import { KeyRound, RefreshCw, Palette } from "lucide-react"
import { GithubMark } from "@/components/github-mark"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSettings, type ThemeMode } from "@/hooks/use-settings"

export function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const settings = useSettings()
  const [draft, setDraft] = useState({
    username: settings.username,
    token: settings.token,
    theme: settings.theme,
    autoRefresh: settings.autoRefresh,
    refreshInterval: settings.refreshInterval,
  })

  useEffect(() => {
    if (open) {
      setDraft({
        username: settings.username,
        token: settings.token,
        theme: settings.theme,
        autoRefresh: settings.autoRefresh,
        refreshInterval: settings.refreshInterval,
      })
    }
  }, [open, settings])

  const save = () => {
    settings.update(draft)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GithubMark className="size-5" /> Connect GitHub
          </DialogTitle>
          <DialogDescription>
            Point the dashboard at any GitHub account. A personal access token is optional but lifts
            rate limits and unlocks private data.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-1">
          <div className="grid gap-2">
            <Label htmlFor="username">
              <GithubMark className="size-3.5" /> Username
            </Label>
            <Input
              id="username"
              value={draft.username}
              placeholder="e.g. octocat"
              onChange={(e) => setDraft((d) => ({ ...d, username: e.target.value }))}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="token">
              <KeyRound className="size-3.5" /> Personal access token
              <span className="ml-auto text-xs font-normal text-muted-foreground">optional</span>
            </Label>
            <Input
              id="token"
              type="password"
              value={draft.token}
              placeholder="ghp_..."
              autoComplete="off"
              onChange={(e) => setDraft((d) => ({ ...d, token: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">
              Stored only in this browser&rsquo;s local storage. Never sent anywhere but GitHub.
            </p>
          </div>

          <div className="grid gap-2">
            <Label>
              <Palette className="size-3.5" /> Appearance
            </Label>
            <Select
              value={draft.theme}
              onValueChange={(v) => setDraft((d) => ({ ...d, theme: v as ThemeMode }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dark">Dark (default)</SelectItem>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="system">Match system</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/30 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <RefreshCw className="size-4 text-muted-foreground" />
              <div className="leading-tight">
                <p className="text-sm font-medium">Live auto-refresh</p>
                <p className="text-xs text-muted-foreground">Re-fetch every {draft.refreshInterval}s</p>
              </div>
            </div>
            <Switch
              checked={draft.autoRefresh}
              onCheckedChange={(v) => setDraft((d) => ({ ...d, autoRefresh: v }))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save}>Save &amp; sync</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
