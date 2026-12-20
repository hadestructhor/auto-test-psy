import { useRef, useState } from 'react'
import { Check, Download, FileUp, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { ImportBackupDialog } from '@/components/ImportBackupDialog'
import { ProfileDialog } from '@/components/ProfileDialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useApp } from '@/lib/app-context'
import { buildBackup, downloadBackup, parseBackupText, type BackupFile } from '@/lib/backup'
import type { Profile } from '@/lib/types'

export function ProfilesView() {
  const { t, lang, profiles, activeProfileId, setActiveProfile, deleteProfile, results } = useApp()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Profile | null>(null)
  const [toDelete, setToDelete] = useState<Profile | null>(null)
  const [pendingBackup, setPendingBackup] = useState<BackupFile | null>(null)
  const importRef = useRef<HTMLInputElement>(null)

  const countFor = (id: string) => results.filter((r) => r.profileId === id).length

  const exportAll = () => {
    downloadBackup(buildBackup(profiles, results, activeProfileId))
    toast.success(t('backup.exported'))
  }

  const onImportFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const backup = parseBackupText(await file.text())
      if (!backup.profiles.length && !backup.results.length) throw new Error('empty')
      setPendingBackup(backup)
    } catch {
      toast.error(t('backup.invalid'))
    } finally {
      if (importRef.current) importRef.current.value = ''
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('nav.profiles')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.savedOnDevice')}</p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true) }}>
          <Plus className="size-4" /> {t('profile.create')}
        </Button>
      </div>

      {profiles.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('profile.empty')}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((p) => (
            <Card key={p.id} className={p.id === activeProfileId ? 'border-primary/60 shadow-sm' : ''}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <span className="flex size-8 items-center justify-center rounded-full bg-secondary">
                    <UserRound className="size-4" />
                  </span>
                  <span className="truncate">{p.name}</span>
                  {p.id === activeProfileId && <Badge className="ml-auto">{t('profile.activeBadge')}</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pb-3 text-sm">
                {p.note && <p className="text-muted-foreground">{p.note}</p>}
                <p className="text-muted-foreground">
                  <b className="text-foreground">{countFor(p.id)}</b> {t('profile.resultsCount')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(p.createdAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB')}
                </p>
              </CardContent>
              <Separator />
              <CardFooter className="flex flex-wrap gap-2 pt-3">
                <Button
                  size="sm"
                  variant={p.id === activeProfileId ? 'secondary' : 'default'}
                  disabled={p.id === activeProfileId}
                  onClick={() => setActiveProfile(p.id)}
                >
                  <Check className="size-4" /> {t('profile.setActive')}
                </Button>
                <Button size="sm" variant="outline" onClick={() => { setEditing(p); setDialogOpen(true) }}>
                  <Pencil className="size-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setToDelete(p)}
                  aria-label={t('profile.delete')}
                >
                  <Trash2 className="size-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <ProfileDialog open={dialogOpen} onOpenChange={setDialogOpen} profile={editing} />

      <Card className="mt-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t('backup.title')}</CardTitle>
          <p className="text-sm text-muted-foreground">{t('backup.hint')}</p>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={exportAll}>
            <Download className="size-4" /> {t('backup.export')}
          </Button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => onImportFile(e.target.files?.[0])}
          />
          <Button variant="outline" onClick={() => importRef.current?.click()}>
            <FileUp className="size-4" /> {t('backup.import')}
          </Button>
          <span className="text-xs text-muted-foreground">{t('backup.formatHint')}</span>
        </CardContent>
      </Card>

      <ImportBackupDialog
        open={!!pendingBackup}
        onOpenChange={(open) => {
          if (!open) setPendingBackup(null)
        }}
        backup={pendingBackup}
      />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('profile.delete')} · {toDelete?.name}</AlertDialogTitle>
            <AlertDialogDescription>{t('profile.deleteConfirm')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => { if (toDelete) deleteProfile(toDelete.id); setToDelete(null) }}
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
