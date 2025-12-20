/**
 * App Layout Component
 *
 * Main application layout with sidebar and main content area.
 */

import { ReactNode } from 'react';
import { Zap } from 'lucide-react';

interface AppLayoutProps {
  sidebar?: ReactNode;
  children: ReactNode;
  rightPanel?: ReactNode;
}

export function AppLayout({ sidebar, children, rightPanel }: AppLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-100">SwayAI</h1>
            <span className="text-sm text-gray-500">MIDI Configuration Tool</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400">v0.1.0</span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        {sidebar && (
          <aside className="w-80 border-r border-gray-700 flex-shrink-0 overflow-y-auto">
            {sidebar}
          </aside>
        )}

        {/* Main content area */}
        <main className="flex-1 overflow-y-auto p-4">
          {children}
        </main>

        {/* Right panel */}
        {rightPanel && (
          <aside className="w-80 border-l border-gray-700 flex-shrink-0 overflow-y-auto">
            {rightPanel}
          </aside>
        )}
      </div>
    </div>
  );
}
