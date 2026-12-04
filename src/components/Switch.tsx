import React from 'react';
import { motion } from 'motion/react';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        checked
          ? 'border-red-200 bg-red-50/50'
          : 'border-neutral-200 bg-white hover:bg-neutral-50'
      }`}
    >
      {(label || description) && (
        <div className="min-w-0 flex-1">
          {label && (
            <p className="text-xs sm:text-sm font-semibold text-neutral-900 truncate">{label}</p>
          )}
          {description && (
            <p className="text-[11px] text-neutral-500 leading-snug">{description}</p>
          )}
        </div>
      )}

      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked ? 'bg-red-600' : 'bg-neutral-300'
        }`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}
