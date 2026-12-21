import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CheckCircle2, ChevronDown, Clock, ExternalLink, FileDown, ListChecks, Loader2, RotateCcw, Save, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { ShareDialog } from '@/components/ShareDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { useApp } from '@/lib/app-context'
import {
  categoryName,
  itemText,
  meanings,
  nssGuide,
  officialLinks,
  optionsForLang,
  summaries,
  testsById,
  time,
  txt,
} from '@/lib/data'
import { bandFor } from '@/lib/export'
import { byNewest } from '@/lib/history'
import { exportPdf } from '@/lib/pdf'
import { computeScore, type ScoreResult } from '@/lib/scoring'
import type { ShareResult } from '@/lib/share-codec'
import type { Lang, LinkItem, SpectrumGuide, TestOfficialLinks } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Props {
  testId: string
  onBack: () => void
}

export function TestView({ testId, onBack }: Props) {
  const { t, lang, activeProfile, addResult, results } = useApp()
  const test = testsById.get(testId)
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(test?.items.length ?? 0).fill(null),
  )
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [saved, setSaved] = useState(false)
  const [shareTargets, setShareTargets] = useState<ShareResult[] | null>(null)
  const [pdfBusy, setPdfBusy] = useState(false)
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
  const summary = test ? summaries[test.id] : undefined
  const official = test ? officialLinks[test.id] : undefined
  const guide = test && (test.id === 'nss' || test.id === 'nss9') ? nssGuide : undefined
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

  const infoOnly = test.items.length === 0
  const referenceOnly = infoOnly && test.restricted === true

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
          {infoOnly && !test.restricted && <Badge variant="outline">{t('common.info')}</Badge>}
          {test.restricted && !test.publicAllowed && (
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
              {infoOnly ? t('home.referenceBadge') : t('test.localOnly')}
            </Badge>
          )}
          {!infoOnly && (
            <Badge variant="outline" className="gap-1">
              <Clock className="size-3" /> {time[test.id]}
            </Badge>
          )}
        </div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-3xl">{txt(test.name, lang)}</h1>
        {test.sub && <p className="mt-1 text-sm text-muted-foreground">{txt(test.sub, lang)}</p>}
      </header>

      {infoOnly ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {referenceOnly ? t('test.referenceTitle') : t('test.noScoring')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed">
            {referenceOnly && (
              <div className="rounded-lg border border-primary/25 bg-primary/5 p-3">
                <p>{t('test.notReproduced')}</p>
                {official && (
                  <div className="mt-3">
                    <h3 className="mb-1 text-xs font-semibold tracking-wide uppercase">{t('test.officialTitle')}</h3>
                    <p className="mb-2 text-xs text-muted-foreground">{t('test.officialHint')}</p>
                    <OfficialLinkList entry={official} lang={lang} />
                    {official.note && (
                      <p className="mt-2 text-xs text-muted-foreground">{txt(official.note, lang)}</p>
                    )}
                  </div>
                )}
              </div>
            )}
            {summary && <Section title={t('test.summary')} body={summary.summary[lang]} />}
            <p>{txt(test.desc, lang)}</p>
            <Separator />
            <Section title={t('test.howItWorks')} body={txt(test.what, lang)} />
            <Section title={t('test.limits')} body={txt(test.limit, lang)} />
            {test.credit && <Section title={t('test.credits')} body={txt(test.credit, lang)} />}
            {summary && (
              <FurtherReading
                links={summary.links}
                lang={lang}
                title={t('test.furtherReading')}
                otherTitle={t('test.otherLinks')}
              />
            )}
            <Links links={test.links} title={t('test.links')} />
            <Section title={t('test.digitalized')} body={t('test.digitalizedBody')} />
          </CardContent>
        </Card>
      ) : (
        <>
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
                  {complete ? (
                    <Button size="sm" onClick={calculate}>
                      <ListChecks className="size-4" /> {t('test.calculate')}
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground">{t('test.needAll')}</span>
                  )}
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
            <div ref={resultRef} className="mt-8 scroll-mt-20">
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
        </>
      )}

      {!infoOnly && attempts.length > 0 && (
        <Card className="mt-6">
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

      {!infoOnly && (
        <Card className="mt-8">
          <CardContent className="space-y-4 pt-6 text-sm leading-relaxed">
            {guide && <SpectrumGuide guide={guide} lang={lang} />}
            {summary && <Section title={t('test.summary')} body={summary.summary[lang]} />}
            <Section title={t('test.about')} body={txt(test.desc, lang)} />
            <Section title={t('test.howItWorks')} body={txt(test.what, lang)} />
            <Section title={t('test.limits')} body={txt(test.limit, lang)} />
            {test.credit && <Section title={t('test.credits')} body={txt(test.credit, lang)} />}
            <Section title={t('test.digitalized')} body={t('test.digitalizedBody')} />
            {summary && (
              <FurtherReading
                links={summary.links}
                lang={lang}
                title={t('test.furtherReading')}
                otherTitle={t('test.otherLinks')}
              />
            )}
            <Links links={test.links} title={t('test.links')} />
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
    </div>
  )
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold tracking-wide text-foreground uppercase">{title}</h3>
      <p className="text-muted-foreground">{body}</p>
    </div>
  )
}

function OfficialLinkList({ entry, lang }: { entry: TestOfficialLinks; lang: Lang }) {
  const { t } = useApp()
  return (
    <ul className="space-y-2">
      {entry[lang].map(({ label, url, kind }) => (
        <li key={url} className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            <ExternalLink className="size-3.5 shrink-0" /> {label}
          </a>
          <Badge variant="outline" className="font-normal text-[10px]">
            {t(`official.kind.${kind}`)}
          </Badge>
        </li>
      ))}
    </ul>
  )
}

function LinkList({ links }: { links: LinkItem[] }) {
  return (
    <ul className="space-y-1">
      {links.map(({ label, url }) => (
        <li key={url}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
          >
            <ExternalLink className="size-3.5 shrink-0" /> {label}
          </a>
        </li>
      ))}
    </ul>
  )
}

function Links({ links, title }: { links: [string, string][]; title: string }) {
  if (!links.length) return null
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold tracking-wide uppercase">{title}</h3>
      <LinkList links={links.map(([label, url]) => ({ label, url }))} />
    </div>
  )
}

