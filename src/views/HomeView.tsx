import { useMemo, useState } from 'react'
import { AlertTriangle, Info, ListChecks, RotateCcw, Search, SearchX, ShieldCheck } from 'lucide-react'
import { TestCard } from '@/components/TestCard'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApp } from '@/lib/app-context'
import { categories, categoryName, summaries, tests, txt, ui } from '@/lib/data'
import { cn } from '@/lib/utils'

type Status = 'all' | 'done' | 'todo'

interface Props {
  onOpenTest: (id: string) => void
  onOpenSheet: (id: string) => void
  onOpenResults: () => void
}

export function HomeView({ onOpenTest, onOpenSheet, onOpenResults }: Props) {
  const { t, lang, results, activeProfileId } = useApp()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState<Status>('all')

  const doneIds = useMemo(
    () => new Set(results.filter((r) => r.profileId === activeProfileId).map((r) => r.testId)),
    [results, activeProfileId],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tests.filter((test) => {
      if (category !== 'all' && test.cat !== category) return false
      if (status === 'done' && !doneIds.has(test.id)) return false
      if (status === 'todo' && doneIds.has(test.id)) return false
      if (!q) return true
      const hay = [
        txt(test.name, lang),
        txt(test.sub, lang),
        txt(test.desc, lang),
        summaries[test.id]?.summary[lang] ?? '',
        test.id,
        categoryName(test.cat, lang),
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [search, category, status, doneIds, lang])

  const usedCategories = useMemo(() => {
    const used = new Set(tests.map((x) => x.cat))
    return categories.filter((c) => used.has(c.id))
  }, [])

  const activeProfileResults = useMemo(
    () => results.filter((r) => r.profileId === activeProfileId).length,
    [results, activeProfileId],
  )
  const hasFilters = search.trim() !== '' || category !== 'all' || status !== 'all'
  const reset = () => {
    setSearch('')
    setCategory('all')
    setStatus('all')
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4 pb-8 sm:pt-8">
      <section className="relative mb-4 overflow-hidden rounded-2xl border bg-card p-4 shadow-sm sm:mb-6 sm:p-7">
        <div className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-primary/5 px-2.5 py-1 text-[11px] font-medium text-primary sm:text-xs">
            <ShieldCheck className="size-3.5" /> {t('home.eyebrow')}
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight sm:text-4xl">{t('home.title')}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:mt-2 sm:text-base">{t('home.subtitle')}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:mt-4">
            <Badge variant="secondary" className="font-normal">{tests.length} tests</Badge>
            <Badge variant="secondary" className="font-normal">
              {categories.length} {lang === 'fr' ? 'thèmes' : 'themes'}
            </Badge>
            <Badge variant="secondary" className="font-normal">
              {activeProfileResults} {t('results.count')}
            </Badge>
            {activeProfileResults > 0 && (
              <Button variant="outline" size="sm" onClick={onOpenResults} className="ml-0 h-8 gap-1.5 rounded-full bg-background text-xs sm:ml-1">
                <ListChecks className="size-3.5" /> {t('home.viewResults')}
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="mb-4 grid gap-2.5 sm:mb-6 sm:gap-3">
        <Alert className="rounded-xl bg-card p-2.5 sm:p-4">
          <Info className="size-4" />
          <AlertTitle className="text-xs sm:text-sm">{t('test.disclaimer')}</AlertTitle>
          <AlertDescription className="text-xs leading-relaxed sm:text-sm">{txt(ui.disclaimer, lang)}</AlertDescription>
        </Alert>
        <Alert className="rounded-xl border-destructive/30 bg-destructive/5 p-2.5 text-destructive sm:p-4 [&>svg]:text-destructive">
          <AlertTriangle className="size-4" />
          <AlertDescription className="text-xs leading-relaxed text-destructive sm:text-sm">{txt(ui.crisis, lang)}</AlertDescription>
        </Alert>
      </div>

      <div className="mb-4 space-y-2.5 rounded-2xl border bg-card p-3 shadow-sm sm:mb-6 sm:space-y-3 sm:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('home.searchPlaceholder')}
              className="h-11 pl-9 sm:h-10"
              aria-label={t('home.searchPlaceholder')}
            />
          </div>
          <Tabs value={status} onValueChange={(v) => setStatus(v as Status)} className="w-full md:w-auto">
            <TabsList className="grid h-11 w-full grid-cols-3 md:flex md:h-10 md:w-auto">
              <TabsTrigger value="all" className="h-9 md:h-8">{t('home.all')}</TabsTrigger>
              <TabsTrigger value="todo" className="h-9 md:h-8">{t('home.todo')}</TabsTrigger>
              <TabsTrigger value="done" className="h-9 md:h-8">{t('home.done')}</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar"
          role="group"
          aria-label={lang === 'fr' ? 'Filtrer par thème' : 'Filter by theme'}
        >
          <button
            type="button"
            onClick={() => setCategory('all')}
            aria-pressed={category === 'all'}
            className={cn(
              'inline-flex min-h-9 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:text-sm',
              category === 'all'
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'bg-background hover:bg-muted',
            )}
          >
            {t('home.all')}
          </button>
          {usedCategories.map((c) => {
            const active = category === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(active ? 'all' : c.id)}
                aria-pressed={active}
                className={cn(
                  'inline-flex min-h-9 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:text-sm',
                  active
                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                    : 'bg-background hover:bg-muted',
                )}
              >
                {lang === 'fr' ? c.fr : c.en}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            <b className="text-foreground">{filtered.length}</b> {t('home.showing')}
          </span>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={reset} className="h-8 gap-1 text-xs">
              <RotateCcw className="size-3.5" /> {t('common.clear')}
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card/60 p-10 text-center">
          <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <SearchX className="size-5" />
          </span>
          <p className="text-sm font-medium">{t('home.noResults')}</p>
          <Button variant="outline" size="sm" onClick={reset} className="mt-4">
            <RotateCcw className="size-3.5" /> {t('common.clear')}
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {filtered.map((test) => (
            <TestCard
              key={test.id}
              test={test}
              done={doneIds.has(test.id)}
              onStart={() => onOpenTest(test.id)}
              onOpenSheet={() => onOpenSheet(test.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
