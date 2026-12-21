import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  Download,
  FileDown,
  Loader2,
  ShieldAlert,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useApp } from '@/lib/app-context'
import { meanings, summaries, testsById, txt, ui } from '@/lib/data'
import { bandFor } from '@/lib/export'
import { exportPdf } from '@/lib/pdf'
import { decodeShareRoute, type ShareRoute } from '@/lib/share-url'
import type { Lang, SavedResult } from '@/lib/types'

interface Props {
  route: ShareRoute
  onLeave: () => void
}

export function SharedResultView({ route, onLeave }: Props) {
  const { t, lang, activeProfileId, importResults } = useApp()
  const [pdfBusy, setPdfBusy] = useState(false)

  const decoded = useMemo(() => {
    try {
      const data = decodeShareRoute(route)
      return { ok: true as const, mode: data.mode, results: data.results }
    } catch (error) {
      return { ok: false as const, error: (error as Error).message }
    }
  }, [route])

  const title = route.name
    ? lang === 'fr'
      ? `Résultats de ${route.name}`
      : `${route.name}'s results`
    : lang === 'fr'
      ? 'Résultat anonyme'
      : 'Anonymous result'

  const importIntoApp = () => {
    if (!decoded.ok) return
    const fallback = activeProfileId ?? ''
    const rows: SavedResult[] = []
    for (const r of decoded.results) {
      const test = testsById.get(r.testId)
      if (!test) continue
      const fr = bandFor(r.score, test.bands, 'fr')
      const en = bandFor(r.score, test.bands, 'en')
      rows.push({
        id: '',
        profileId: fallback,
        testId: r.testId,
        score: r.score,
        max: test.max,
        bandLabelFr: fr.label,
        bandLabelEn: en.label,
        answers: [],
        date: r.date ?? new Date().toISOString(),
      })
    }
    const n = importResults(rows)
    if (n) toast.success(`${n} ${t('about.imported')}`)
    else toast.error(t('shared.importError'))
  }

  const exportSharedPdf = async () => {
    if (!decoded.ok) return
    setPdfBusy(true)
    try {
      await exportPdf({
        entries: decoded.results.map((r) => ({ testId: r.testId, score: r.score, date: r.date })),
        lang,
        title: t('shared.pdfTitle'),
        name: route.name,
        subtitle: t('shared.pdfSubtitle'),
        filename: 'auto-test-psy-resultats-partages',
      })
    } catch {
      toast.error(t('results.pdfError'))
    } finally {
      setPdfBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-5 pb-8 sm:pt-8">
      <Button variant="ghost" size="sm" onClick={onLeave} className="-ml-2 mb-4 text-muted-foreground">
        <ArrowLeft className="size-4" /> {t('shared.backApp')}
      </Button>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{t('shared.badge')}</Badge>
            {route.name ? (
              <Badge variant="outline" className="gap-1">
                <UserRound className="size-3" /> {route.name}
              </Badge>
            ) : (
              <Badge variant="outline">{t('shared.anonymous')}</Badge>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('shared.subtitle')}</p>
        </div>
        {decoded.ok && (
          <div className="grid w-full grid-cols-1 gap-2 print:hidden sm:flex sm:w-auto sm:flex-wrap">
            <Button variant="outline" onClick={exportSharedPdf} disabled={pdfBusy} className="w-full sm:w-auto">
              {pdfBusy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
              {pdfBusy ? t('pdf.exporting') : t('results.pdf')}
            </Button>
            <Button onClick={importIntoApp} className="w-full sm:w-auto">
              <Download className="size-4" /> {t('shared.import')}
            </Button>
          </div>
        )}
      </div>

      <Alert className="mb-5">
        <ShieldAlert className="size-4" />
        <AlertTitle>{t('shared.declaredTitle')}</AlertTitle>
        <AlertDescription>{t('shared.declaredBody')}</AlertDescription>
      </Alert>

      {!decoded.ok ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('shared.invalidTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">{t('shared.invalidBody')}</p>
            <p className="font-mono text-xs text-muted-foreground">{decoded.error}</p>
            <Button variant="outline" onClick={onLeave}>
              <ArrowLeft className="size-4" /> {t('shared.backApp')}
            </Button>
          </CardContent>
        </Card>
      ) : decoded.results.length === 1 ? (
        <SharedResultCard result={decoded.results[0]} lang={lang} />
      ) : (
        <div className="space-y-4">
          {decoded.results.map((r, i) => (
            <SharedResultCard key={`${r.testId}-${i}`} result={r} lang={lang} compact />
          ))}
        </div>
      )}

      <p className="mt-6 text-center text-xs text-muted-foreground">{txt(ui.crisis, lang)}</p>
    </div>
  )
}

function SharedResultCard({
  result,
  lang,
  compact = false,
}: {
  result: { testId: string; score: number; date?: string }
  lang: Lang
  compact?: boolean
}) {
  const { t } = useApp()
  const test = testsById.get(result.testId)
  if (!test) return null
  const band = bandFor(result.score, test.bands, lang)
  const meaning = meanings[test.id]
  const summary = summaries[test.id]
  const fmtDate = result.date
    ? new Date(result.date).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : null

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {fmtDate && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" /> {fmtDate}
            </span>
          )}
        </div>
        <CardTitle className="text-base leading-snug">{txt(test.name, lang)}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm leading-relaxed">
        <div className="flex flex-wrap items-end gap-3">
          <span className="text-4xl font-semibold tracking-tight">{result.score}</span>
          <span className="pb-1 text-muted-foreground">/ {test.max}</span>
          {band.label && (
            <Badge variant="outline" className="mb-1">
              {band.label}
            </Badge>
          )}
        </div>
        {meaning && <p className="text-muted-foreground">{lang === 'fr' ? meaning[0] : meaning[1]}</p>}
        {!compact && band.text && <p>{band.text}</p>}
        {summary && (
          <>
            <Separator />
            <p className="text-xs text-muted-foreground">
              <b className="text-foreground">{t('test.summary')} : </b>
              {summary.summary[lang]}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
