import { BookOpen, CheckCircle2, Clock, ExternalLink, FileText, ListChecks, Play } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { categoryName, txt, time } from '@/lib/data'
import { useApp } from '@/lib/app-context'
import { externalActionFor } from '@/lib/test-links'
import type { Test } from '@/lib/types'

interface Props {
  test: Test
  done: boolean
  onStart: () => void
  onOpenSheet: () => void
}

export function TestCard({ test, done, onStart, onOpenSheet }: Props) {
  const { t, lang } = useApp()
  const isInfo = test.items.length === 0
  const name = txt(test.name, lang)
  const external = isInfo ? externalActionFor(test, lang) : null
  const referenceOnly = isInfo && test.restricted && !test.publicAllowed

  return (
    <Card className="group h-full rounded-2xl shadow-sm ring-foreground/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <CardHeader className="gap-2 pb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary" className="font-normal">
            {categoryName(test.cat, lang)}
          </Badge>
          {done && (
            <Badge variant="outline" className="gap-1 border-emerald-200 bg-emerald-50 font-normal text-emerald-700">
              <CheckCircle2 className="size-3" /> {t('home.doneBadge')}
            </Badge>
          )}
          {isInfo && !test.restricted && <Badge variant="outline" className="font-normal">{t('common.info')}</Badge>}
          {test.restricted && !test.publicAllowed && (
            <Badge variant="outline" className="border-amber-300 bg-amber-50 font-normal text-amber-800">
              {isInfo ? t('home.referenceBadge') : t('test.localOnly')}
            </Badge>
          )}
        </div>
        <CardTitle className="text-base leading-snug font-semibold">{name}</CardTitle>
        <CardDescription className="line-clamp-2 leading-relaxed">{txt(test.desc, lang)}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pb-3 text-xs text-muted-foreground">
        {isInfo ? (
          <span className="inline-flex items-center gap-1">
            <FileText className="size-3.5" />
            {t('home.infoMeta')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <ListChecks className="size-3.5" />
            {test.items.length} {t('home.items')}
          </span>
        )}
        {time[test.id] && (
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" />
            {time[test.id]}
          </span>
        )}
      </CardContent>
      <CardFooter className="grid grid-cols-2 gap-2 border-t bg-muted/30 pt-3">
        <Button
          type="button"
          variant={isInfo && !referenceOnly ? 'default' : 'outline'}
          className="h-10 w-full rounded-xl px-2.5 text-sm font-medium"
          onClick={onOpenSheet}
          aria-label={`${t('home.sheet')} — ${name}`}
        >
          <BookOpen className="size-4" /> {t('home.sheet')}
        </Button>

        {isInfo ? (
          external ? (
            <Button
              asChild
              variant={referenceOnly ? 'default' : 'outline'}
              className="h-10 w-full rounded-xl px-2.5 text-sm font-medium"
            >
              <a
                href={external.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${external.kind === 'official' ? t('home.onlineTest') : t('home.resource')} — ${name}`}
              >
                <ExternalLink className="size-4" />
                {external.kind === 'official' ? t('home.onlineTest') : t('home.resource')}
              </a>
            </Button>
          ) : (
            <Button variant="outline" className="h-10 w-full rounded-xl" disabled>
              {t('home.resource')}
            </Button>
          )
        ) : (
          <Button
            type="button"
            className="h-10 w-full rounded-xl px-2.5 text-sm font-medium"
            onClick={onStart}
            aria-label={`${t('home.takeTest')} — ${name}`}
          >
            <Play className="size-4" /> {t('home.takeTest')}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
