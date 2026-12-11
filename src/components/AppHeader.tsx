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
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 font-semibold tracking-tight"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Brain className="size-4.5" />
          </span>
          <span className="hidden sm:inline">{t('appName')}</span>
        </button>

        <nav className="flex items-center gap-1">
          {nav.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              variant={view === id ? 'secondary' : 'ghost'}
              size="sm"
              className={cn('gap-1.5', view === id && 'font-medium')}
              onClick={() => onNavigate(id)}
            >
              <Icon className="size-4" />
              <span className="hidden md:inline">{label}</span>
            </Button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Select value={activeProfile?.id ?? ''} onValueChange={setActiveProfile}>
            <SelectTrigger className="h-8 w-[130px] gap-1.5 text-xs sm:w-[170px]" aria-label={t('profile.active')}>
              <Users className="size-3.5 shrink-0 text-muted-foreground" />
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
            className="size-8"
            onClick={() => onNavigate('profiles')}
            aria-label={t('profile.manage')}
            title={t('profile.manage')}
          >
            <UserPlus className="size-4" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1 px-2 text-xs">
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
  )
}
