import { useEffect, useState } from 'react'
import { FileUp, Merge, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useApp } from '@/lib/app-context'
import {
  mergeBackup,
  suggestDecisions,
  type BackupFile,
  type Decisions,
  type ImportChoice,
} from '@/lib/backup'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  backup: BackupFile | null
}

function choiceValue(choice: ImportChoice): string {
  return choice.type === 'merge' ? `merge:${choice.targetProfileId}` : choice.type
}

function parseChoice(value: string): ImportChoice {
  if (value.startsWith('merge:')) return { type: 'merge', targetProfileId: value.slice(6) }
  if (value === 'skip') return { type: 'skip' }
  return { type: 'new' }
}

export function ImportBackupDialog({ open, onOpenChange, backup }: Props) {
  const { t, profiles, results, applyBackup } = useApp()
  const [decisions, setDecisions] = useState<Decisions>({})

  useEffect(() => {
    if (open && backup) setDecisions(suggestDecisions(profiles, backup))
  }, [open, backup, profiles])

  if (!backup) return null

  const countResults = (profileId: string) =>
    backup.results.filter((r) => r.profileId === profileId).length

  const confirm = () => {
    const summary = mergeBackup(profiles, results, backup, decisions)
    if (!summary.profiles.length) {
      toast.error(t('backup.noProfile'))
      return
    }
    applyBackup({ profiles: summary.profiles, results: summary.results })
    toast.success(
      `${t('backup.imported')} : ${summary.addedProfiles} ${t('backup.profilesUnit')}, ${summary.addedResults} ${t('backup.resultsUnit')}${
        summary.skippedResults ? ` · ${summary.skippedResults} ${t('backup.skippedUnit')}` : ''
      }`,
    )
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileUp className="size-4" /> {t('backup.importTitle')}
          </DialogTitle>
          <DialogDescription>
            {backup.profiles.length} {t('backup.profilesUnit')} · {backup.results.length}{' '}
            {t('backup.resultsUnit')} · {new Date(backup.exportedAt).toLocaleDateString()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">{t('backup.conflictHint')}</p>
          {backup.profiles.map((incoming) => {
            const choice = decisions[incoming.id] ?? { type: 'new' as const }
            const sameName = profiles.find(
              (p) => p.id !== incoming.id && p.name.trim().toLowerCase() === incoming.name.trim().toLowerCase(),
            )
            const sameId = profiles.find((p) => p.id === incoming.id)
            const conflict = sameId || sameName
            return (
              <div key={incoming.id} className="rounded-lg border p-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="font-medium">{incoming.name}</span>
                  <Badge variant="outline" className="font-normal">
                    {countResults(incoming.id)} {t('backup.resultsUnit')}
                  </Badge>
                  {conflict && (
                    <Badge variant="secondary" className="font-normal">
                      {t('backup.conflict')}
                    </Badge>
                  )}
                </div>
                {incoming.note && <p className="mb-2 text-xs text-muted-foreground">{incoming.note}</p>}
                <Label className="mb-1 block text-xs text-muted-foreground">
                  {t('backup.actionLabel')}
                </Label>
                <Select
                  value={choiceValue(choice)}
                  onValueChange={(v) =>
                    setDecisions((prev) => ({ ...prev, [incoming.id]: parseChoice(v) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">
                      <UserPlus className="size-3.5" /> {t('backup.createNew')}
                    </SelectItem>
                    {profiles.map((p) => (
                      <SelectItem key={p.id} value={`merge:${p.id}`}>
                        <Merge className="size-3.5" /> {t('backup.mergeInto')} « {p.name} »
                      </SelectItem>
                    ))}
                    <SelectItem value="skip">{t('backup.skip')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )
          })}
          {backup.profiles.length === 0 && (
            <p className="text-sm text-muted-foreground">{t('backup.noProfile')}</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={confirm} disabled={backup.profiles.length === 0}>
            {t('backup.importButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
