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
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-semibold tracking-tight sm:text-3xl">{t('about.title')}</h1>
      <p className="mb-6 text-sm text-muted-foreground">{t('tagline')}</p>

      <div className="mb-5 space-y-3">
        <Alert>
          <Info className="size-4" />
          <AlertTitle>{t('test.disclaimer')}</AlertTitle>
          <AlertDescription>{txt(ui.disclaimer, lang)}</AlertDescription>
        </Alert>
        <Alert className="border-destructive/30 bg-destructive/5 text-destructive [&>svg]:text-destructive">
          <AlertTriangle className="size-4" />
          <AlertDescription className="text-destructive">{txt(ui.crisis, lang)}</AlertDescription>
        </Alert>
      </div>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Info className="size-4" /> {t('about.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          {t('about.body')}
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4" /> {t('about.data')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>{t('about.dataBody')}</p>
          <div>
            <p className="mb-2 font-medium text-foreground">{t('about.import')}</p>
            <p className="mb-2">{t('about.importHint')}</p>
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
            <Database className="size-4" /> {t('about.credit')}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          <p>
            {lang === 'fr'
              ? 'Les 90 auto-évaluations et leurs textes bilingues proviennent de la page auto-test.html, elle-même compilée à partir des questionnaires publiés. Cette application ne modifie pas cette page source.'
              : 'The 90 self-assessments and their bilingual texts come from auto-test.html, itself compiled from published questionnaires. This app does not modify that source page.'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
