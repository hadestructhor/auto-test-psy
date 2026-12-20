import { useMemo, useState } from 'react'
import { AlertTriangle, Info, Search } from 'lucide-react'
import { TestCard } from '@/components/TestCard'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApp } from '@/lib/app-context'
import { categories, categoryName, summaries, tests, txt, ui } from '@/lib/data'

type Status = 'all' | 'done' | 'todo'

interface Props {
  onOpenTest: (id: string) => void
}

export function HomeView({ onOpenTest }: Props) {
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

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <section className="mb-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('home.title')}</h1>
        <p className="mt-2 text-muted-foreground">{t('home.subtitle')}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{tests.length} tests</Badge>
          <Badge variant="outline">{categories.length} {lang === 'fr' ? 'thèmes' : 'themes'}</Badge>
          <Badge variant="outline">
            {results.filter((r) => r.profileId === activeProfileId).length} {t('results.count')}
          </Badge>
        </div>
      </section>

      <div className="mb-6 grid gap-3">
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

      <div className="mb-4 flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('home.searchPlaceholder')}
            className="pl-9"
            aria-label={t('home.searchPlaceholder')}
          />
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          <button
            onClick={() => setCategory('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors ${
              category === 'all' ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
            }`}
          >
            {t('home.all')}
          </button>
          {usedCategories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id === category ? 'all' : c.id)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors ${
                category === c.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
              }`}
            >
              {lang === 'fr' ? c.fr : c.en}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
            <TabsList>
              <TabsTrigger value="all">{t('home.all')}</TabsTrigger>
              <TabsTrigger value="todo">{t('home.todo')}</TabsTrigger>
              <TabsTrigger value="done">{t('home.done')}</TabsTrigger>
            </TabsList>
          </Tabs>
          <span className="text-xs text-muted-foreground">
            {filtered.length} {t('home.showing')}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t('home.noResults')}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((test) => (
            <TestCard
              key={test.id}
              test={test}
              done={doneIds.has(test.id)}
              onStart={() => onOpenTest(test.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
