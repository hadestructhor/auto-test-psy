import { useEffect, useState } from 'react'
import { AppHeader, type ViewName } from '@/components/AppHeader'
import { Toaster } from '@/components/ui/sonner'
import { useApp } from '@/lib/app-context'
import { parseShareHash, type ShareRoute } from '@/lib/share-url'
import { AboutView } from '@/views/AboutView'
import { HomeView } from '@/views/HomeView'
import { ProfilesView } from '@/views/ProfilesView'
import { ResultsView } from '@/views/ResultsView'
import { SharedResultView } from '@/views/SharedResultView'
import { TestView } from '@/views/TestView'

type View = { name: ViewName } | { name: 'test'; testId: string }

export default function App() {
  const { t } = useApp()
  const [view, setView] = useState<View>({ name: 'home' })
  const [shareRoute, setShareRoute] = useState<ShareRoute | null>(() => parseShareHash(window.location.hash))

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
  const openTest = (testId: string) => {
    clearShareHash()
    setView({ name: 'test', testId })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <AppHeader view={view.name === 'test' ? 'home' : view.name} onNavigate={navigate} />
      <main className="flex-1">
        {shareRoute ? (
          <SharedResultView route={shareRoute} onLeave={() => navigate('home')} />
        ) : (
          <>
            {view.name === 'home' && <HomeView onOpenTest={openTest} />}
            {view.name === 'test' && (
              <TestView key={view.testId} testId={view.testId} onBack={() => navigate('home')} />
            )}
            {view.name === 'results' && <ResultsView onOpenTest={openTest} />}
            {view.name === 'profiles' && <ProfilesView />}
            {view.name === 'about' && <AboutView />}
          </>
        )}
      </main>
      <footer className="border-t py-6">
        <div className="mx-auto max-w-6xl px-4 text-xs text-muted-foreground">
          <p>{t('footer.notice')}</p>
        </div>
      </footer>
      <Toaster richColors position="bottom-right" />
    </div>
  )
}
