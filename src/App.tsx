import { useEffect, useState } from 'react'
import { AppHeader, type ViewName } from '@/components/AppHeader'
import { Toaster } from '@/components/ui/sonner'
import { useApp } from '@/lib/app-context'
import { AboutView } from '@/views/AboutView'
import { HomeView } from '@/views/HomeView'
import { ProfilesView } from '@/views/ProfilesView'
import { ResultsView } from '@/views/ResultsView'
import { TestView } from '@/views/TestView'

type View = { name: ViewName } | { name: 'test'; testId: string }

export default function App() {
  const { t } = useApp()
  const [view, setView] = useState<View>({ name: 'home' })

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view])

  const navigate = (name: ViewName) => setView({ name })
  const openTest = (testId: string) => setView({ name: 'test', testId })

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <AppHeader view={view.name === 'test' ? 'home' : view.name} onNavigate={navigate} />
      <main className="flex-1">
        {view.name === 'home' && <HomeView onOpenTest={openTest} />}
        {view.name === 'test' && (
          <TestView key={view.testId} testId={view.testId} onBack={() => navigate('home')} />
        )}
        {view.name === 'results' && <ResultsView onOpenTest={openTest} />}
        {view.name === 'profiles' && <ProfilesView />}
        {view.name === 'about' && <AboutView />}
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
