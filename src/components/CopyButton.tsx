import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface CopyButtonProps {
  value: string;
  label?: string;
  onCopied?: (value: string) => void;
  className?: string;
}

export function CopyButton({
  value,
  label = 'Copy',
  onCopied,
  className = '',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.(value);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      onCopied?.(value);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`${label} ${value}`}
      className={`inline-flex items-center justify-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
        copied
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-neutral-200 bg-white hover:border-red-300 hover:bg-red-50/60 hover:text-red-600 text-neutral-700'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 shrink-0" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3 h-3 shrink-0" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
