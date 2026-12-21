import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock,
  FileDown,
  ListChecks,
  Loader2,
  RotateCcw,
  Save,
  Share2,
} from 'lucide-react'
import { toast } from 'sonner'
import { ShareDialog } from '@/components/ShareDialog'
import { TestSheetContent } from '@/components/TestSheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { useApp } from '@/lib/app-context'
import {
  categoryName,
  itemText,
  meanings,
  optionsForLang,
  testsById,
  time,
  txt,
} from '@/lib/data'
import { bandFor } from '@/lib/export'
import { byNewest } from '@/lib/history'
import { exportPdf } from '@/lib/pdf'
import { computeScore, type ScoreResult } from '@/lib/scoring'
import type { ShareResult } from '@/lib/share-codec'
import { cn } from '@/lib/utils'

interface Props {
  testId: string
  onBack: () => void
  onOpenSheet?: () => void
}

export function TestView({ testId, onBack, onOpenSheet }: Props) {
  const { t, lang, activeProfile, addResult, results } = useApp()
  const test = testsById.get(testId)
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(test?.items.length ?? 0).fill(null),
  )
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [saved, setSaved] = useState(false)
  const [shareTargets, setShareTargets] = useState<ShareResult[] | null>(null)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const resultRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [result])

  const total = test?.items.length ?? 0
  const answered = answers.filter((a) => a !== null).length
  const complete = total > 0 && answered === total

  const band = useMemo(
    () => (result && test ? bandFor(result.score, test.bands, lang) : { label: '', text: '' }),
    [result, test, lang],
  )
  const meaning = test ? meanings[test.id] : undefined
  const attempts = useMemo(
    () =>
      results
        .filter((r) => r.testId === testId && r.profileId === activeProfile?.id)
        .sort(byNewest),
    [results, testId, activeProfile?.id],
  )
  const fmtDateTime = (date: string) =>
    new Date(date).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })

  if (!test) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="size-4" /> {t('test.back')}
        </Button>
        <p className="mt-6 text-muted-foreground">Test not found.</p>
      </div>
    )
  }

  if (test.items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-8 sm:pt-6">
        <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 mb-2 text-muted-foreground">
          <ArrowLeft className="size-4" /> {t('test.back')}
        </Button>
        <header className="mb-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{categoryName(test.cat, lang)}</Badge>
            {test.restricted && !test.publicAllowed && (
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                {t('home.referenceBadge')}
              </Badge>
            )}
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-3xl">{txt(test.name, lang)}</h1>
          {test.sub && <p className="mt-1 text-sm text-muted-foreground">{txt(test.sub, lang)}</p>}
        </header>
        <Card className="rounded-2xl shadow-sm">
          <CardContent className="pt-6">
            <TestSheetContent test={test} lang={lang} />
          </CardContent>
        </Card>
      </div>
    )
  }

  const choose = (i: number, j: number) => {
    setAnswers((prev) => prev.map((v, k) => (k === i ? j : v)))
    setResult(null)
    setSaved(false)
  }

  const calculate = () => {
    if (!complete) return
    setResult(computeScore(test, answers as number[], lang))
    setSaved(false)
  }

  const save = () => {
    if (!result) return
    const fr = bandFor(result.score, test.bands, 'fr')
    const en = bandFor(result.score, test.bands, 'en')
    addResult({
      testId: test.id,
      score: result.score,
      max: test.max,
      bandLabelFr: fr.label,
      bandLabelEn: en.label,
      answers: answers as number[],
    })
    setSaved(true)
    toast.success(t('test.saved'))
  }

  const reset = () => {
    setAnswers(Array(total).fill(null))
    setResult(null)
    setSaved(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const exportCurrentPdf = async () => {
    if (!result) return
    setPdfBusy(true)
    try {
      await exportPdf({
        entries: [{ testId: test.id, score: result.score, date: new Date().toISOString() }],
        lang,
        title: txt(test.name, lang),
        name: activeProfile?.name,
        subtitle: t('test.resultSubtitle'),
        filename: `auto-test-psy-${test.id}`,
      })
    } catch {
      toast.error(t('results.pdfError'))
    } finally {
      setPdfBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-8 sm:pt-6">
      <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 mb-2 text-muted-foreground">
        <ArrowLeft className="size-4" /> {t('test.back')}
      </Button>

      <header className="mb-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{categoryName(test.cat, lang)}</Badge>
          {test.restricted && !test.publicAllowed && (
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
              {t('test.localOnly')}
            </Badge>
          )}
          <Badge variant="outline" className="gap-1">
            <Clock className="size-3" /> {time[test.id]}
          </Badge>
        </div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-3xl">{txt(test.name, lang)}</h1>
        {test.sub && <p className="mt-1 text-sm text-muted-foreground">{txt(test.sub, lang)}</p>}
      </header>

      <div className="mb-6">
        <div className="sticky top-14 z-30 rounded-xl border bg-background/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/85">
          <div className="space-y-2.5 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2" aria-live="polite">
                <span className="text-muted-foreground">
                  <b className="text-foreground">{answered}</b> / {total} {t('test.answered')}
                </span>
                <Badge variant="secondary" className="font-mono text-[11px] font-normal">
                  {Math.round((answered / total) * 100)} %
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                {complete ? (
                  <Button size="sm" onClick={calculate}>
                    <ListChecks className="size-4" /> {t('test.calculate')}
                  </Button>
                ) : (
                  <span className="hidden text-xs text-muted-foreground sm:inline">{t('test.needAll')}</span>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 rounded-full sm:size-9"
                  onClick={() => setHelpOpen(true)}
                  aria-label={t('test.help')}
                  title={t('test.help')}
                >
                  <CircleHelp className="size-4" />
                </Button>
              </div>
            </div>
            <Progress value={(100 * answered) / total} />
          </div>
        </div>

        <div
          data-testid="questions-scroll"
          className="mt-3 max-h-[calc(100dvh-24rem)] min-h-[240px] space-y-3 overflow-y-auto overscroll-contain rounded-2xl border bg-muted/30 p-3 sm:max-h-[calc(100dvh-21rem)] sm:space-y-4 sm:p-4"
        >
          {test.items.map((item, i) => {
            const opts = optionsForLang(test, i, lang)
            return (
              <Card
                key={i}
                id={`q-${i}`}
                className={cn(
                  'scroll-mt-28 shadow-none',
                  answers[i] !== null && 'border-primary/25 bg-background',
                )}
              >
                <CardHeader className="gap-2 pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono">{i + 1} / {total}</span>
                    {item.section && <Badge variant="outline" className="font-normal">{item.section}</Badge>}
                    {item.group && <Badge variant="secondary" className="font-normal">{item.group}</Badge>}
                  </div>
                  <CardTitle id={`q-${i}-label`} className="text-base leading-relaxed font-medium">
                    {itemText(test, i, lang)}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div role="radiogroup" aria-labelledby={`q-${i}-label`} className="grid gap-2">
                    {opts.map((opt, j) => {
                      const checked = answers[i] === j
                      return (
                        <button
                          key={j}
                          type="button"
                          role="radio"
                          aria-checked={checked}
                          tabIndex={checked || (answers[i] === null && j === 0) ? 0 : -1}
                          onClick={() => choose(i, j)}
                          onKeyDown={(e) => {
                            if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) return
                            e.preventDefault()
                            const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1
                            const next = (j + dir + opts.length) % opts.length
                            choose(i, next)
                            const sibling = e.currentTarget.parentElement?.children[next] as HTMLElement | undefined
                            sibling?.focus()
                          }}
                          className={cn(
                            'flex min-h-11 w-full items-start gap-3 rounded-xl border bg-card p-3.5 text-left text-sm transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/40 sm:p-3',
                            checked && 'border-primary bg-primary/5 ring-1 ring-primary/30',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border bg-background',
                              checked && 'border-primary',
                            )}
                          >
                            {checked && <span className="size-2.5 rounded-full bg-primary" />}
                          </span>
                          <span>{opt}</span>
                        </button>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )
          })}

          <div className="flex justify-center pt-2 pb-1">
            <Button size="lg" onClick={calculate} disabled={!complete}>
              <ListChecks className="size-4" /> {t('test.calculate')}
            </Button>
          </div>
        </div>
      </div>

      {result && (
        <div ref={resultRef} className="mb-6 scroll-mt-20">
          <Card className="border-primary/30">
            <CardHeader>
              <CardTitle className="text-base">{t('test.yourResult')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <span className="text-5xl font-semibold tracking-tight">{result.score}</span>
                <span className="pb-1 text-muted-foreground">/ {test.max}</span>
                {band.label && <BandBadge label={band.label} bands={test.bands ?? []} score={result.score} />}
              </div>

              {meaning && (
                <div className="rounded-lg border bg-muted/40 p-4 text-sm leading-relaxed">
                  <b>{t('test.meaning')} : </b>
                  {lang === 'fr' ? meaning[0] : meaning[1]}
                </div>
              )}

              <div
                className="rich text-sm leading-relaxed text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: result.detail }}
              />
              {band.text && <p className="text-sm">{band.text}</p>}

              <Separator />
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={save} disabled={saved}>
                  <Save className="size-4" />
                  {saved ? t('test.saved') : t('test.save')}
                </Button>
                <Button variant="outline" onClick={reset}>
                  <RotateCcw className="size-4" /> {t('test.restart')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    setShareTargets([
                      { testId: test.id, score: result.score, date: new Date().toISOString() },
                    ])
                  }
                >
                  <Share2 className="size-4" /> {t('share.shareResult')}
                </Button>
                <Button variant="outline" onClick={exportCurrentPdf} disabled={pdfBusy}>
                  {pdfBusy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                  {pdfBusy ? t('pdf.exporting') : t('test.pdf')}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {t('test.savedTo')} : <b>{activeProfile?.name}</b>
                </span>
                <p className="basis-full text-xs text-muted-foreground">{t('test.shareHint')}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {attempts.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              {t('history.title')}
              <Badge variant="secondary" className="font-normal">
                {attempts.length}
              </Badge>
            </CardTitle>
            <p className="text-xs text-muted-foreground">{t('history.hint')}</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {attempts.map((attempt, index) => {
              const attemptBand = bandFor(attempt.score, test.bands, lang)
              return (
                <details
                  key={attempt.id}
                  open={index === 0}
                  className="group rounded-lg border bg-background"
                >
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40 sm:p-3.5 [&::-webkit-details-marker]:hidden">
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                    <span className="font-mono text-xs text-muted-foreground">
                      {fmtDateTime(attempt.date)}
                    </span>
                    <Badge variant="outline" className="font-mono text-xs">
                      {attempt.score} / {attempt.max}
                    </Badge>
                    <span className="text-muted-foreground">
                      {lang === 'fr' ? attempt.bandLabelFr : attempt.bandLabelEn}
                    </span>
                    {index === 0 && (
                      <Badge variant="secondary" className="ml-auto">
                        {t('history.latest')}
                      </Badge>
                    )}
                  </summary>
                  <div className="space-y-2 border-t px-3 py-3 text-sm">
                    {attemptBand.text && (
                      <p className="text-muted-foreground">{attemptBand.text}</p>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setShareTargets([
                          { testId: test.id, score: attempt.score, date: attempt.date },
                        ])
                      }
                    >
                      <Share2 className="size-3.5" /> {t('share.shareThis')}
                    </Button>
                  </div>
                </details>
              )
            })}
          </CardContent>
        </Card>
      )}

      <ShareDialog
        open={!!shareTargets}
        onOpenChange={(open) => {
          if (!open) setShareTargets(null)
        }}
        results={shareTargets ?? []}
      />

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {t('test.helpTitle')} — {txt(test.name, lang)}
            </DialogTitle>
            <DialogDescription>{t('test.helpSubtitle')}</DialogDescription>
          </DialogHeader>
          <TestSheetContent test={test} lang={lang} />
          {onOpenSheet && (
            <div className="flex justify-end border-t pt-3">
              <Button
                variant="outline"
                onClick={() => {
                  setHelpOpen(false)
                  onOpenSheet()
                }}
              >
                {t('test.openFullSheet')}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function BandBadge({ label, bands, score }: { label: string; bands: { u: number }[]; score: number }) {
  const index = bands.findIndex((b) => score <= b.u)
  const last = bands.length - 1
  const tone =
    index <= 0
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : index === last
        ? 'border-red-200 bg-red-50 text-red-800'
        : 'border-amber-200 bg-amber-50 text-amber-800'
  return (
    <Badge variant="outline" className={cn('mb-1 font-medium', tone)}>
      <CheckCircle2 className="size-3.5" /> {label}
    </Badge>
  )
}
