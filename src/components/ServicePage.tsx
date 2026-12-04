import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Infinity as InfinityIcon,
  Clock,
  Wallet,
  ArrowUpRight,
  ShoppingBag,
  X,
  AlertTriangle,
  Gamepad2,
  ThumbsUp,
} from 'lucide-react';
import { AppPage, OrderItem, PackageItem, SiteSettings, UserProfile } from '../types';
import { getTodayPurchaseCount } from '../lib/db';
import { formatCurrency } from '../lib/format';
import { ActionSpinner } from './LoadingSpinner';

interface ServicePageProps {
  settings: SiteSettings;
  user: UserProfile;
  packages: PackageItem[];
  userOrders: OrderItem[];
  loading: boolean;
  onBuyPackage: (pkg: PackageItem, gameUid: string) => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

export function ServicePage({
  settings,
  user,
  packages,
  userOrders,
  loading,
  onBuyPackage,
  onNavigate,
}: ServicePageProps) {
  const [selectedPkg, setSelectedPkg] = useState<PackageItem | null>(null);
  const [gameUid, setGameUid] = useState('');
  const [uidError, setUidError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activePackages = packages.filter((pkg) => pkg.active);

  const openBuyModal = (pkg: PackageItem) => {
    setSelectedPkg(pkg);
    setGameUid('');
    setUidError(null);
  };

  const closeBuyModal = () => {
    if (submitting) return;
    setSelectedPkg(null);
    setGameUid('');
    setUidError(null);
  };

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;

    const cleanUid = gameUid.trim();
    if (cleanUid.length < 4) {
      setUidError('Please enter a valid Free Fire Game UID.');
      return;
    }

    setUidError(null);
    setSubmitting(true);
    try {
      await onBuyPackage(selectedPkg, cleanUid);
      setSelectedPkg(null);
      setGameUid('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Clean Hero + Wallet Strip */}
      <section className="rounded-3xl border border-neutral-200/80 bg-neutral-50/70 p-4 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 sm:gap-6">
        <div className="max-w-2xl min-w-0">
          <p className="text-[11px] sm:text-xs font-semibold text-red-600 tracking-wide">
            {settings.websiteTagline}
          </p>
          <h1 className="mt-1.5 font-display text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-neutral-950 text-balance">
            Free Fire Like Packages
          </h1>
          <p className="mt-2 text-xs sm:text-sm md:text-base text-neutral-600 leading-relaxed">
            Choose a package below, enter your Free Fire Game UID, and place an order instantly.
            Orders auto-complete when their package duration finishes.
          </p>
        </div>

        <div className="glass-card border border-neutral-200/80 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shrink-0 lg:min-w-[290px]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
              <Wallet className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>Wallet Balance</span>
            </div>
            <p className="mt-1 font-display text-xl sm:text-2xl font-bold text-neutral-950 tabular-nums">
              {formatCurrency(user.wallet)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="min-h-[42px] px-3.5 sm:px-4 py-2 rounded-xl bg-white border border-neutral-200 hover:border-red-300 hover:text-red-600 active:scale-[0.98] text-xs font-semibold text-neutral-900 flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Add Fund</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </section>

      {/* Packages Grid */}
      <section aria-label="Available packages">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-5">
          <h2 className="font-display text-base sm:text-xl font-bold text-neutral-950">
            Available Packages
          </h2>
          <span className="text-xs font-medium text-neutral-500 tabular-nums">
            {activePackages.length} {activePackages.length === 1 ? 'package' : 'packages'} active
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="rounded-3xl border border-neutral-200/80 bg-white p-5 sm:p-6 space-y-4 animate-pulse"
              >
                <div className="h-4 w-28 bg-neutral-200 rounded" />
                <div className="h-6 w-40 bg-neutral-200 rounded" />
                <div className="h-9 w-24 bg-neutral-200 rounded" />
                <div className="space-y-2 pt-2">
                  <div className="h-3.5 w-full bg-neutral-100 rounded" />
                  <div className="h-3.5 w-5/6 bg-neutral-100 rounded" />
                  <div className="h-3.5 w-4/6 bg-neutral-100 rounded" />
                </div>
                <div className="h-12 w-full bg-neutral-200 rounded-2xl mt-4" />
              </div>
            ))}
          </div>
        ) : activePackages.length === 0 ? (
          <div className="rounded-3xl border border-neutral-200 bg-neutral-50/60 p-8 sm:p-10 text-center">
            <ShoppingBag className="w-8 h-8 text-neutral-400 mx-auto" />
            <h3 className="mt-3 font-display text-base font-semibold text-neutral-900">
              No active packages right now
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-neutral-500">
              Packages added or enabled by the administrator will appear here immediately.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {activePackages.map((pkg, index) => {
              const todayCount = getTodayPurchaseCount(userOrders, user.uid, pkg.id);
              const isLimitReached = !pkg.unlimited && todayCount >= pkg.limit;
              const remainingToday = pkg.unlimited ? null : Math.max(0, pkg.limit - todayCount);

              return (
                <motion.article
                  key={pkg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -2 }}
                  transition={{
                    duration: 0.2,
                    delay: Math.min(index * 0.04, 0.2),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="glass-card border border-neutral-200/90 hover:border-neutral-300 rounded-3xl p-4 sm:p-6 flex flex-col justify-between transition-colors shadow-sm shadow-black/[0.02] min-w-0"
                >
                  <div className="min-w-0">
                    {/* Top Row: Limit Info + Subtle Animated Like Icon */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="min-w-0 space-y-1 text-xs font-medium">
                        <span
                          className={`inline-flex items-center gap-1.5 ${
                            pkg.unlimited
                              ? 'text-neutral-900'
                              : isLimitReached
                              ? 'text-red-600'
                              : 'text-neutral-600'
                          }`}
                        >
                          {pkg.unlimited ? (
                            <>
                              <InfinityIcon className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              <span>Unlimited</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              <span>Daily Limit: {pkg.limit}</span>
                            </>
                          )}
                        </span>

                        {!pkg.unlimited && (
                          <p className="text-[11px] text-neutral-500 tabular-nums">
                            {todayCount}/{pkg.limit} used today
                          </p>
                        )}
                      </div>

                      {/* Subtle Animated Like Icon */}
                      <motion.div
                        aria-hidden="true"
                        animate={{ y: [0, -2, 0], scale: [1, 1.06, 1] }}
                        transition={{
                          duration: 2.8,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: (index % 3) * 0.35,
                        }}
                        className="w-9 h-9 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shrink-0"
                      >
                        <ThumbsUp className="w-4 h-4" />
                      </motion.div>
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-950 tracking-tight leading-snug break-words">
                      {pkg.title}
                    </h3>

                    <div className="mt-3 sm:mt-4 pb-4 sm:pb-5 border-b border-neutral-200/70 flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950 tabular-nums">
                          {formatCurrency(pkg.price)}
                        </span>
                        <span className="text-xs text-neutral-500">per order</span>
                      </div>

                      <span className="text-xs font-semibold text-neutral-700 tabular-nums">
                        {pkg.durationDays} {pkg.durationDays === 1 ? 'Day' : 'Days'}
                      </span>
                    </div>

                    {/* Benefits List */}
                    <ul className="mt-4 sm:mt-5 space-y-2.5">
                      {pkg.benefits.length > 0 ? (
                        pkg.benefits.map((benefit, bIdx) => (
                          <li
                            key={`${pkg.id}-b-${bIdx}`}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-neutral-700 leading-snug"
                          >
                            <Check className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                            <span className="min-w-0 break-words">{benefit}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-xs sm:text-sm text-neutral-500">
                          Standard automated delivery
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="mt-6 pt-2">
                    <button
                      type="button"
                      disabled={isLimitReached}
                      onClick={() => openBuyModal(pkg)}
                      className={`w-full min-h-[46px] sm:min-h-[48px] rounded-2xl font-semibold text-xs sm:text-sm px-4 py-3 flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap ${
                        isLimitReached
                          ? 'bg-neutral-100 text-neutral-400 border border-neutral-200 cursor-not-allowed'
                          : 'bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white shadow-sm shadow-red-600/20 cursor-pointer'
                      }`}
                    >
                      {isLimitReached
                        ? 'Daily Limit Reached'
                        : remainingToday !== null
                        ? `Buy Now (${remainingToday} left)`
                        : 'Buy Now'}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* Buy Now Checkout Box with Game UID Input */}
      <AnimatePresence>
        {selectedPkg && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={closeBuyModal}
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-purchase-title"
              className="relative z-10 w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white border border-neutral-200 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-red-600">Place Order</p>
                  <h3
                    id="confirm-purchase-title"
                    className="mt-1 font-display text-lg sm:text-xl font-bold text-neutral-950 break-words"
                  >
                    {selectedPkg.title}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={closeBuyModal}
                  aria-label="Close modal"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmPurchase} className="mt-5 space-y-5">
                {/* Game UID Input Box */}
                <div>
                  <label
                    htmlFor="game-uid-input"
                    className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 mb-1.5"
                  >
                    <Gamepad2 className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Free Fire Game UID</span>
                  </label>
                  <input
                    id="game-uid-input"
                    type="text"
                    required
                    autoFocus
                    disabled={submitting}
                    placeholder="Enter your Game UID (e.g. 1845920311)"
                    value={gameUid}
                    onChange={(e) => {
                      setGameUid(e.target.value);
                      if (uidError) setUidError(null);
                    }}
                    className="w-full min-h-[48px] rounded-2xl border border-neutral-300 bg-white px-4 text-sm font-mono text-neutral-950 placeholder:text-neutral-400 placeholder:font-sans focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                  />
                  {uidError && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">{uidError}</p>
                  )}
                  <p className="mt-1.5 text-[11px] text-neutral-500">
                    Your Game UID is sent directly to the admin & Telegram bot for delivery.
                  </p>
                </div>

                {/* Price & Duration Summary */}
                <div className="divide-y divide-neutral-200/80 border-y border-neutral-200/80 text-xs sm:text-sm">
                  <div className="py-2.5 sm:py-3 flex items-center justify-between gap-2">
                    <span className="text-neutral-600">Package Duration</span>
                    <span className="font-semibold text-neutral-950 tabular-nums">
                      {selectedPkg.durationDays} {selectedPkg.durationDays === 1 ? 'Day' : 'Days'} (Auto-Complete)
                    </span>
                  </div>
                  <div className="py-2.5 sm:py-3 flex items-center justify-between gap-2">
                    <span className="text-neutral-600">Package Price</span>
                    <span className="font-semibold text-neutral-950 tabular-nums">
                      {formatCurrency(selectedPkg.price)}
                    </span>
                  </div>
                  <div className="py-2.5 sm:py-3 flex items-center justify-between gap-2">
                    <span className="text-neutral-600">Current Wallet Balance</span>
                    <span className="font-semibold text-neutral-950 tabular-nums">
                      {formatCurrency(user.wallet)}
                    </span>
                  </div>
                  <div className="py-2.5 sm:py-3 flex items-center justify-between gap-2">
                    <span className="text-neutral-600">Remaining After Order</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        user.wallet - selectedPkg.price < 0 ? 'text-red-600' : 'text-neutral-950'
                      }`}
                    >
                      {formatCurrency(user.wallet - selectedPkg.price)}
                    </span>
                  </div>
                </div>

                {user.wallet < selectedPkg.price ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-xs text-red-700 leading-relaxed">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>
                        Your wallet balance is insufficient for this package. Add funds in your
                        Profile to complete the purchase.
                      </span>
                    </div>
                    <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={closeBuyModal}
                        className="flex-1 min-h-[46px] rounded-2xl border border-neutral-200 text-xs sm:text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPkg(null);
                          onNavigate('profile');
                        }}
                        className="flex-1 min-h-[46px] rounded-2xl bg-red-600 hover:bg-red-700 text-xs sm:text-sm font-semibold text-white cursor-pointer"
                      >
                        Go to Add Fund
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={closeBuyModal}
                      className="flex-1 min-h-[46px] rounded-2xl border border-neutral-200 text-xs sm:text-sm font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 min-h-[46px] rounded-2xl bg-red-600 hover:bg-red-700 active:scale-[0.98] disabled:opacity-60 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <ActionSpinner className="w-4 h-4" />
                          <span>Placing Order...</span>
                        </>
                      ) : (
                        <span>Confirm Order</span>
                      )}
                    </button>
                  </div>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
