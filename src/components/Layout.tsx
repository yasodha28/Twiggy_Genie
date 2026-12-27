import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DIET_LABELS } from '../../shared/rules';

const PRIMARY_NAV = [
  { label: 'Discover', path: '/restaurants' },
  { label: 'Menu', path: '/menu' },
  { label: 'Genie', path: '/genie' },
  { label: 'Orders', path: '/orders' },
  { label: 'MCP', path: '/mcp-status' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { path, navigate, user, cart, toast, clearToast, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (target: string) =>
    target === '/' ? path === '/' : path === target || path.startsWith(`${target}/`);

  const showWorkspaceBar =
    user &&
    path !== '/' &&
    path !== '/auth';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F5] text-[#141A18]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#F7F8F5]/95 backdrop-blur-sm border-b border-[#DCE2DD]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate('/');
            }}
            className="font-display text-xl font-semibold tracking-tight text-[#141A18] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] rounded"
          >
            Twiggy Genie
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 border-b ${
                  isActive(item.path)
                    ? 'text-[#141A18] border-[#1B4D3E]'
                    : 'text-[#4D5853] border-transparent hover:text-[#141A18] hover:border-[#C5CEC7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => navigate('/cart')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={`Open cart with ${cart.itemCount} items`}
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="tabular-nums">Cart ({cart.itemCount})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/auth')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#DCE2DD] text-[#141A18] cursor-pointer"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#DCE2DD] bg-white px-4 py-3 space-y-1"
          >
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(item.path);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  isActive(item.path)
                    ? 'bg-[#EFF2EE] text-[#141A18]'
                    : 'text-[#4D5853] hover:bg-[#F7F8F5]'
                }`}
              >
                {item.label}
              </button>
            ))}
            {user && (
              <div className="pt-2 mt-2 border-t border-[#DCE2DD] space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/dashboard');
                  }}
                  className="block w-full text-left px-3 py-2.5 text-sm text-[#4D5853] hover:bg-[#F7F8F5] rounded-md"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/profile');
                  }}
                  className="block w-full text-left px-3 py-2.5 text-sm text-[#4D5853] hover:bg-[#F7F8F5] rounded-md"
                >
                  Profile & Preferences
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/track');
                  }}
                  className="block w-full text-left px-3 py-2.5 text-sm text-[#4D5853] hover:bg-[#F7F8F5] rounded-md"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout();
                  }}
                  className="block w-full text-left px-3 py-2.5 text-sm text-[#9F2A2A] hover:bg-[#FBF0F0] rounded-md"
                >
                  Sign Out
                </button>
              </div>
            )}
          </nav>
        )}
      </header>

      {/* Secondary authenticated workspace bar (below header, keeps top bar strictly 3-zone) */}
      {showWorkspaceBar && (
        <div className="border-b border-[#DCE2DD] bg-white">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#4D5853]">
              <span className="font-medium text-[#141A18]">{user.name}</span>
              <span aria-hidden="true">·</span>
              <span>{DIET_LABELS[user.diet]}</span>
              <span aria-hidden="true">·</span>
              <span>{user.city}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Budget ₹{user.budget}</span>
              {user.allergens.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#A65213]">Avoids {user.allergens.join(', ').replace(/_/g, ' ')}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-4 text-[#4D5853]">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className={`hover:text-[#141A18] whitespace-nowrap cursor-pointer ${path === '/dashboard' ? 'text-[#141A18] font-semibold' : ''}`}
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigate('/track')}
                className={`hover:text-[#141A18] whitespace-nowrap cursor-pointer ${path.startsWith('/track') ? 'text-[#141A18] font-semibold' : ''}`}
              >
                Track
              </button>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className={`hover:text-[#141A18] whitespace-nowrap cursor-pointer ${path === '/profile' ? 'text-[#141A18] font-semibold' : ''}`}
              >
                Preferences
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="text-[#9F2A2A] hover:underline whitespace-nowrap cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full">{children}</main>

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-md bg-[#141A18] text-white px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-4 text-sm"
        >
          <span>
            {toast.tone === 'error' ? 'Blocked · ' : toast.tone === 'success' ? 'Done · ' : ''}
            {toast.message}
          </span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Dismiss notification"
            className="text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Clean Footer */}
      <footer className="border-t border-[#DCE2DD] bg-white mt-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-semibold text-[#141A18]">Twiggy Genie</p>
            <p className="text-xs text-[#66736D] mt-1">
              Order food from any AI assistant using MCP. Synthetic demonstration dataset — not affiliated with any live delivery marketplace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#4D5853]">
            <button type="button" onClick={() => navigate('/restaurants')} className="hover:text-[#141A18] cursor-pointer">
              Restaurants
            </button>
            <button type="button" onClick={() => navigate('/genie')} className="hover:text-[#141A18] cursor-pointer">
              Genie Assistant
            </button>
            <button type="button" onClick={() => navigate('/mcp-status')} className="hover:text-[#141A18] cursor-pointer">
              MCP & Evals
            </button>
            <button type="button" onClick={() => navigate('/profile')} className="hover:text-[#141A18] cursor-pointer">
              Preferences
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
