import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Clock, CheckCircle2, ShoppingBag, ArrowRight, Gamepad2 } from 'lucide-react';
import { AppPage, OrderItem, OrderStatus } from '../types';
import { formatCurrency, formatDateTime, formatShortDate, shortenId } from '../lib/format';
import { CopyButton } from './CopyButton';

interface OrdersPageProps {
  orders: OrderItem[];
  loading: boolean;
  onNavigate: (page: AppPage) => void;
}

export function OrdersPage({ orders, loading, onNavigate }: OrdersPageProps) {
  const [activeTab, setActiveTab] = useState<OrderStatus>('Running');

  const runningOrders = orders.filter((o) => o.status === 'Running');
  const completeOrders = orders.filter((o) => o.status === 'Complete');
  const visibleOrders = activeTab === 'Running' ? runningOrders : completeOrders;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-neutral-950">
            My Orders
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-neutral-600">
            Track live Running deliveries and review your completed packages.
          </p>
        </div>

        {/* Interactive Segmented Control */}
        <div
          role="tablist"
          aria-label="Order status filter"
          className="inline-flex items-center p-1 bg-neutral-100 rounded-2xl border border-neutral-200/70 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'Running'}
            onClick={() => setActiveTab('Running')}
            className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer ${
              activeTab === 'Running'
                ? 'bg-white text-neutral-950 shadow-sm'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            <span>Running</span>
            <span className="font-mono text-[11px] text-red-600 tabular-nums">
              {runningOrders.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'Complete'}
            onClick={() => setActiveTab('Complete')}
            className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer ${
              activeTab === 'Complete'
                ? 'bg-white text-neutral-950 shadow-sm'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            <span>Complete</span>
            <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
              {completeOrders.length}
            </span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 animate-pulse flex items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="h-5 w-40 bg-neutral-200 rounded" />
                <div className="h-3.5 w-52 bg-neutral-100 rounded" />
              </div>
              <div className="h-6 w-16 bg-neutral-200 rounded shrink-0" />
            </div>
          ))}
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="rounded-3xl border border-neutral-200 bg-neutral-50/70 p-8 sm:p-10 text-center">
          <ShoppingBag className="w-8 h-8 text-neutral-400 mx-auto" />
          <h2 className="mt-3 font-display text-base font-semibold text-neutral-950">
            No {activeTab.toLowerCase()} orders yet
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-neutral-500 max-w-md mx-auto">
            {activeTab === 'Running'
              ? 'Orders you place from the Service page will appear here while in progress.'
              : 'Completed orders appear here automatically after package duration finishes or admin completion.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Browse Packages</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="rounded-3xl border border-neutral-200/90 bg-white divide-y divide-neutral-200/80 overflow-hidden">
          {visibleOrders.map((order, idx) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.18,
                delay: Math.min(idx * 0.03, 0.18),
                ease: [0.16, 1, 0.3, 1],
              }}
              className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-neutral-50/60 transition-colors"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h3 className="font-display text-sm sm:text-lg font-bold text-neutral-950 break-words">
                    {order.packageName}
                  </h3>
                  <span className="font-mono text-xs text-neutral-500 tabular-nums">
                    {shortenId(order.id)}
                  </span>
                </div>

                {order.gameUid && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-700">
                    <span className="inline-flex items-center gap-1 font-medium text-neutral-600">
                      <Gamepad2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      <span>Game UID:</span>
                    </span>
                    <span className="font-mono font-semibold text-neutral-950 break-all">
                      {order.gameUid}
                    </span>
                    <CopyButton value={order.gameUid} label="Copy UID" />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-neutral-500">
                  <span>{formatDateTime(order.createdAt)}</span>
                  {order.durationDays ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.durationDays} {order.durationDays === 1 ? 'Day' : 'Days'}
                        {order.status === 'Running' && order.autoCompleteAt
                          ? ` (Auto-complete ${formatShortDate(order.autoCompleteAt)})`
                          : ''}
                      </span>
                    </>
                  ) : null}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-neutral-400 break-all">
                    Order ID: {order.id}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
                <div className="text-left sm:text-right">
                  <p className="text-[11px] text-neutral-500">Price</p>
                  <p className="font-display text-sm sm:text-base font-bold text-neutral-950 tabular-nums">
                    {formatCurrency(order.price)}
                  </p>
                </div>

                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                    order.status === 'Running' ? 'text-amber-600' : 'text-emerald-600'
                  }`}
                >
                  {order.status === 'Running' ? (
                    <Clock className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{order.status}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
