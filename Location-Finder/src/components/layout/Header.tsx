// src/components/layout/Header.tsx
import { MapIcon } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-slate-900 border-b border-slate-800">
      <div className="px-2 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <MapIcon className="h-8 w-8 text-blue-500" />
            <div>
              <h1 className="text-xl font-bold text-white">Location Finder</h1>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-sm text-slate-400">v1.2.0</span>
          </div>
        </div>
      </div>
    </header>
  );
}