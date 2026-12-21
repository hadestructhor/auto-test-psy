import { useRef, useState } from 'react'
import { AlertTriangle, Database, FileUp, Info, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useApp } from '@/lib/app-context'
import { txt, ui } from '@/lib/data'
import type { SavedResult } from '@/lib/types'

export function AboutView() {
  const { t, lang, importResults } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const rows: SavedResult[] = Array.isArray(parsed) ? parsed : parsed.results
      if (!Array.isArray(rows)) throw new Error('not an array')
      const n = importResults(rows)
      if (n) toast.success(`${n} ${t('about.imported')}`)
      else toast.error(t('about.importError'))
    } catch {
      toast.error(t('about.importError'))
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-5 pb-8 sm:pt-8">
      <h1 className="mb-1 text-2xl font-semibold tracking-tight sm:text-3xl">{t('about.title')}</h1>
      <p className="mb-6 text-sm text-muted-foreground">{t('tagline')}</p>

      <div className="mb-5 space-y-3">
        <Alert className="bg-card p-3 sm:p-4">
          <Info className="size-4" />
          <AlertTitle className="text-xs sm:text-sm">{t('test.disclaimer')}</AlertTitle>
          <AlertDescription className="text-xs sm:text-sm">{txt(ui.disclaimer, lang)}</AlertDescription>
        </Alert>
        <Alert className="border-destructive/30 bg-destructive/5 p-3 text-destructive sm:p-4 [&>svg]:text-destructive">
          <AlertTriangle className="size-4" />
          <AlertDescription className="text-xs text-destructive sm:text-sm">{txt(ui.crisis, lang)}</AlertDescription>
        </Alert>
      </div>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Info className="size-4" />
            </span>
            {t('about.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          {t('about.body')}
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t('about.steps')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {[
            { title: t('about.step1Title'), body: t('about.step1Body') },
            { title: t('about.step2Title'), body: t('about.step2Body') },
            { title: t('about.step3Title'), body: t('about.step3Body') },
          ].map((step) => (
            <div key={step.title} className="rounded-xl border bg-muted/25 p-3">
              <p className="text-sm font-medium text-foreground">{step.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{step.body}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="size-4" />
            </span>
            {t('about.data')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>{t('about.dataBody')}</p>
          <div className="rounded-xl border bg-muted/30 p-3 sm:p-4">
            <p className="mb-1 font-medium text-foreground">{t('about.import')}</p>
            <p className="mb-3 text-xs sm:text-sm">{t('about.importHint')}</p>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            <Button variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}>
              <FileUp className="size-4" /> {t('about.import')}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Database className="size-4" />
            </span>
            {t('about.sources')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <p>{t('about.credit')}</p>
          <p>
            {lang === 'fr'
              ? 'Les 90 fiches précisent l’auteur, la source originale et les conditions d’utilisation. Les tests sont proposés à titre éducatif, sans but commercial.'
              : 'Each of the 90 entries lists the author, original source and usage conditions. The tests are provided for educational purposes only, non-commercial.'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
