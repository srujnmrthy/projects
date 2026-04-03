import { Header } from '@/components/layout/Header'
import { Navigation } from './Navigation'

interface PageLayoutProps {
  children: React.ReactNode
}

export function PageLayout({ children }: PageLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-900 antialiased">
      <Header />
      <Navigation />
      <main className="px-4">
        {children}
      </main>
    </div>
  )
}