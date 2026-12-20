import { CheckCircle2, Clock, ListChecks } from 'lucide-react'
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
  return (
    <Card className="group flex flex-col transition-shadow hover:shadow-md">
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
        <CardTitle className="text-base leading-snug">{txt(test.name, lang)}</CardTitle>
        <CardDescription className="line-clamp-2">{txt(test.desc, lang)}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto flex items-center gap-4 pb-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <ListChecks className="size-3.5" />
          {isInfo ? '—' : test.items.length} {t('home.items')}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" />
          {time[test.id] ?? ''}
        </span>
      </CardContent>
      <CardFooter className="pt-0">
        <Button variant={done ? 'outline' : 'default'} className="w-full" onClick={onStart}>
          {isInfo ? t('home.read') : t('home.start')} →
        </Button>
      </CardFooter>
    </Card>
  )
}
