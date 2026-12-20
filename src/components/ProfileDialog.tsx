import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useApp } from '@/lib/app-context'
import type { Profile } from '@/lib/types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  profile?: Profile | null
}

export function ProfileDialog({ open, onOpenChange, profile }: Props) {
  const { t, addProfile, updateProfile } = useApp()
  const [name, setName] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) {
      setName(profile?.name ?? '')
      setNote(profile?.note ?? '')
    }
  }, [open, profile])

  const submit = () => {
    if (!name.trim()) return
    if (profile) updateProfile(profile.id, { name: name.trim(), note: note.trim() || undefined })
    else addProfile(name, note.trim() || undefined)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{profile ? t('profile.rename') : t('profile.create')}</DialogTitle>
          <DialogDescription>{t('profile.savedOnDevice')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="profile-name">{t('profile.name')}</Label>
            <Input
              id="profile-name"
              value={name}
              autoFocus
              placeholder={t('profile.namePlaceholder')}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-note">{t('profile.note')}</Label>
            <Input
              id="profile-note"
              value={note}
              placeholder={t('profile.notePlaceholder')}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('profile.cancel')}
          </Button>
          <Button onClick={submit} disabled={!name.trim()}>
            {t('profile.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
