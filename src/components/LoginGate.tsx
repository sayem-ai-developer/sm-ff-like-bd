import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Zap,
  Wallet,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { BrandMark, GoogleLogo } from './BrandMark';
import { ActionSpinner } from './LoadingSpinner';
import { SiteSettings } from '../types';

interface LoginGateProps {
  settings: SiteSettings;
  mode?: 'login' | 'register';
  onModeChange?: (mode: 'login' | 'register') => void;
  onBack?: () => void;
  onGoogleLogin: () => Promise<void>;
}

export function LoginGate({
  settings,
  mode = 'login',
  onModeChange,
  onBack,
  onGoogleLogin,
}: LoginGateProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === 'register';

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      if (message.includes('auth/unauthorized-domain')) {
        setError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Authentication. Add it under Firebase Console > Authentication > Settings > Authorized domains.`
        );
      } else if (message.includes('auth/popup-closed-by-user')) {
        setError('Sign-in was cancelled. Click the button below to try again.');
      } else if (message.includes('auth/popup-blocked')) {
        setError('Popup was blocked by your browser. Allow popups for this site and try again.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-neutral-950 relative overflow-hidden flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
      {/* Subtle ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[640px] h-[380px] rounded-full bg-red-50/90 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 right-0 w-[420px] h-[340px] rounded-full bg-neutral-100 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md space-y-3"
      >
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        )}

        <div className="bg-white border border-neutral-200/90 shadow-xl shadow-black/[0.04] rounded-3xl p-5 sm:p-8">
          <div className="flex items-center gap-3 mb-5 sm:mb-6">
            <BrandMark className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-neutral-950 truncate">
                {settings.websiteName}
              </h1>
              <p className="text-[11px] sm:text-xs font-medium text-red-600 tracking-wide truncate">
                {settings.websiteTagline}
              </p>
            </div>
          </div>

          {/* Login / Registration Mode Switcher */}
          {onModeChange && (
            <div className="grid grid-cols-2 p-1 bg-neutral-100 rounded-2xl border border-neutral-200/70 mb-5">
              <button
                type="button"
                onClick={() => onModeChange('login')}
                className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  !isRegister
                    ? 'bg-white text-neutral-950 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => onModeChange('register')}
                className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isRegister
                    ? 'bg-white text-neutral-950 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                Registration
              </button>
            </div>
          )}

          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 text-balance leading-tight">
            {isRegister
              ? 'Create your account in one click'
              : 'Sign in to access Free Fire like packages'}
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm text-neutral-600 leading-relaxed">
            {isRegister
              ? 'Register instantly using your Google account to unlock wallet top-up, package purchases, and live order tracking.'
              : 'Sign in with your Google account to browse packages, manage your wallet balance, and track active orders.'}
          </p>

          <div className="mt-5 sm:mt-6 space-y-2.5 sm:space-y-3 border-t border-neutral-200/70 pt-5 sm:pt-6">
            <div className="flex items-center gap-3 text-xs sm:text-sm text-neutral-700">
              <Zap className="w-4 h-4 text-red-600 shrink-0" />
              <span>Instant order creation with Free Fire Game UID</span>
            </div>
            <div className="flex items-center gap-3 text-xs sm:text-sm text-neutral-700">
              <Wallet className="w-4 h-4 text-red-600 shrink-0" />
              <span>Dedicated wallet balance and local payment verification</span>
            </div>
            <div className="flex items-center gap-3 text-xs sm:text-sm text-neutral-700">
              <Clock className="w-4 h-4 text-red-600 shrink-0" />
              <span>24/7 customer support and full order history</span>
            </div>
            <div className="flex items-center gap-3 text-xs sm:text-sm text-neutral-700">
              <ShieldCheck className="w-4 h-4 text-red-600 shrink-0" />
              <span>Google-authenticated real-time account sync</span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-2xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-xs text-red-700 leading-relaxed break-words"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span className="min-w-0">{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            disabled={loading}
            className="mt-6 sm:mt-7 w-full min-h-[50px] rounded-2xl bg-neutral-950 hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-xs sm:text-sm px-4 sm:px-5 py-3 flex items-center justify-center gap-2.5 sm:gap-3 transition-all duration-150 shadow-sm cursor-pointer"
          >
            {loading ? (
              <>
                <ActionSpinner className="w-5 h-5 text-white shrink-0" />
                <span className="whitespace-nowrap">
                  {isRegister ? 'Creating account...' : 'Signing in with Google...'}
                </span>
              </>
            ) : (
              <>
                <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
                  <GoogleLogo className="w-4 h-4" />
                </span>
                <span className="whitespace-nowrap">
                  {isRegister ? 'Register with Google' : 'Continue with Google'}
                </span>
                <ArrowRight className="w-4 h-4 text-neutral-300 shrink-0" />
              </>
            )}
          </button>

          <p className="mt-4 text-center text-[11px] sm:text-xs text-neutral-500">
            Google Login Only · Instant Redirect to Service Page
          </p>
        </div>
      </motion.div>
    </div>
  );
}
