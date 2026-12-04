import React from 'react';
import { motion } from 'motion/react';
import { BrandMark } from './BrandMark';

export function ActionSpinner({
  className = 'w-4 h-4',
}: {
  className?: string;
}) {
  return (
    <svg
      className={`animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="2.5"
      />
      <path
        d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandScreenLoader({
  label = 'Loading workspace...',
}: {
  label?: string;
}) {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-5 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex items-center justify-center"
      >
        <div className="w-16 h-16 rounded-2xl border-2 border-red-100 border-t-red-600 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <BrandMark className="w-9 h-9" />
        </div>
      </motion.div>
      <p className="text-xs font-medium text-neutral-500 tracking-wide">{label}</p>
    </div>
  );
}
