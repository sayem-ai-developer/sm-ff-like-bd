import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Globe, Headphones, MessageCircle, Phone, Plus, ThumbsUp, X } from 'lucide-react';
import { FabIconType, FabItem } from '../types';

export function FabSvgIcon({
  type,
  className = 'w-5 h-5',
}: {
  type: FabIconType;
  className?: string;
}) {
  switch (type) {
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M21.94 4.66c.24-.97-.65-1.78-1.56-1.42L2.88 10.1c-.97.38-.95 1.76.03 2.11l4.46 1.59 1.73 5.5c.26.82 1.29 1.07 1.9.46l2.53-2.55 4.82 3.55c.78.58 1.9.15 2.12-.8L21.94 4.66zM9.42 13.75l8.36-5.2c.24-.15.49.18.28.37l-6.85 6.3c-.22.2-.36.47-.4.77l-.26 2.02c-.04.26-.41.29-.49.04l-1.08-3.44c-.12-.36.02-.75.44-.86z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.04 2a9.93 9.93 0 0 0-8.49 15.1L2 22l5.05-1.5A9.94 9.94 0 1 0 12.04 2zm0 18.13a8.18 8.18 0 0 1-4.17-1.14l-.3-.18-3 .89.91-2.92-.2-.3a8.2 8.2 0 1 1 6.76 3.65zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.64.8-.78.96-.14.17-.29.19-.54.06a6.75 6.75 0 0 1-1.99-1.23 7.5 7.5 0 0 1-1.38-1.71c-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.17 0-.44.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.57c.13.17 1.75 2.67 4.24 3.74.59.26 1.06.41 1.42.53.6.19 1.14.16 1.57.1.48-.07 1.46-.6 1.67-1.17.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29z" />
        </svg>
      );
    case 'messenger':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.14 2 11.25c0 2.91 1.45 5.5 3.73 7.19V22l3.42-1.88c.91.25 1.86.38 2.85.38 5.52 0 10-4.14 10-9.25S17.52 2 12 2zm1.04 12.46l-2.55-2.72-4.97 2.72 5.47-5.8 2.61 2.72 4.91-2.72-5.47 5.8z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.56 12 3.56 12 3.56s-7.5 0-9.38.51A3.01 3.01 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.01 3.01 0 0 0 2.12-2.13A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
        </svg>
      );
    case 'support':
      return <Headphones className={className} aria-hidden="true" />;
    case 'phone':
      return <Phone className={className} aria-hidden="true" />;
    case 'thumbsup':
      return <ThumbsUp className={className} aria-hidden="true" />;
    case 'globe':
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}

function sanitizeHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function hexToGlassRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(220, 38, 38, ${alpha})`;
}

interface FloatingFabWidgetProps {
  enabled: boolean;
  alwaysOpen: boolean;
  items: FabItem[];
  bottomClass?: string;
}

export function FloatingFabWidget({
  enabled,
  alwaysOpen,
  items,
  bottomClass = 'bottom-20 md:bottom-6',
}: FloatingFabWidgetProps) {
  const [expanded, setExpanded] = useState(false);

  if (!enabled) return null;

  const visibleItems = items.filter((item) => item.visible);
  if (visibleItems.length === 0) return null;

  // Render stacked one above another
  if (alwaysOpen) {
    return (
      <div
        aria-label="Quick Floating Actions"
        className={`fixed z-40 right-3 sm:right-6 ${bottomClass} flex flex-col items-end gap-2.5 pointer-events-none`}
      >
        <AnimatePresence>
          {visibleItems.map((item, idx) => {
            const href = sanitizeHref(item.url);
            const isExternal = href.startsWith('http');
            const glassBg = hexToGlassRgba(item.color || '#DC2626', 0.84);
            return (
              <motion.a
                key={item.id}
                href={href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                aria-label={item.label}
                title={item.label}
                initial={{ opacity: 0, y: 14, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.85 }}
                transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.94 }}
                className="group pointer-events-auto flex items-center gap-2.5 focus:outline-none"
              >
                <span className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full bg-white/85 backdrop-blur-xl border border-white/70 text-xs font-semibold text-neutral-900 shadow-lg shadow-black/10 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 whitespace-nowrap">
                  {item.label}
                </span>
                <span
                  style={{ backgroundColor: glassBg }}
                  className="relative overflow-hidden w-11 h-11 sm:w-12 sm:h-12 rounded-full backdrop-blur-xl text-white border border-white/45 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.28)] flex items-center justify-center"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-1 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/40 to-transparent"
                  />
                  <FabSvgIcon type={item.icon} className="relative z-10 w-5 h-5 sm:w-6 sm:h-6" />
                </span>
              </motion.a>
            );
          })}
        </AnimatePresence>
      </div>
    );
  }

  // Expand-on-tap Speed Dial mode (stacked one above another when opened)
  return (
    <div
      aria-label="Quick Floating Actions"
      className={`fixed z-40 right-3 sm:right-6 ${bottomClass} flex flex-col items-end gap-2.5 pointer-events-none`}
    >
      <AnimatePresence>
        {expanded &&
          visibleItems.map((item, idx) => {
            const href = sanitizeHref(item.url);
            const isExternal = href.startsWith('http');
            const glassBg = hexToGlassRgba(item.color || '#DC2626', 0.84);
            return (
              <motion.a
                key={item.id}
                href={href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                aria-label={item.label}
                initial={{ opacity: 0, y: 16, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.85 }}
                transition={{
                  duration: 0.2,
                  delay: (visibleItems.length - 1 - idx) * 0.03,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                className="pointer-events-auto flex items-center gap-2.5"
              >
                <span className="px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-xl border border-white/70 text-xs font-semibold text-neutral-900 shadow-lg shadow-black/10 whitespace-nowrap">
                  {item.label}
                </span>
                <span
                  style={{ backgroundColor: glassBg }}
                  className="relative overflow-hidden w-11 h-11 rounded-full backdrop-blur-xl text-white border border-white/45 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.28)] flex items-center justify-center"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-1 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/40 to-transparent"
                  />
                  <FabSvgIcon type={item.icon} className="relative z-10 w-5 h-5" />
                </span>
              </motion.a>
            );
          })}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label={expanded ? 'Close floating actions' : 'Open floating actions'}
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className="relative overflow-hidden pointer-events-auto w-12 h-12 rounded-full bg-red-600/85 hover:bg-red-600 backdrop-blur-xl text-white border border-white/45 shadow-[0_12px_28px_-6px_rgba(220,38,38,0.45)] flex items-center justify-center cursor-pointer transition-colors"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/35 to-transparent"
        />
        <span className="relative z-10 flex items-center justify-center">
          {expanded ? (
            <X className="w-5 h-5" />
          ) : visibleItems.length === 1 ? (
            <MessageCircle className="w-5 h-5" />
          ) : (
            <Plus className="w-6 h-6" />
          )}
        </span>
      </motion.button>
    </div>
  );
}
