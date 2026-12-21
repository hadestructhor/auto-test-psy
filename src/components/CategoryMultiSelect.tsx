import { useMemo, useState } from 'react'
import { ChevronDown, ListFilter, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useApp } from '@/lib/app-context'
import type { Category } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Props {
  categories: Category[]
  selected: string[]
  onChange: (ids: string[]) => void
  className?: string
  compactOnMobile?: boolean
}

export function CategoryMultiSelect({
  categories,
  selected,
  onChange,
  className,
  compactOnMobile = false,
}: Props) {
  const { t, lang } = useApp()
  const [open, setOpen] = useState(false)
  const selectedSet = useMemo(() => new Set(selected), [selected])

  const categoryName = (c: Category) => (lang === 'fr' ? c.fr : c.en)

  const ariaLabel =
    selected.length === 0
      ? t('filters.allCategories')
      : selected.length === 1
        ? (() => {
            const only = categories.find((c) => c.id === selected[0])
            return only ? categoryName(only) : t('filters.oneCategory')
          })()
        : `${selected.length} ${t('filters.categoriesSelectedShort')}`

  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={`${t('filters.categories')} — ${ariaLabel}`}
          className={cn('h-10 w-full justify-between gap-2 px-3 font-normal sm:h-9', className)}
        >
          <span className="flex min-w-0 items-center gap-2">
            <ListFilter className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">
              {selected.length === 0 ? (
                compactOnMobile ? (
                  <>
                    <span className="sm:hidden">{t('filters.allCategoriesShort')}</span>
                    <span className="hidden sm:inline">{t('filters.allCategories')}</span>
                  </>
                ) : (
                  t('filters.allCategories')
                )
              ) : selected.length === 1 ? (
                ariaLabel
              ) : (
                `${selected.length} ${t('filters.categoriesSelectedShort')}`
              )}
            </span>
          </span>
          <ChevronDown
            className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(22rem,calc(100vw-2rem))] p-0" aria-label={t('filters.categories')}>
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
          <span className="text-sm font-semibold">{t('filters.categories')}</span>
          {selected.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => onChange([])}
            >
              <X className="size-3.5" /> {t('filters.clearCategories')}
            </Button>
          )}
        </div>
        <div className="max-h-72 overflow-y-auto p-2">
          <div className="grid gap-1 sm:grid-cols-2">
            {categories.map((c) => {
              const checked = selectedSet.has(c.id)
              const id = `category-filter-${c.id}`
              return (
                <div
                  key={c.id}
                  className={cn(
                    'flex min-h-9 items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted',
                    checked && 'bg-primary/5',
                  )}
                >
                  <Checkbox
                    id={id}
                    checked={checked}
                    onCheckedChange={() => toggle(c.id)}
                    aria-label={categoryName(c)}
                  />
                  <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-sm leading-snug">
                    {categoryName(c)}
                  </label>
                </div>
              )
            })}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
          <span className="min-w-0 truncate">
            {selected.length > 0 ? `${selected.length} ${t('filters.categoriesSelected')}` : t('filters.allCategoriesHint')}
          </span>
          <Button type="button" size="sm" className="h-8 shrink-0" onClick={() => setOpen(false)}>
            {t('filters.done')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
