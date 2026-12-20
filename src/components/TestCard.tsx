import { ArrowRight, CheckCircle2, Clock, FileText, ListChecks } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { categoryName, txt, time } from '@/lib/data'
import { useApp } from '@/lib/app-context'
import type { Test } from '@/lib/types'

interface Props {
  test: Test
  done: boolean
  onStart: () => void
}

export function TestCard({ test, done, onStart }: Props) {
  const { t, lang } = useApp()
  const isInfo = test.items.length === 0
  const name = txt(test.name, lang)
  return (
    <Card className="group h-full rounded-2xl shadow-sm ring-foreground/8 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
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
      <CardFooter className="border-t bg-muted/30 pt-3">
        <Button
          type="button"
          variant={done ? 'outline' : 'default'}
          className="h-10 w-full rounded-xl font-medium"
          onClick={onStart}
          aria-label={`${isInfo ? t('home.read') : t('home.start')} — ${name}`}
        >
          {isInfo ? t('home.read') : t('home.start')}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </CardFooter>
    </Card>
  )
}
