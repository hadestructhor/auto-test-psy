import { ArrowLeft, Clock, ExternalLink, Play } from 'lucide-react'
import { TestSheetContent } from '@/components/TestSheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useApp } from '@/lib/app-context'
import { categoryName, testsById, time, txt } from '@/lib/data'
import { externalActionFor } from '@/lib/test-links'

interface Props {
  testId: string
  onBack: () => void
  onStart: (testId: string) => void
}

export function SheetView({ testId, onBack, onStart }: Props) {
  const { t, lang } = useApp()
  const test = testsById.get(testId)

  if (!test) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="size-4" /> {t('test.back')}
        </Button>
        <p className="mt-6 text-muted-foreground">{lang === 'fr' ? 'Test introuvable.' : 'Test not found.'}</p>
      </div>
    )
  }

  const isInfo = test.items.length === 0
  const canTake = !isInfo
  const external = externalActionFor(test, lang)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-8 sm:pt-6">
      <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 mb-2 text-muted-foreground">
        <ArrowLeft className="size-4" /> {t('test.back')}
      </Button>

      <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{categoryName(test.cat, lang)}</Badge>
            {isInfo && !test.restricted && <Badge variant="outline">{t('home.infoMeta')}</Badge>}
            {test.restricted && !test.publicAllowed && (
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                {isInfo ? t('home.referenceBadge') : t('test.localOnly')}
              </Badge>
            )}
            {!isInfo && time[test.id] && (
              <Badge variant="outline" className="gap-1">
                <Clock className="size-3" /> {time[test.id]}
              </Badge>
            )}
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-3xl">{txt(test.name, lang)}</h1>
          {test.sub && <p className="mt-1 text-sm text-muted-foreground">{txt(test.sub, lang)}</p>}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {canTake ? (
            <Button
              className="h-10 w-full sm:h-9 sm:w-auto"
              onClick={() => onStart(test.id)}
              aria-label={`${t('home.takeTest')} — ${txt(test.name, lang)}`}
            >
              <Play className="size-4" /> {t('home.takeTest')}
            </Button>
          ) : external ? (
            <Button asChild className="h-10 w-full sm:h-9 sm:w-auto">
              <a href={external.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" />
                {external.kind === 'official' ? t('home.onlineTest') : t('home.resource')}
              </a>
            </Button>
          ) : null}
        </div>
      </header>

      <Card className="rounded-2xl shadow-sm">
        <CardContent className="space-y-4 pt-6">
          <TestSheetContent test={test} lang={lang} />
        </CardContent>
      </Card>
    </div>
  )
}
