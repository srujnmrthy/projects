'use client'

import Link from 'next/link'
import { Map } from 'lucide-react'
import { usePathname } from 'next/navigation'

export function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="bg-slate-900 border-b border-slate-800 mb-2">
      <div className="px-2">
        <div className="flex space-x-6">
          <Link
            href="/Location-finder"
            className={`flex items-center space-x-2 py-3 border-b-2 transition-colors ${
              pathname?.includes('Location-finder') || pathname === '/'
                ? 'border-blue-500 text-blue-500' 
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Map className="h-5 w-5" />
            <span>GPS Tracking</span>
          </Link>
        </div>
      </div>
    </nav>
  )
}