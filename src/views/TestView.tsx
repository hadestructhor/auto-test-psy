import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, ListChecks, RotateCcw, Save } from 'lucide-react'
import { toast } from 'sonner'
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
  optionsForLang,
  testsById,
  time,
  txt,
} from '@/lib/data'
import { bandFor } from '@/lib/export'
import { computeScore, type ScoreResult } from '@/lib/scoring'
import { cn } from '@/lib/utils'

interface Props {
  testId: string
  onBack: () => void
}

export function TestView({ testId, onBack }: Props) {
  const { t, lang, activeProfile, addResult } = useApp()
  const test = testsById.get(testId)
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(test?.items.length ?? 0).fill(null),
  )
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [saved, setSaved] = useState(false)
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

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 mb-4 text-muted-foreground">
        <ArrowLeft className="size-4" /> {t('test.back')}
      </Button>

      <header className="mb-6">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{categoryName(test.cat, lang)}</Badge>
          {infoOnly && <Badge variant="outline">{t('common.info')}</Badge>}
          {!infoOnly && (
            <Badge variant="outline" className="gap-1">
              <Clock className="size-3" /> {time[test.id]}
            </Badge>
          )}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{txt(test.name, lang)}</h1>
        {test.sub && <p className="mt-1 text-sm text-muted-foreground">{txt(test.sub, lang)}</p>}
      </header>

      {infoOnly ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('test.noScoring')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed">
            <p>{txt(test.desc, lang)}</p>
            <Separator />
            <Section title={t('test.howItWorks')} body={txt(test.what, lang)} />
            <Section title={t('test.limits')} body={txt(test.limit, lang)} />
            <Links links={test.links} title={t('test.links')} />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="mb-6">
            <CardContent className="space-y-3 pt-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  <b className="text-foreground">{answered}</b> / {total} {t('test.answered')}
                </span>
                {complete ? (
                  <Button size="sm" onClick={calculate}>
                    <ListChecks className="size-4" /> {t('test.calculate')}
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">{t('test.needAll')}</span>
                )}
              </div>
              <Progress value={(100 * answered) / total} />
            </CardContent>
          </Card>

          <div className="space-y-4">
            {test.items.map((item, i) => {
              const opts = optionsForLang(test, i, lang)
              return (
                <Card key={i} id={`q-${i}`} className={cn(answers[i] !== null && 'border-muted-foreground/20')}>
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
                            onClick={() => choose(i, j)}
                            className={cn(
                              'flex w-full items-start gap-3 rounded-lg border p-3 text-left text-sm transition-colors hover:bg-muted/60',
                              checked && 'border-primary bg-primary/5 ring-1 ring-primary/30',
                            )}
                          >
                            <span
                              className={cn(
                                'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border',
                                checked && 'border-primary',
                              )}
                            >
                              {checked && <span className="size-2 rounded-full bg-primary" />}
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
          </div>

          <div className="mt-6 flex justify-center">
            <Button size="lg" onClick={calculate} disabled={!complete}>
              <ListChecks className="size-4" /> {t('test.calculate')}
            </Button>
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
                    <span className="text-xs text-muted-foreground">
                      {t('test.savedTo')} : <b>{activeProfile?.name}</b>
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}

      <Card className="mt-8">
        <CardContent className="space-y-4 pt-6 text-sm leading-relaxed">
          <Section title={t('test.about')} body={txt(test.desc, lang)} />
          <Section title={t('test.howItWorks')} body={txt(test.what, lang)} />
          <Section title={t('test.limits')} body={txt(test.limit, lang)} />
          <Links links={test.links} title={t('test.links')} />
        </CardContent>
      </Card>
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

function Links({ links, title }: { links: [string, string][]; title: string }) {
  if (!links.length) return null
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold tracking-wide uppercase">{title}</h3>
      <ul className="space-y-1">
        {links.map(([label, url]) => (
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
