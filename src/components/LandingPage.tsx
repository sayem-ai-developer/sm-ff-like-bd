import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Clock,
  Headphones,
  LogIn,
  ShieldCheck,
  ThumbsUp,
  UserPlus,
  Wallet,
  Zap,
} from 'lucide-react';
import { FabItem, PackageItem, SiteSettings } from '../types';
import { formatCurrency } from '../lib/format';
import { PREVIEW_PACKAGES } from '../lib/db';
import { BrandMark } from './BrandMark';
import { FabSvgIcon } from './FloatingFabWidget';

interface LandingPageProps {
  settings: SiteSettings;
  packages: PackageItem[];
  fabItems: FabItem[];
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

function sanitizeSupportHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'https://t.me/' || trimmed === 'https://wa.me/') return '';
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function LandingPage({
  settings,
  packages,
  fabItems,
  onOpenLogin,
  onOpenRegister,
}: LandingPageProps) {
  const activePackages = packages.filter((pkg) => pkg.active);
  const displayPackages = (activePackages.length > 0 ? activePackages : PREVIEW_PACKAGES).slice(
    0,
    4
  );

  const configuredSupportLinks = fabItems.filter(
    (item) => item.visible && sanitizeSupportHref(item.url) !== ''
  );

  return (
    <div className="min-h-screen bg-white text-neutral-950 flex flex-col">
      {/* Top Bar: 3-zone structure, 300px mobile safe */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200/80">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-8">
          <a
            href="#top"
            className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 min-w-0 max-w-[165px] sm:max-w-none"
          >
            <BrandMark className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-neutral-950 truncate">
              {settings.websiteName}
            </span>
          </a>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600"
          >
            <a
              href="#about"
              className="hover:text-neutral-950 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <a
              href="#packages"
              className="hover:text-neutral-950 transition-colors whitespace-nowrap shrink-0"
            >
              Packages
            </a>
            <a
              href="#support"
              className="hover:text-neutral-950 transition-colors whitespace-nowrap shrink-0"
            >
              24h Support
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-900 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>Login</span>
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Register</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 space-y-14 sm:space-y-20 py-8 sm:py-14">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5 sm:space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wide text-red-600">
                {settings.websiteName} · {settings.websiteTagline}
              </p>
              <h1 className="font-display text-[1.9rem] sm:text-5xl font-extrabold tracking-tight text-neutral-950 leading-[1.12] text-balance">
                Automated Free Fire Likes, Delivered Straight to Your UID
              </h1>
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-2xl">
                Top up your wallet with bKash, Nagad, or Rocket, choose a like package, and submit
                your Free Fire Game UID. Every order updates in real time with transparent history
                and round-the-clock support.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenRegister}
                className="min-h-[48px] px-5 sm:px-6 rounded-2xl bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenLogin}
                className="min-h-[48px] px-5 sm:px-6 rounded-2xl border border-neutral-200 bg-white hover:bg-neutral-50 active:scale-[0.98] text-neutral-950 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4 text-red-600 shrink-0" />
                <span>Login to Account</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-neutral-200/80 max-w-lg">
              <div>
                <p className="font-display text-base sm:text-xl font-bold text-neutral-950 tabular-nums">
                  UID Only
                </p>
                <p className="text-[11px] sm:text-xs text-neutral-500">No password required</p>
              </div>
              <div>
                <p className="font-display text-base sm:text-xl font-bold text-neutral-950 tabular-nums">
                  7–30 Days
                </p>
                <p className="text-[11px] sm:text-xs text-neutral-500">Auto-complete cycles</p>
              </div>
              <div>
                <p className="font-display text-base sm:text-xl font-bold text-red-600 tabular-nums">
                  24 Hours
                </p>
                <p className="text-[11px] sm:text-xs text-neutral-500">Active support desk</p>
              </div>
            </div>
          </div>

          {/* Architectural Workflow Panel */}
          <div className="lg:col-span-5">
            <div className="h-full rounded-3xl bg-neutral-950 text-white p-5 sm:p-7 flex flex-col justify-between gap-6 border border-neutral-800 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-red-600/20 blur-3xl"
              />

              <div className="relative z-10 space-y-2">
                <p className="text-xs font-semibold text-red-400">How {settings.websiteName} Works</p>
                <h2 className="font-display text-lg sm:text-2xl font-bold leading-snug">
                  From Wallet Top-Up to Profile Likes in Minutes
                </h2>
              </div>

              <div className="relative z-10 space-y-4">
                {[
                  {
                    step: '01',
                    title: 'Sign in with Google',
                    desc: 'One-tap Google Login opens your personal wallet and order dashboard.',
                  },
                  {
                    step: '02',
                    title: 'Deposit Local Balance',
                    desc: 'Send via bKash, Nagad, or Rocket and submit your TrxID for verification.',
                  },
                  {
                    step: '03',
                    title: 'Submit Free Fire Game UID',
                    desc: 'Pick a package, enter your Game UID, and track Running & Completed orders.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="flex items-start gap-3.5 border-t border-white/10 pt-3.5 first:border-t-0 first:pt-0"
                  >
                    <span className="font-mono text-xs font-semibold text-red-400 pt-0.5 shrink-0">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{item.title}</p>
                      <p className="mt-0.5 text-xs text-neutral-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: WEBSITE DETAILS (BENTO ARCHITECTURE) */}
        <section id="about" className="space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-red-600">Platform Overview</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 text-balance">
              Built for Fast, Transparent Free Fire Like Orders
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Every step from wallet funding to order completion is tracked inside your account with
              clear records and zero hidden steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <article className="md:col-span-2 rounded-3xl border border-neutral-200/90 bg-white p-5 sm:p-7 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-2.5 text-red-600">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span className="text-xs font-semibold">01. Account-Safe UID Delivery</span>
              </div>
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-950">
                  Zero Account Credentials Needed
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  Orders only require your public Free Fire Game UID at checkout. Your gaming
                  account remains completely private while likes are processed under active tracking.
                </p>
              </div>
            </article>

            <article className="rounded-3xl border border-neutral-200/90 bg-neutral-50/70 p-5 sm:p-7 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-2.5 text-red-600">
                <Zap className="w-5 h-5 shrink-0" />
                <span className="text-xs font-semibold">02. Auto-Complete Timer</span>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-950">
                  Live Running & Complete Status
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  Each package displays its exact duration (7, 15, or 30 days) and transitions
                  automatically once finished.
                </p>
              </div>
            </article>

            <article className="rounded-3xl border border-neutral-200/90 bg-neutral-50/70 p-5 sm:p-7 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-2.5 text-red-600">
                <Wallet className="w-5 h-5 shrink-0" />
                <span className="text-xs font-semibold">03. Local Wallet Funding</span>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-950">
                  bKash, Nagad & Rocket
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  Add funds anytime using verified local payment numbers and track every TrxID in
                  your transaction history.
                </p>
              </div>
            </article>

            <article className="md:col-span-2 rounded-3xl border border-neutral-200/90 bg-white p-5 sm:p-7 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-2.5 text-red-600">
                <Clock className="w-5 h-5 shrink-0" />
                <span className="text-xs font-semibold">04. Full Audit History</span>
              </div>
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-950">
                  Complete Deposit & Order Ledger
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  View every deposit amount, payment method, TrxID, purchased package, and Game UID
                  with one-click copy tools inside your profile.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* SECTION 2: PACKAGES PREVIEW */}
        <section id="packages" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-red-600">Available Packages</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
                Choose Your Free Fire Like Package
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenLogin}
              className="text-xs sm:text-sm font-semibold text-red-600 hover:underline inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Sign in to view all packages</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {displayPackages.map((pkg, idx) => (
              <motion.article
                key={pkg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.04 }}
                className="rounded-3xl border border-neutral-200/90 bg-white p-5 sm:p-6 flex flex-col justify-between gap-5 hover:border-neutral-300 transition-colors min-w-0"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <h3 className="font-display text-base sm:text-lg font-bold text-neutral-950 leading-snug">
                        {pkg.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-neutral-500">
                        {pkg.unlimited ? 'Unlimited daily orders' : `Daily limit: ${pkg.limit}/day`}
                        {' · '}
                        {pkg.durationDays || 7} Days
                      </p>
                    </div>

                    <motion.span
                      animate={{ y: [0, -2.5, 0], rotate: [0, -5, 4, 0] }}
                      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                      aria-hidden="true"
                      className="w-9 h-9 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0"
                    >
                      <ThumbsUp className="w-4 h-4" />
                    </motion.span>
                  </div>

                  <div className="flex items-baseline gap-1.5 pt-1">
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950 tabular-nums">
                      {formatCurrency(pkg.price)}
                    </span>
                    <span className="text-xs text-neutral-500">/ order</span>
                  </div>

                  <ul className="space-y-2 border-t border-neutral-200/70 pt-3.5">
                    {pkg.benefits.slice(0, 3).map((benefit, bIdx) => (
                      <li
                        key={bIdx}
                        className="flex items-start gap-2 text-xs text-neutral-700 leading-relaxed"
                      >
                        <Check className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                        <span className="min-w-0">{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="w-full min-h-[44px] rounded-2xl bg-neutral-950 hover:bg-red-600 active:scale-[0.98] text-white text-xs font-semibold px-4 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Order Package</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </motion.article>
            ))}
          </div>
        </section>

        {/* SECTION 3: 24 HOURS SUPPORT */}
        <section
          id="support"
          className="rounded-3xl bg-neutral-950 text-white p-6 sm:p-10 border border-neutral-800 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 w-72 h-72 rounded-full bg-red-600/20 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-red-400">
                <Headphones className="w-4 h-4 shrink-0" />
                <span>24 Hours Customer Support</span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
                Round-the-Clock Assistance for Every Deposit and Order
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-xl">
                Need help with a deposit TrxID, wallet top-up, or running package order? Our support
                team monitors requests 24 hours a day so your orders stay on schedule.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="min-h-[46px] px-5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>Login for Account Support</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="min-h-[46px] px-5 rounded-2xl border border-white/20 bg-white/5 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>Register New Account</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 flex items-start gap-3">
                <Clock className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">24/7 Live Monitoring</p>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    Instant alerts notify admins immediately whenever you submit an order or
                    deposit.
                  </p>
                </div>
              </div>

              {configuredSupportLinks.length > 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-neutral-300">Direct Support Channels</p>
                  <div className="flex flex-wrap gap-2">
                    {configuredSupportLinks.map((item) => (
                      <a
                        key={item.id}
                        href={sanitizeSupportHref(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[38px] px-3.5 rounded-xl bg-white text-neutral-950 hover:bg-neutral-100 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                      >
                        <FabSvgIcon type={item.icon} className="w-4 h-4 text-red-600" />
                        <span>{item.label}</span>
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-white">Verified Deposit Desk</p>
                    <p className="mt-0.5 text-xs text-neutral-400">
                      Fast bKash, Nagad, and Rocket TrxID verification directly into your wallet.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-neutral-200/80 bg-neutral-50/50 py-6 sm:py-8">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-6 h-6 shrink-0" />
            <span className="font-display font-bold text-neutral-950">{settings.websiteName}</span>
            <span>·</span>
            <span>{settings.websiteTagline}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a href="#about" className="hover:text-neutral-950 transition-colors">
              About
            </a>
            <a href="#packages" className="hover:text-neutral-950 transition-colors">
              Packages
            </a>
            <a href="#support" className="hover:text-neutral-950 transition-colors">
              24h Support
            </a>
            <button
              type="button"
              onClick={onOpenLogin}
              className="font-semibold text-neutral-900 hover:text-red-600 transition-colors cursor-pointer"
            >
              Login
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="font-semibold text-red-600 hover:underline cursor-pointer"
            >
              Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
