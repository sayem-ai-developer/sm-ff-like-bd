import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  XCircle,
  CreditCard,
  History,
  Smartphone,
  Gamepad2,
} from 'lucide-react';
import {
  DepositItem,
  OrderItem,
  PaymentMethodItem,
  TransactionItem,
  UserProfile,
} from '../types';
import { formatCurrency, formatDateTime, formatShortDate, shortenId } from '../lib/format';
import { CopyButton } from './CopyButton';
import { ActionSpinner } from './LoadingSpinner';

interface ProfilePageProps {
  user: UserProfile;
  paymentMethods: PaymentMethodItem[];
  deposits: DepositItem[];
  orders: OrderItem[];
  transactions: TransactionItem[];
  onSubmitDeposit: (method: string, amount: number, trxId: string) => Promise<void>;
}

export function ProfilePage({
  user,
  paymentMethods,
  deposits,
  orders,
  transactions,
  onSubmitDeposit,
}: ProfilePageProps) {
  const activeMethods = paymentMethods.filter((m) => m.active);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [trxId, setTrxId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'All' | 'Deposit' | 'Purchase'>('All');

  useEffect(() => {
    if (activeMethods.length > 0) {
      const stillValid = activeMethods.some((m) => m.id === selectedMethodId);
      if (!stillValid) {
        setSelectedMethodId(activeMethods[0].id);
      }
    } else {
      setSelectedMethodId('');
    }
  }, [activeMethods, selectedMethodId]);

  const selectedMethod = activeMethods.find((m) => m.id === selectedMethodId) || activeMethods[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod) return;
    const numericAmount = Number(amount);
    setSubmitting(true);
    try {
      await onSubmitDeposit(selectedMethod.name, numericAmount, trxId);
      setAmount('');
      setTrxId('');
    } finally {
      setSubmitting(false);
    }
  };

  // Merge rich details from deposits & orders into transactions so both new and legacy records show full details
  const fullHistory = useMemo(() => {
    const existingDepIds = new Set(
      transactions.map((t) => t.depositId).filter((v): v is string => Boolean(v))
    );
    const existingTxIds = new Set(transactions.map((t) => t.id));

    const enriched = transactions.map((tx) => {
      if (tx.type === 'Deposit' && (!tx.trxId || !tx.method)) {
        const matchedDep =
          deposits.find((d) => d.id === tx.depositId || d.transactionId === tx.id) ||
          deposits.find(
            (d) =>
              d.amount === tx.amount && Math.abs(d.createdAt - tx.createdAt) < 120_000
          );
        if (matchedDep) {
          return {
            ...tx,
            depositId: tx.depositId || matchedDep.id,
            method: tx.method || matchedDep.method,
            trxId: tx.trxId || matchedDep.trxId,
          };
        }
      }
      if (tx.type === 'Purchase' && (!tx.packageName || !tx.gameUid)) {
        const matchedOrder =
          orders.find((o) => o.id === tx.orderId) ||
          orders.find(
            (o) =>
              o.price === tx.amount && Math.abs(o.createdAt - tx.createdAt) < 10_000
          );
        if (matchedOrder) {
          return {
            ...tx,
            orderId: tx.orderId || matchedOrder.id,
            packageName: tx.packageName || matchedOrder.packageName,
            gameUid: tx.gameUid || matchedOrder.gameUid,
            durationDays: tx.durationDays || matchedOrder.durationDays,
          };
        }
      }
      return tx;
    });

    // Include any unlinked pending/rejected deposits created prior to transaction linking
    const unlinkedDeposits: TransactionItem[] = deposits
      .filter(
        (d) =>
          !existingDepIds.has(d.id) &&
          !(d.transactionId && existingTxIds.has(d.transactionId)) &&
          !enriched.some(
            (tx) =>
              tx.type === 'Deposit' &&
              tx.trxId === d.trxId &&
              tx.amount === d.amount
          )
      )
      .map((d) => ({
        id: `dep-${d.id}`,
        uid: d.uid,
        type: 'Deposit',
        amount: d.amount,
        status:
          d.status === 'Approved'
            ? 'Completed'
            : d.status === 'Rejected'
            ? 'Rejected'
            : 'Pending',
        createdAt: d.createdAt,
        depositId: d.id,
        method: d.method,
        trxId: d.trxId,
      }));

    return [...enriched, ...unlinkedDeposits].sort((a, b) => b.createdAt - a.createdAt);
  }, [transactions, deposits, orders]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'All') return fullHistory;
    return fullHistory.filter((tx) => tx.type === historyFilter);
  }, [fullHistory, historyFilter]);

  const totalDeposited = useMemo(
    () =>
      fullHistory
        .filter((tx) => tx.type === 'Deposit' && tx.status === 'Completed')
        .reduce((acc, tx) => acc + Number(tx.amount || 0), 0),
    [fullHistory]
  );

  const totalSpent = useMemo(
    () =>
      fullHistory
        .filter((tx) => tx.type === 'Purchase' && tx.status === 'Completed')
        .reduce((acc, tx) => acc + Number(tx.amount || 0), 0),
    [fullHistory]
  );

  const pendingDeposits = deposits.filter((d) => d.status === 'Pending');

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* User Identity + Wallet Balance */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-2 rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0">
          {user.photo ? (
            <img
              src={user.photo}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-neutral-200 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-red-600 text-white font-display font-bold text-xl flex items-center justify-center shrink-0">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg sm:text-2xl font-bold text-neutral-950 truncate">
              {user.name}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-neutral-600 truncate">{user.email}</p>
            <p className="mt-2 text-xs text-neutral-500">
              Member since {formatShortDate(user.createdAt)}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-neutral-200/90 bg-neutral-950 text-white p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-300">Current Balance</span>
            <Wallet className="w-5 h-5 text-red-500 shrink-0" />
          </div>
          <div className="mt-4">
            <p className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
              {formatCurrency(user.wallet)}
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              {pendingDeposits.length > 0
                ? `${pendingDeposits.length} deposit request pending verification`
                : 'Ready for instant package checkout'}
            </p>
          </div>
        </div>
      </section>

      {/* Add Fund Deposit Form + Complete Transaction History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Add Fund Deposit Form */}
        <section className="lg:col-span-5 rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-6 min-w-0">
          <div className="flex items-center gap-2.5 mb-5">
            <CreditCard className="w-5 h-5 text-red-600 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-neutral-950">
                Add Fund
              </h2>
              <p className="text-xs text-neutral-500">
                Send money to the selected number, then submit TrxID
              </p>
            </div>
          </div>

          {activeMethods.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-center text-xs text-neutral-600">
              No payment methods are currently active. Please check back shortly.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-2">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {activeMethods.map((pm) => {
                    const selected = selectedMethod?.id === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setSelectedMethodId(pm.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer truncate ${
                          selected
                            ? 'border-red-600 bg-red-50 text-red-700'
                            : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                        }`}
                      >
                        {pm.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Admin-configured Payment Number Box */}
              {selectedMethod && (
                <div className="rounded-2xl border border-neutral-200/90 bg-neutral-50/80 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-neutral-500">
                    <span className="inline-flex items-center gap-1">
                      <Smartphone className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      <span>{selectedMethod.name} Number</span>
                    </span>
                    {selectedMethod.accountType && (
                      <span className="truncate">{selectedMethod.accountType}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm sm:text-base font-bold text-neutral-950 break-all">
                      {selectedMethod.number}
                    </span>
                    <CopyButton value={selectedMethod.number} label="Copy Number" />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="deposit-amount"
                  className="block text-xs font-semibold text-neutral-700 mb-1.5"
                >
                  Amount (৳)
                </label>
                <input
                  id="deposit-amount"
                  type="number"
                  min="1"
                  step="any"
                  required
                  placeholder="e.g. 200"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15 tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="deposit-trx"
                  className="block text-xs font-semibold text-neutral-700 mb-1.5"
                >
                  Transaction ID
                </label>
                <input
                  id="deposit-trx"
                  type="text"
                  required
                  placeholder="e.g. BKS9X42P10"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-mono text-neutral-950 placeholder:text-neutral-400 placeholder:font-sans focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-2xl bg-red-600 hover:bg-red-700 active:scale-[0.98] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer mt-2"
              >
                {submitting ? (
                  <>
                    <ActionSpinner className="w-4 h-4" />
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <span>Submit Deposit Request</span>
                )}
              </button>
            </form>
          )}
        </section>

        {/* Full Transaction History (Deposits + Purchases with TrxID & Buy Details) */}
        <section className="lg:col-span-7 rounded-3xl border border-neutral-200/90 bg-white overflow-hidden min-w-0">
          <div className="p-4 sm:p-6 border-b border-neutral-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <History className="w-5 h-5 text-red-600 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-bold text-neutral-950">
                    Transaction History
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Complete record of all deposits (with TrxID) and package purchases
                  </p>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="inline-flex p-1 bg-neutral-100 rounded-xl border border-neutral-200/70 self-start">
                {(
                  [
                    { id: 'All', label: 'All' },
                    { id: 'Deposit', label: 'Deposits' },
                    { id: 'Purchase', label: 'Purchases' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setHistoryFilter(item.id)}
                    className={`min-h-[32px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      historyFilter === item.id
                        ? 'bg-white text-neutral-950 shadow-sm'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary Totals */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl bg-neutral-50 border border-neutral-200/70 px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-neutral-500">Total Deposited</p>
                <p className="mt-0.5 font-display text-base sm:text-lg font-bold text-emerald-600 tabular-nums">
                  {formatCurrency(totalDeposited)}
                </p>
              </div>
              <div className="rounded-2xl bg-neutral-50 border border-neutral-200/70 px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-neutral-500">Total Purchased</p>
                <p className="mt-0.5 font-display text-base sm:text-lg font-bold text-neutral-950 tabular-nums">
                  {formatCurrency(totalSpent)}
                </p>
              </div>
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="p-8 sm:p-10 text-center">
              <p className="text-sm font-medium text-neutral-700">No history entries yet</p>
              <p className="mt-1 text-xs text-neutral-500">
                Your deposit requests (with TrxID) and package purchases will appear here in full
                detail.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/80">
              {filteredHistory.map((tx, idx) => {
                const isDeposit = tx.type === 'Deposit';
                return (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.15, delay: Math.min(idx * 0.02, 0.15) }}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 hover:bg-neutral-50/60 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isDeposit ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                        }`}
                      >
                        {isDeposit ? (
                          <ArrowDownLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <p className="text-xs sm:text-sm font-bold text-neutral-950">
                            {isDeposit
                              ? `Deposit${tx.method ? ` · ${tx.method}` : ''}`
                              : tx.packageName || 'Package Purchase'}
                          </p>
                          <span className="font-mono text-[11px] text-neutral-400">
                            {shortenId(tx.orderId || tx.depositId || tx.id)}
                          </span>
                        </div>

                        {isDeposit && tx.trxId && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="text-neutral-500">TrxID:</span>
                            <span className="font-mono font-semibold text-neutral-900 break-all">
                              {tx.trxId}
                            </span>
                            <CopyButton value={tx.trxId} label="Copy TrxID" />
                          </div>
                        )}

                        {!isDeposit && tx.gameUid && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="inline-flex items-center gap-1 text-neutral-500">
                              <Gamepad2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              <span>Game UID:</span>
                            </span>
                            <span className="font-mono font-semibold text-neutral-900 break-all">
                              {tx.gameUid}
                            </span>
                            <CopyButton value={tx.gameUid} label="Copy UID" />
                          </div>
                        )}

                        <p className="text-[11px] text-neutral-500">
                          {formatDateTime(tx.createdAt)}
                          {!isDeposit && tx.durationDays ? ` · ${tx.durationDays} Days` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0 pl-12 sm:pl-0">
                      <p
                        className={`font-display text-sm sm:text-base font-bold tabular-nums ${
                          isDeposit && tx.status === 'Completed'
                            ? 'text-emerald-600'
                            : 'text-neutral-950'
                        }`}
                      >
                        {isDeposit ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </p>

                      <div
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          tx.status === 'Completed'
                            ? 'text-emerald-600'
                            : tx.status === 'Rejected'
                            ? 'text-red-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {tx.status === 'Completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : tx.status === 'Rejected' ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        <span>{tx.status}</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
