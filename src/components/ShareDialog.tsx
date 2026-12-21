import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Link2, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { testsById, txt } from '@/lib/data'
import type { ShareResult } from '@/lib/share-codec'
import { buildShareUrl } from '@/lib/share-url'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  results: ShareResult[]
}

export function ShareDialog({ open, onOpenChange, results }: Props) {
  const { t, lang } = useApp()
  const [name, setName] = useState('')
  const [includeDate, setIncludeDate] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return
    setName('')
    setIncludeDate(true)
    setCopied(false)
  }, [open])

  const share = useMemo(() => {
    try {
      const url = buildShareUrl({ results, includeDate, name })
      return { ok: true as const, url }
    } catch (error) {
      return { ok: false as const, error: (error as Error).message }
    }
  }, [results, includeDate, name])

  const copy = async () => {
    if (!share.ok) return
    try {
      await navigator.clipboard.writeText(share.url)
      setCopied(true)
      toast.success(t('share.copied'))
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t('share.copyError'))
    }
  }

  const singleTest = results.length === 1 ? testsById.get(results[0].testId) : undefined

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="size-4" /> {t('share.title')}
          </DialogTitle>
          <DialogDescription>
            {results.length === 1 && singleTest
              ? `${txt(singleTest.name, lang)} · ${results[0].score} / ${singleTest.max}`
              : `${results.length} ${t('share.resultsCount')}`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {results.length > 1 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">{t('share.selectedTests')}</p>
              <ul className="max-h-28 space-y-1 overflow-y-auto rounded-lg border bg-muted/25 p-2 text-xs">
                {results.map((r, i) => {
                  const test = testsById.get(r.testId)
                  return (
                    <li key={`${r.testId}-${i}`} className="flex items-center justify-between gap-2">
                      <span className="truncate">{test ? txt(test.name, lang) : r.testId}</span>
                      <span className="shrink-0 font-mono text-muted-foreground">
                        {r.score} / {test?.max ?? '?'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="share-name">{t('share.nameLabel')}</Label>
            <Input
              id="share-name"
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('share.namePlaceholder')}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">{t('share.nameHint')}</p>
          </div>

          <label className="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm">
            <Checkbox
              checked={includeDate}
              onCheckedChange={(v) => setIncludeDate(v === true)}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium">{t('share.includeDates')}</span>
              <span className="block text-xs text-muted-foreground">{t('share.includeDatesHint')}</span>
            </span>
          </label>

          {share.ok ? (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="share-url">{t('share.urlLabel')}</Label>
                  <Badge variant="outline" className="font-mono text-[10px] font-normal">
                    {share.url.length} {t('share.chars')}
                  </Badge>
                </div>
                <textarea
                  id="share-url"
                  readOnly
                  value={share.url}
                  rows={3}
                  className="w-full resize-none rounded-md border bg-muted/40 p-2 font-mono text-xs break-all"
                  onFocus={(e) => e.currentTarget.select()}
                />
              </div>
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <ShieldAlert className="mt-0.5 size-3.5 shrink-0" /> {t('share.privacy')}
              </p>
            </>
          ) : (
            <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {t('share.encodeError')}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
          <Button onClick={copy} disabled={!share.ok}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}{' '}
            {copied ? t('share.copiedShort') : t('share.copy')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
