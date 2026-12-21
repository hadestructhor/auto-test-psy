import { useEffect, useState } from 'react'
import { AppHeader, type ViewName } from '@/components/AppHeader'
import { Toaster } from '@/components/ui/sonner'
import { useApp } from '@/lib/app-context'
import { testsById } from '@/lib/data'
import { parseShareHash, type ShareRoute } from '@/lib/share-url'
import { AboutView } from '@/views/AboutView'
import { HomeView } from '@/views/HomeView'
import { ProfilesView } from '@/views/ProfilesView'
import { ResultsView } from '@/views/ResultsView'
import { SharedResultView } from '@/views/SharedResultView'
import { SheetView } from '@/views/SheetView'
import { TestView } from '@/views/TestView'

type View = { name: ViewName } | { name: 'test'; testId: string } | { name: 'sheet'; testId: string }

export default function App() {
  const { t, lang } = useApp()
  const [view, setView] = useState<View>({ name: 'home' })
  const [shareRoute, setShareRoute] = useState<ShareRoute | null>(() => parseShareHash(window.location.hash))

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (shareRoute) {
      document.title = `${t('shared.badge')} · ${t('appName')}`
      return
    }
    const titleKey =
      view.name === 'test' || view.name === 'sheet'
        ? 'nav.tests'
        : ({ home: 'nav.tests', results: 'nav.results', profiles: 'nav.profiles', about: 'nav.about' } as const)[
            view.name
          ]
    document.title = `${t(titleKey)} · ${t('appName')}`
  }, [view, shareRoute, lang, t])

  useEffect(() => {
    const onHash = () => setShareRoute(parseShareHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view, shareRoute])

  const clearShareHash = () => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    setShareRoute(null)
  }

  const navigate = (name: ViewName) => {
    clearShareHash()
    setView({ name })
  }
  const openSheet = (testId: string) => {
    clearShareHash()
    setView({ name: 'sheet', testId })
  }
  const openTest = (testId: string) => {
    clearShareHash()
    const test = testsById.get(testId)
    if (!test || test.items.length === 0) setView({ name: 'sheet', testId })
    else setView({ name: 'test', testId })
  }

  const headerView = view.name === 'test' || view.name === 'sheet' ? 'home' : view.name

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        {t('app.skipToContent')}
      </a>
      <AppHeader view={headerView} onNavigate={navigate} />
      <main id="main-content" className="flex-1">
        {shareRoute ? (
          <SharedResultView route={shareRoute} onLeave={() => navigate('home')} />
        ) : (
          <>
            {view.name === 'home' && (
              <HomeView
                onOpenTest={openTest}
                onOpenSheet={openSheet}
                onOpenResults={() => navigate('results')}
              />
            )}
            {view.name === 'sheet' && (
              <SheetView
                key={view.testId}
                testId={view.testId}
                onBack={() => navigate('home')}
                onStart={openTest}
              />
            )}
            {view.name === 'test' && (
              <TestView
                key={view.testId}
                testId={view.testId}
                onBack={() => navigate('home')}
                onOpenSheet={() => openSheet(view.testId)}
              />
            )}
            {view.name === 'results' && <ResultsView onOpenTest={openTest} />}
            {view.name === 'profiles' && <ProfilesView onOpenResults={() => navigate('results')} />}
            {view.name === 'about' && <AboutView />}
          </>
        )}
      </main>
      <footer className="border-t py-5 pb-24 md:pb-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground sm:text-left">
          <p>{t('footer.notice')}</p>
        </div>
      </footer>
      <Toaster richColors position="bottom-right" />
    </div>
  )
}
