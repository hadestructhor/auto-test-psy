import { useMemo, useState } from 'react'
import {
  Check,
  ChevronDown,
  Download,
  Eye,
  Printer,
  Search,
  Share2,
  Trash2,
} from 'lucide-react'
import { ShareDialog } from '@/components/ShareDialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { useApp } from '@/lib/app-context'
import { categories, categoryName, itemText, optionsForLang, tests, testsById, txt } from '@/lib/data'
import {
  exportAnswersCsv,
  exportAnswersJson,
  exportCatalogCsv,
  exportCatalogJson,
  exportResultsCsv,
  exportResultsJson,
} from '@/lib/export'
import { groupHistory } from '@/lib/history'
import type { ShareResult } from '@/lib/share-codec'
import type { SavedResult } from '@/lib/types'

export function ResultsView({ onOpenTest }: { onOpenTest: (id: string) => void }) {
  const { t, lang, results, profiles, deleteResult, deleteResults } = useApp()
  const [profileFilter, setProfileFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [testFilter, setTestFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [detail, setDetail] = useState<SavedResult | null>(null)
  const [toDelete, setToDelete] = useState<SavedResult | null>(null)
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false)
  const [selectedByTest, setSelectedByTest] = useState<Record<string, string>>({})
  const [shareTargets, setShareTargets] = useState<ShareResult[] | null>(null)

  const profileName = (id: string) => profiles.find((p) => p.id === id)?.name ?? '?'

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return results.filter((r) => {
      if (profileFilter !== 'all' && r.profileId !== profileFilter) return false
      const test = testsById.get(r.testId)
      if (categoryFilter !== 'all' && test?.cat !== categoryFilter) return false
      if (testFilter !== 'all' && r.testId !== testFilter) return false
      if (!q) return true
      const hay = [test ? txt(test.name, lang) : r.testId, r.bandLabelFr, r.bandLabelEn, profileName(r.profileId)]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [results, profileFilter, categoryFilter, testFilter, search, lang, profiles])

  const groups = useMemo(() => groupHistory(filtered), [filtered])

  const usedCategories = useMemo(() => {
    const used = new Set(results.map((r) => testsById.get(r.testId)?.cat).filter(Boolean))
    return categories.filter((c) => used.has(c.id))
  }, [results])

  const usedTests = useMemo(() => {
    const used = new Set(results.map((r) => r.testId))
    return tests.filter((x) => used.has(x.id))
  }, [results])

  const hasFilters = profileFilter !== 'all' || categoryFilter !== 'all' || testFilter !== 'all' || search !== ''
  const reset = () => {
    setProfileFilter('all')
    setCategoryFilter('all')
    setTestFilter('all')
    setSearch('')
  }

  const fmtDate = (d: string) =>
    new Date(d).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' })

  const selectedFor = (group: { testId: string; attempts: SavedResult[] }) => {
    const wanted = selectedByTest[group.testId]
    return group.attempts.find((a) => a.id === wanted) ?? group.attempts[0]
  }

  const selectedResults: ShareResult[] = groups.map((g) => {
    const r = selectedFor(g)
    return { testId: r.testId, score: r.score, date: r.date }
  })

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('results.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('results.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={!filtered.length}
            onClick={() => setShareTargets(selectedResults)}
          >
            <Share2 className="size-4" /> {t('results.share')}
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" /> {t('results.exportPrint')}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Download className="size-4" /> {t('results.export')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>{t('nav.tests')}</DropdownMenuLabel>
              <DropdownMenuItem onClick={exportCatalogJson}>{t('results.exportCatalog')}</DropdownMenuItem>
              <DropdownMenuItem onClick={exportCatalogCsv}>{t('results.exportCatalogCsv')}</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>{t('nav.results')} ({filtered.length})</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => exportResultsJson(filtered, profileName)}>
                {t('results.exportResults')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportResultsCsv(filtered, profileName)}>
                {t('results.exportResultsCsv')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>{t('test.answers')}</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => exportAnswersJson(filtered, profileName)}>
                {t('results.exportAnswers')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportAnswersCsv(filtered, profileName)}>
                {t('results.exportAnswersCsv')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Card className="mb-5">
        <CardContent className="grid gap-2 pt-6 sm:grid-cols-2 lg:grid-cols-5">
          <Select value={profileFilter} onValueChange={setProfileFilter}>
            <SelectTrigger aria-label={t('results.filterProfile')}>
              <SelectValue placeholder={t('results.filterProfile')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('results.filterProfile')} · {t('results.all')}</SelectItem>
              {profiles.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger aria-label={t('results.filterCategory')}>
              <SelectValue placeholder={t('results.filterCategory')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('results.filterCategory')} · {t('results.all')}</SelectItem>
              {usedCategories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{lang === 'fr' ? c.fr : c.en}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={testFilter} onValueChange={setTestFilter}>
            <SelectTrigger aria-label={t('results.filterTest')}>
              <SelectValue placeholder={t('results.filterTest')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('results.filterTest')} · {t('results.all')}</SelectItem>
              {usedTests.map((x) => (
                <SelectItem key={x.id} value={x.id}>{txt(x.name, lang)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('results.search')}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <b className="text-foreground">{filtered.length}</b> {t('results.count')}
        <span className="text-xs">· {groups.length} {t('results.tests')}</span>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={reset} className="h-7 text-xs">
            {t('common.clear')}
          </Button>
        )}
        {filtered.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-7 text-xs text-destructive hover:text-destructive"
            onClick={() => setConfirmDeleteAll(true)}
          >
            <Trash2 className="size-3.5" /> {t('results.deleteAll')}
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">{t('results.empty')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('results.emptyHint')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((group, groupIndex) => {
            const test = testsById.get(group.testId)
            const latest = group.attempts[0]
            const selected = selectedFor(group)
            const latestBand = lang === 'fr' ? latest.bandLabelFr : latest.bandLabelEn
            return (
              <details
                key={group.testId}
                open={groupIndex === 0}
                className="group rounded-xl border bg-card shadow-sm"
              >
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{test ? txt(test.name, lang) : group.testId}</span>
                      {test && (
                        <Badge variant="secondary" className="font-normal">
                          {categoryName(test.cat, lang)}
                        </Badge>
                      )}
                      <Badge variant="outline" className="font-normal">
                        {group.attempts.length} {t('results.attempts')}
                      </Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{t('history.latest')} : {fmtDate(latest.date)}</span>
                      <span className="text-foreground">
                        <b>{latest.score}</b> / {latest.max}
                      </span>
                      <span>{latestBand}</span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault()
                      setShareTargets([{ testId: selected.testId, score: selected.score, date: selected.date }])
                    }}
                  >
                    <Share2 className="size-3.5" /> {t('share.shareLatest')}
                  </Button>
                </summary>

                <Separator />
                <div className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{t('history.hint')}</span>
                    <span>{t('history.selectHint')}</span>
                  </div>
                  {group.attempts.map((attempt, index) => {
                    const isSelected = selected.id === attempt.id
                    return (
                      <div
                        key={attempt.id}
                        className={`rounded-lg border p-3 transition-colors ${
                          isSelected ? 'border-primary/50 bg-primary/5' : 'bg-background'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant={isSelected ? 'default' : 'outline'}
                            size="sm"
                            className="h-7 gap-1 px-2 text-xs"
                            onClick={() =>
                              setSelectedByTest((prev) => ({ ...prev, [group.testId]: attempt.id }))
                            }
                            aria-label={t('history.selectForShare')}
                          >
                            {isSelected && <Check className="size-3.5" />}
                            {isSelected ? t('history.selected') : t('history.select')}
                          </Button>
                          <Badge variant="outline" className="font-mono text-xs">
                            <b>{attempt.score}</b> / {attempt.max}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {lang === 'fr' ? attempt.bandLabelFr : attempt.bandLabelEn}
                          </span>
                          {index === 0 && (
                            <Badge variant="secondary" className="font-normal">
                              {t('history.latest')}
                            </Badge>
                          )}
                          <span className="ml-auto font-mono text-xs text-muted-foreground">
                            {fmtDate(attempt.date)}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>{profileName(attempt.profileId)}</span>
                          <div className="ml-auto flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => setDetail(attempt)}
                            >
                              <Eye className="size-3.5" /> {t('results.view')}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() =>
                                setShareTargets([
                                  { testId: attempt.testId, score: attempt.score, date: attempt.date },
                                ])
                              }
                            >
                              <Share2 className="size-3.5" /> {t('share.shareResult')}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                              onClick={() => setToDelete(attempt)}
                            >
                              <Trash2 className="size-3.5" /> {t('results.delete')}
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </details>
            )
          })}
        </div>
      )}

      <ShareDialog
        open={!!shareTargets}
        onOpenChange={(open) => {
          if (!open) setShareTargets(null)
        }}
        results={shareTargets ?? []}
      />

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>{testsById.get(detail.testId) ? txt(testsById.get(detail.testId)!.name, lang) : detail.testId}</DialogTitle>
                <DialogDescription>
                  {fmtDate(detail.date)} · {profileName(detail.profileId)} · <b>{detail.score}</b> / {detail.max} ·{' '}
                  {lang === 'fr' ? detail.bandLabelFr : detail.bandLabelEn}
                </DialogDescription>
              </DialogHeader>
              <Separator />
              <div className="space-y-3">
                {detail.answers.length === 0 && (
                  <p className="text-sm text-muted-foreground">{t('results.noAnswers')}</p>
                )}
                {detail.answers.map((choice, i) => {
                  const test = testsById.get(detail.testId)
                  if (!test) return null
                  const opts = optionsForLang(test, i, lang)
                  return (
                    <div key={i} className="text-sm">
                      <p className="font-medium">
                        <span className="mr-2 font-mono text-xs text-muted-foreground">{i + 1}.</span>
                        {itemText(test, i, lang)}
                      </p>
                      <p className="mt-0.5 pl-6 text-muted-foreground">{opts[choice] ?? t('results.noAnswer')}</p>
                    </div>
                  )
                })}
              </div>
              <Button variant="outline" onClick={() => { onOpenTest(detail.testId); setDetail(null) }}>
                {t('results.startTest')}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('results.delete')}</AlertDialogTitle>
            <AlertDialogDescription>{t('results.deleteConfirm')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => { if (toDelete) deleteResult(toDelete.id); setToDelete(null) }}
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDeleteAll} onOpenChange={setConfirmDeleteAll}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('results.deleteAll')}</AlertDialogTitle>
            <AlertDialogDescription>{t('results.deleteAllConfirm')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => { deleteResults(filtered.map((r) => r.id)); setConfirmDeleteAll(false) }}
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
