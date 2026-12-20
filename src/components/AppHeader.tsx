import { Brain, ChevronDown, Info, ListChecks, UserPlus, Users, FlaskConical } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useApp } from '@/lib/app-context'
import type { Lang } from '@/lib/types'
import { cn } from '@/lib/utils'

export type ViewName = 'home' | 'results' | 'profiles' | 'about'

interface Props {
  view: ViewName
  onNavigate: (view: ViewName) => void
}

export function AppHeader({ view, onNavigate }: Props) {
  const { t, lang, setLang, profiles, activeProfile, setActiveProfile } = useApp()

  const nav: { id: ViewName; label: string; icon: typeof Brain }[] = [
    { id: 'home', label: t('nav.tests'), icon: FlaskConical },
    { id: 'results', label: t('nav.results'), icon: ListChecks },
    { id: 'profiles', label: t('nav.profiles'), icon: Users },
    { id: 'about', label: t('nav.about'), icon: Info },
  ]

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex shrink-0 items-center gap-2 rounded-lg font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            aria-label={t('appName')}
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Brain className="size-5" />
            </span>
            <span className="hidden text-[15px] lg:inline">{t('appName')}</span>
          </button>

          <nav aria-label={t('nav.main')} className="hidden items-center gap-0.5 md:flex">
            {nav.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                type="button"
                variant={view === id ? 'secondary' : 'ghost'}
                size="sm"
                className={cn('gap-1.5', view === id && 'font-semibold')}
                onClick={() => onNavigate(id)}
                aria-label={label}
                aria-current={view === id ? 'page' : undefined}
              >
                <Icon className="size-4" />
                <span className="hidden md:inline">{label}</span>
              </Button>
            ))}
          </nav>

          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1.5 sm:flex-none sm:gap-2">
            <Select value={activeProfile?.id ?? ''} onValueChange={setActiveProfile}>
              <SelectTrigger
                className="h-10 min-w-0 flex-1 sm:h-9 sm:w-[170px] sm:flex-none"
                aria-label={t('profile.active')}
              >
                <Users className="size-4 shrink-0 text-muted-foreground" />
                <SelectValue placeholder={t('profile.active')} />
              </SelectTrigger>
              <SelectContent>
                {profiles.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              className="hidden size-9 sm:inline-flex"
              onClick={() => onNavigate('profiles')}
              aria-label={t('profile.manage')}
              title={t('profile.manage')}
            >
              <UserPlus className="size-4" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-10 gap-1 px-2.5 text-xs sm:h-9" aria-label={lang === 'fr' ? 'Changer de langue' : 'Change language'}>
                  {lang.toUpperCase()}
                  <ChevronDown className="size-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Langue / Language</DropdownMenuLabel>
                {(['fr', 'en'] as Lang[]).map((l) => (
                  <DropdownMenuItem key={l} onClick={() => setLang(l)}>
                    {l === 'fr' ? 'Français' : 'English'}
                    {lang === l && <Badge variant="secondary" className="ml-auto">✓</Badge>}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_-8px_rgba(0,0,0,0.18)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
          {nav.map(({ id, label, icon: Icon }) => {
            const active = view === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                  active ? 'text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                    active && 'bg-primary/10',
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <span className="leading-none">{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}
