import React from 'react';
import { Home, ShoppingBag, User, Shield, LogOut } from 'lucide-react';
import { AppPage, SiteSettings } from '../types';
import { BrandMark } from './BrandMark';

interface NavbarProps {
  settings: SiteSettings;
  activePage: AppPage;
  isAdmin: boolean;
  onNavigate: (page: AppPage) => void;
  onSignOut: () => void;
}

export function Navbar({
  settings,
  activePage,
  isAdmin,
  onNavigate,
  onSignOut,
}: NavbarProps) {
  const navItems: { id: AppPage; label: string; mobileLabel: string; icon: React.ReactNode }[] = [
    {
      id: 'services',
      label: 'Service',
      mobileLabel: 'Service',
      icon: <Home className="w-5 h-5" />,
    },
    {
      id: 'orders',
      label: 'My Orders',
      mobileLabel: 'Orders',
      icon: <ShoppingBag className="w-5 h-5" />,
    },
    {
      id: 'profile',
      label: 'Profile',
      mobileLabel: 'Profile',
      icon: <User className="w-5 h-5" />,
    },
  ];

  if (isAdmin) {
    navItems.push({
      id: 'admin',
      label: 'Admin Panel',
      mobileLabel: 'Admin',
      icon: <Shield className="w-5 h-5" />,
    });
  }

  return (
    <>
      {/* Top Bar: strict 3-zone contract on desktop, 300px-safe compact bar on mobile */}
      <header className="sticky top-0 z-30 glass-surface border-b border-neutral-200/80">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-13 md:h-16 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="flex items-center gap-2 sm:gap-2.5 text-left whitespace-nowrap shrink-0 min-w-0 max-w-[210px] sm:max-w-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 rounded-xl"
          >
            <BrandMark className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-neutral-950 truncate">
              {settings.websiteName}
            </span>
          </button>

          {/* Zone 2: Clean Typography Navigation Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {navItems.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-red-600'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-red-600 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="min-h-[38px] min-w-[38px] sm:min-h-[40px] px-2.5 sm:px-4 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 active:scale-[0.98] text-xs font-medium text-neutral-900 flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Thumb-Zone Bottom Navigation Bar (Solid Color, 300px+ safe) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-neutral-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div
          className={`grid h-16 items-center ${
            navItems.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          {navItems.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[44px] px-1 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-red-600' : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