function FurtherReading({
  links,
  lang,
  title,
  otherTitle,
}: {
  links: { fr: LinkItem[]; en: LinkItem[] }
  lang: Lang
  title: string
  otherTitle: string
}) {
  const current = links[lang] ?? []
  const other = links[lang === 'fr' ? 'en' : 'fr'] ?? []
  if (!current.length && !other.length) return null
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold tracking-wide uppercase">{title}</h3>
      {current.length > 0 && <LinkList links={current} />}
      {other.length > 0 && (
        <details className="mt-2 text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none hover:text-foreground">{otherTitle}</summary>
          <div className="mt-1">
            <LinkList links={other} />
          </div>
        </details>
      )}
    </div>
  )
}

function SpectrumGuide({ guide, lang }: { guide: SpectrumGuide; lang: Lang }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <h3 className="text-sm font-semibold">{txt(guide.title, lang)}</h3>
      <p className="mt-1 text-muted-foreground">{txt(guide.intro, lang)}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {guide.types.map((type) => (
          <div key={type.code} className="rounded-md border bg-background p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{type.code}</Badge>
              <span className="text-xs text-muted-foreground">
                items {type.items} · {lang === 'fr' ? 'moy.' : 'mean'} {type.average}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium">{txt(type.name, lang)}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{txt(type.body, lang)}</p>
            <p className="mt-2 text-xs font-medium">{txt(type.threshold, lang)}</p>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <h4 className="text-xs font-semibold tracking-wide uppercase">
          {lang === 'fr' ? 'Les degrés du spectre (0–10)' : 'Spectrum degrees (0–10)'}
        </h4>
        <div className="mt-2 grid gap-2 sm:grid-cols-5">
          {guide.degrees.map((degree) => (
            <div key={degree.range} className="rounded-md border bg-background p-2 text-xs">
              <div className="font-semibold">
                {degree.range} · {txt(degree.label, lang)}
              </div>
              <div className="mt-1 text-muted-foreground">{txt(degree.body, lang)}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{txt(guide.note, lang)}</p>
      </div>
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
