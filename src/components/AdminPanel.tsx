import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  CreditCard,
  Users,
  Settings as SettingsIcon,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Shield,
  Gamepad2,
  UserPlus,
  Wallet,
  Send,
  Eye,
  EyeOff,
  Bot,
  History,
  ArrowDownLeft,
  ArrowUpRight,
  Layers,
  ArrowUp,
  ArrowDown,
  ExternalLink,
} from 'lucide-react';
import {
  AdminTab,
  DepositItem,
  FabIconType,
  FabItem,
  OrderItem,
  OrderStatus,
  PackageItem,
  PaymentMethodItem,
  SiteSettings,
  TransactionItem,
  UserProfile,
} from '../types';
import { formatCurrency, formatDateTime, formatShortDate, shortenId } from '../lib/format';
import { CopyButton } from './CopyButton';
import { FabSvgIcon } from './FloatingFabWidget';
import { ActionSpinner } from './LoadingSpinner';
import { Switch } from './Switch';

interface AdminPanelProps {
  currentUserUid: string;
  users: UserProfile[];
  packages: PackageItem[];
  orders: OrderItem[];
  deposits: DepositItem[];
  transactions: TransactionItem[];
  paymentMethods: PaymentMethodItem[];
  fabItems: FabItem[];
  settings: SiteSettings;
  onCreatePackage: (pkg: Omit<PackageItem, 'id'>) => Promise<void>;
  onUpdatePackage: (pkg: PackageItem) => Promise<void>;
  onDeletePackage: (id: string) => Promise<void>;
  onCreatePaymentMethod: (method: Omit<PaymentMethodItem, 'id'>) => Promise<void>;
  onUpdatePaymentMethod: (method: PaymentMethodItem) => Promise<void>;
  onDeletePaymentMethod: (id: string) => Promise<void>;
  onCreateFabItem: (item: Omit<FabItem, 'id'>) => Promise<void>;
  onUpdateFabItem: (item: FabItem) => Promise<void>;
  onDeleteFabItem: (id: string) => Promise<void>;
  onSwapFabOrder: (first: FabItem, second: FabItem) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onApproveDeposit: (deposit: DepositItem) => Promise<void>;
  onRejectDeposit: (deposit: DepositItem) => Promise<void>;
  onSaveSettings: (settings: SiteSettings) => Promise<void>;
  onTestTelegramBot: (botToken: string, chatIds: string[]) => Promise<void>;
  onToggleUserAdmin: (uid: string, makeAdmin: boolean) => Promise<void>;
}

interface PackageFormState {
  id?: string;
  title: string;
  price: string;
  limit: string;
  durationDays: string;
  unlimited: boolean;
  benefits: string[];
  active: boolean;
}

interface PaymentFormState {
  id?: string;
  name: string;
  number: string;
  accountType: string;
  active: boolean;
}

interface FabFormState {
  id?: string;
  label: string;
  url: string;
  icon: FabIconType;
  color: string;
  visible: boolean;
  order: number;
}

const FAB_ICON_OPTIONS: { id: FabIconType; name: string }[] = [
  { id: 'telegram', name: 'Telegram' },
  { id: 'whatsapp', name: 'WhatsApp' },
  { id: 'messenger', name: 'Messenger' },
  { id: 'youtube', name: 'YouTube' },
  { id: 'support', name: 'Support' },
  { id: 'phone', name: 'Phone' },
  { id: 'thumbsup', name: 'Like' },
  { id: 'globe', name: 'Website' },
];

const FAB_COLOR_OPTIONS: { hex: string; name: string }[] = [
  { hex: '#DC2626', name: 'Crimson' },
  { hex: '#0284C7', name: 'Sky' },
  { hex: '#059669', name: 'Emerald' },
  { hex: '#4F46E5', name: 'Indigo' },
  { hex: '#E11D48', name: 'Rose' },
  { hex: '#09090B', name: 'Ink' },
];

const EMPTY_PKG_FORM: PackageFormState = {
  title: '',
  price: '',
  limit: '1',
  durationDays: '7',
  unlimited: false,
  benefits: ['Instant automated delivery'],
  active: true,
};

const EMPTY_PM_FORM: PaymentFormState = {
  name: '',
  number: '',
  accountType: 'Personal · Send Money',
  active: true,
};

const EMPTY_FAB_FORM: FabFormState = {
  label: '',
  url: '',
  icon: 'telegram',
  color: '#DC2626',
  visible: true,
  order: 0,
};

export function AdminPanel({
  currentUserUid,
  users,
  packages,
  orders,
  deposits,
  transactions,
  paymentMethods,
  fabItems,
  settings,
  onCreatePackage,
  onUpdatePackage,
  onDeletePackage,
  onCreatePaymentMethod,
  onUpdatePaymentMethod,
  onDeletePaymentMethod,
  onCreateFabItem,
  onUpdateFabItem,
  onDeleteFabItem,
  onSwapFabOrder,
  onUpdateOrderStatus,
  onApproveDeposit,
  onRejectDeposit,
  onSaveSettings,
  onTestTelegramBot,
  onToggleUserAdmin,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [orderFilter, setOrderFilter] = useState<'All' | OrderStatus>('All');
  const [orderQuery, setOrderQuery] = useState('');
  const [depositFilter, setDepositFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>(
    'All'
  );
  const [txFilter, setTxFilter] = useState<'All' | 'Deposit' | 'Purchase'>('All');
  const [txQuery, setTxQuery] = useState('');
  const [selectedUserUid, setSelectedUserUid] = useState<string | null>(null);
  const [userDetailTab, setUserDetailTab] = useState<'history' | 'orders' | 'deposits'>('history');

  // Package Modal State
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [pkgForm, setPkgForm] = useState<PackageFormState>(EMPTY_PKG_FORM);
  const [newBenefit, setNewBenefit] = useState('');
  const [savingPkg, setSavingPkg] = useState(false);

  // Payment Method Modal State
  const [pmModalOpen, setPmModalOpen] = useState(false);
  const [pmForm, setPmForm] = useState<PaymentFormState>(EMPTY_PM_FORM);
  const [savingPm, setSavingPm] = useState(false);

  // Floating FAB Modal State
  const [fabModalOpen, setFabModalOpen] = useState(false);
  const [fabForm, setFabForm] = useState<FabFormState>(EMPTY_FAB_FORM);
  const [savingFab, setSavingFab] = useState(false);

  const [processingId, setProcessingId] = useState<string | null>(null);

  // Settings, Multi-Admin, FAB & Telegram Bot State
  const [siteName, setSiteName] = useState(settings.websiteName);
  const [siteTagline, setSiteTagline] = useState(settings.websiteTagline);
  const [adminEmails, setAdminEmails] = useState<string[]>(
    settings.adminEmails && settings.adminEmails.length > 0
      ? settings.adminEmails
      : ['sayemx690@gmail.com']
  );
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const [tgEnabled, setTgEnabled] = useState(Boolean(settings.telegramBotEnabled));
  const [tgToken, setTgToken] = useState(settings.telegramBotToken || '');
  const [showTgToken, setShowTgToken] = useState(false);
  const [tgAdminIds, setTgAdminIds] = useState<string[]>(settings.telegramAdminIds || []);
  const [newTgAdminId, setNewTgAdminId] = useState('');
  const [testingBot, setTestingBot] = useState(false);

  const [fabEnabled, setFabEnabled] = useState(settings.fabEnabled !== false);
  const [fabAlwaysOpen, setFabAlwaysOpen] = useState(settings.fabAlwaysOpen !== false);

  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSiteName(settings.websiteName);
    setSiteTagline(settings.websiteTagline);
    if (Array.isArray(settings.adminEmails) && settings.adminEmails.length > 0) {
      setAdminEmails(settings.adminEmails);
    }
    setTgEnabled(Boolean(settings.telegramBotEnabled));
    setTgToken(settings.telegramBotToken || '');
    setTgAdminIds(Array.isArray(settings.telegramAdminIds) ? settings.telegramAdminIds : []);
    setFabEnabled(settings.fabEnabled !== false);
    setFabAlwaysOpen(settings.fabAlwaysOpen !== false);
  }, [settings]);

  const userMap = useMemo(() => {
    const map = new Map<string, UserProfile>();
    users.forEach((u) => map.set(u.uid, u));
    return map;
  }, [users]);

  const orderCountByUser = useMemo(() => {
    const counts = new Map<string, number>();
    orders.forEach((o) => {
      counts.set(o.uid, (counts.get(o.uid) || 0) + 1);
    });
    return counts;
  }, [orders]);

  const stats = useMemo(() => {
    const runningOrders = orders.filter((o) => o.status === 'Running').length;
    const completedOrders = orders.filter((o) => o.status === 'Complete').length;
    const pendingDeposits = deposits.filter((d) => d.status === 'Pending').length;
    const totalRevenue = orders.reduce((acc, o) => acc + Number(o.price || 0), 0);
    return {
      totalUsers: users.length,
      totalOrders: orders.length,
      runningOrders,
      completedOrders,
      pendingDeposits,
      totalRevenue,
    };
  }, [users, orders, deposits]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'All' && o.status !== orderFilter) return false;
      if (!q) return true;
      const buyer = userMap.get(o.uid);
      return (
        o.packageName.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        (o.gameUid || '').toLowerCase().includes(q) ||
        (buyer?.name || '').toLowerCase().includes(q) ||
        (buyer?.email || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, orderQuery, userMap]);

  const filteredDeposits = useMemo(() => {
    return deposits.filter((d) => (depositFilter === 'All' ? true : d.status === depositFilter));
  }, [deposits, depositFilter]);

  // Merge rich details from deposits & orders into transactions so both new and legacy records show full details
  const enrichedTransactions = useMemo(() => {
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
              d.uid === tx.uid &&
              d.amount === tx.amount &&
              Math.abs(d.createdAt - tx.createdAt) < 120_000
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
              o.uid === tx.uid &&
              o.price === tx.amount &&
              Math.abs(o.createdAt - tx.createdAt) < 10_000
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

    // Include any unlinked deposits (e.g. older pending/rejected requests before linking)
    const unlinkedDeposits: TransactionItem[] = deposits
      .filter(
        (d) =>
          !existingDepIds.has(d.id) &&
          !(d.transactionId && existingTxIds.has(d.transactionId)) &&
          !enriched.some(
            (tx) =>
              tx.type === 'Deposit' &&
              tx.uid === d.uid &&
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

  const filteredTransactions = useMemo(() => {
    const q = txQuery.trim().toLowerCase();
    return enrichedTransactions.filter((tx) => {
      if (txFilter !== 'All' && tx.type !== txFilter) return false;
      if (!q) return true;
      const u = userMap.get(tx.uid);
      return (
        (u?.name || '').toLowerCase().includes(q) ||
        (u?.email || '').toLowerCase().includes(q) ||
        (tx.trxId || '').toLowerCase().includes(q) ||
        (tx.method || '').toLowerCase().includes(q) ||
        (tx.gameUid || '').toLowerCase().includes(q) ||
        (tx.packageName || '').toLowerCase().includes(q) ||
        (tx.orderId || '').toLowerCase().includes(q) ||
        (tx.depositId || '').toLowerCase().includes(q) ||
        tx.id.toLowerCase().includes(q)
      );
    });
  }, [enrichedTransactions, txFilter, txQuery, userMap]);

  const userTotalsMap = useMemo(() => {
    const map = new Map<
      string,
      { totalDeposited: number; totalSpent: number; pendingDeposits: number }
    >();
    const ensure = (uid: string) => {
      let entry = map.get(uid);
      if (!entry) {
        entry = { totalDeposited: 0, totalSpent: 0, pendingDeposits: 0 };
        map.set(uid, entry);
      }
      return entry;
    };

    deposits.forEach((d) => {
      const entry = ensure(d.uid);
      if (d.status === 'Approved') {
        entry.totalDeposited += Number(d.amount || 0);
      } else if (d.status === 'Pending') {
        entry.pendingDeposits += 1;
      }
    });

    orders.forEach((o) => {
      const entry = ensure(o.uid);
      entry.totalSpent += Number(o.price || 0);
    });

    return map;
  }, [deposits, orders]);

  const selectedUserForDetails = useMemo(
    () => (selectedUserUid ? users.find((u) => u.uid === selectedUserUid) || null : null),
    [selectedUserUid, users]
  );

  const selectedUserHistory = useMemo(
    () =>
      selectedUserUid
        ? enrichedTransactions.filter((tx) => tx.uid === selectedUserUid)
        : [],
    [selectedUserUid, enrichedTransactions]
  );

  const selectedUserOrders = useMemo(
    () => (selectedUserUid ? orders.filter((o) => o.uid === selectedUserUid) : []),
    [selectedUserUid, orders]
  );

  const selectedUserDeposits = useMemo(
    () => (selectedUserUid ? deposits.filter((d) => d.uid === selectedUserUid) : []),
    [selectedUserUid, deposits]
  );

  const buildSettingsPayload = (
    overrides?: Partial<SiteSettings>
  ): SiteSettings => ({
    websiteName: siteName.trim() || 'SM FF LIKE BD',
    websiteTagline: siteTagline.trim() || 'FREE FIRE LIKE BUY WEBSITE',
    adminEmails: adminEmails.length > 0 ? adminEmails : ['sayemx690@gmail.com'],
    telegramBotEnabled: tgEnabled,
    telegramBotToken: tgToken.trim(),
    telegramAdminIds: tgAdminIds,
    fabEnabled,
    fabAlwaysOpen,
    ...overrides,
  });

  // Floating FAB Modal Handlers
  const openAddFab = () => {
    const maxOrder = fabItems.reduce((max, item) => Math.max(max, item.order), -1);
    setFabForm({
      ...EMPTY_FAB_FORM,
      order: maxOrder + 1,
    });
    setFabModalOpen(true);
  };

  const openEditFab = (item: FabItem) => {
    setFabForm({
      id: item.id,
      label: item.label,
      url: item.url,
      icon: item.icon,
      color: item.color,
      visible: item.visible,
      order: item.order,
    });
    setFabModalOpen(true);
  };

  const handleSaveFab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fabForm.label.trim() || !fabForm.url.trim()) return;
    setSavingFab(true);
    try {
      if (fabForm.id) {
        await onUpdateFabItem({
          id: fabForm.id,
          label: fabForm.label.trim(),
          url: fabForm.url.trim(),
          icon: fabForm.icon,
          color: fabForm.color,
          visible: fabForm.visible,
          order: fabForm.order,
        });
      } else {
        await onCreateFabItem({
          label: fabForm.label.trim(),
          url: fabForm.url.trim(),
          icon: fabForm.icon,
          color: fabForm.color,
          visible: fabForm.visible,
          order: fabForm.order,
        });
      }
      setFabModalOpen(false);
    } finally {
      setSavingFab(false);
    }
  };

  // Package Modal Handlers
  const openAddPackage = () => {
    setPkgForm(EMPTY_PKG_FORM);
    setNewBenefit('');
    setPkgModalOpen(true);
  };

  const openEditPackage = (pkg: PackageItem) => {
    setPkgForm({
      id: pkg.id,
      title: pkg.title,
      price: String(pkg.price),
      limit: String(pkg.limit),
      durationDays: String(pkg.durationDays || 7),
      unlimited: pkg.unlimited,
      benefits: pkg.benefits.length > 0 ? [...pkg.benefits] : [],
      active: pkg.active,
    });
    setNewBenefit('');
    setPkgModalOpen(true);
  };

  const handleAddBenefitPoint = () => {
    const trimmed = newBenefit.trim();
    if (!trimmed) return;
    setPkgForm((prev) => ({
      ...prev,
      benefits: [...prev.benefits, trimmed],
    }));
    setNewBenefit('');
  };

  const handleRemoveBenefitPoint = (index: number) => {
    setPkgForm((prev) => ({
      ...prev,
      benefits: prev.benefits.filter((_, i) => i !== index),
    }));
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(pkgForm.price);
    const limitNum = pkgForm.unlimited ? 0 : Math.max(1, Number(pkgForm.limit || 1));
    const durationNum = Math.max(1, Math.round(Number(pkgForm.durationDays || 7)));
    if (!pkgForm.title.trim() || !Number.isFinite(priceNum) || priceNum < 0) return;

    const cleanBenefits = pkgForm.benefits.map((b) => b.trim()).filter(Boolean);
    setSavingPkg(true);
    try {
      if (pkgForm.id) {
        await onUpdatePackage({
          id: pkgForm.id,
          title: pkgForm.title.trim(),
          price: priceNum,
          limit: limitNum,
          durationDays: durationNum,
          unlimited: pkgForm.unlimited,
          benefits: cleanBenefits,
          active: pkgForm.active,
        });
      } else {
        await onCreatePackage({
          title: pkgForm.title.trim(),
          price: priceNum,
          limit: limitNum,
          durationDays: durationNum,
          unlimited: pkgForm.unlimited,
          benefits: cleanBenefits,
          active: pkgForm.active,
        });
      }
      setPkgModalOpen(false);
    } finally {
      setSavingPkg(false);
    }
  };

  // Payment Method Handlers
  const openAddPaymentMethod = () => {
    setPmForm(EMPTY_PM_FORM);
    setPmModalOpen(true);
  };

  const openEditPaymentMethod = (pm: PaymentMethodItem) => {
    setPmForm({
      id: pm.id,
      name: pm.name,
      number: pm.number,
      accountType: pm.accountType || '',
      active: pm.active,
    });
    setPmModalOpen(true);
  };

  const handleSavePaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pmForm.name.trim() || !pmForm.number.trim()) return;
    setSavingPm(true);
    try {
      if (pmForm.id) {
        await onUpdatePaymentMethod({
          id: pmForm.id,
          name: pmForm.name.trim(),
          number: pmForm.number.trim(),
          accountType: pmForm.accountType.trim(),
          active: pmForm.active,
        });
      } else {
        await onCreatePaymentMethod({
          name: pmForm.name.trim(),
          number: pmForm.number.trim(),
          accountType: pmForm.accountType.trim(),
          active: pmForm.active,
        });
      }
      setPmModalOpen(false);
    } finally {
      setSavingPm(false);
    }
  };

  // Multi-Admin Email Handlers
  const handleAddAdminEmail = async () => {
    const clean = newAdminEmail.trim().toLowerCase();
    if (!clean || !clean.includes('@')) return;
    if (adminEmails.includes(clean)) {
      setNewAdminEmail('');
      return;
    }
    const updated = [...adminEmails, clean];
    setAdminEmails(updated);
    setNewAdminEmail('');
    setSavingSettings(true);
    try {
      await onSaveSettings(buildSettingsPayload({ adminEmails: updated }));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRemoveAdminEmail = async (emailToRemove: string) => {
    if (emailToRemove === 'sayemx690@gmail.com') return;
    const updated = adminEmails.filter((e) => e !== emailToRemove);
    const nextEmails = updated.length > 0 ? updated : ['sayemx690@gmail.com'];
    setAdminEmails(nextEmails);
    setSavingSettings(true);
    try {
      await onSaveSettings(buildSettingsPayload({ adminEmails: nextEmails }));
    } finally {
      setSavingSettings(false);
    }
  };

  // Telegram Admin ID Handlers
  const handleAddTgAdminId = async () => {
    const clean = newTgAdminId.trim();
    if (!clean) return;
    if (tgAdminIds.includes(clean)) {
      setNewTgAdminId('');
      return;
    }
    const updated = [...tgAdminIds, clean];
    setTgAdminIds(updated);
    setNewTgAdminId('');
    setSavingSettings(true);
    try {
      await onSaveSettings(buildSettingsPayload({ telegramAdminIds: updated }));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRemoveTgAdminId = async (idToRemove: string) => {
    const updated = tgAdminIds.filter((id) => id !== idToRemove);
    setTgAdminIds(updated);
    setSavingSettings(true);
    try {
      await onSaveSettings(buildSettingsPayload({ telegramAdminIds: updated }));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings(buildSettingsPayload());
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestBot = async () => {
    setTestingBot(true);
    try {
      await onTestTelegramBot(tgToken, tgAdminIds);
    } finally {
      setTestingBot(false);
    }
  };

  const handleAction = async (id: string, fn: () => Promise<void>) => {
    setProcessingId(id);
    try {
      await fn();
    } finally {
      setProcessingId(null);
    }
  };

  const navTabs: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'packages',
      label: 'Packages',
      icon: <Package className="w-4 h-4" />,
      count: packages.length,
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: <ShoppingBag className="w-4 h-4" />,
      count: stats.runningOrders,
    },
    {
      id: 'deposits',
      label: 'Deposits',
      icon: <CreditCard className="w-4 h-4" />,
      count: stats.pendingDeposits,
    },
    {
      id: 'transactions',
      label: 'History',
      icon: <History className="w-4 h-4" />,
      count: enrichedTransactions.length,
    },
    {
      id: 'payments',
      label: 'Methods',
      icon: <Wallet className="w-4 h-4" />,
      count: paymentMethods.filter((m) => m.active).length,
    },
    {
      id: 'fab',
      label: 'Floating FAB',
      icon: <Layers className="w-4 h-4" />,
      count: fabItems.filter((f) => f.visible).length,
    },
    { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" />, count: users.length },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-5 lg:gap-6 items-start">
      {/* Admin Sidebar / Mobile Tab Scroller */}
      <aside className="w-full lg:w-60 shrink-0 lg:sticky lg:top-24 min-w-0">
        <div className="rounded-3xl border border-neutral-200/90 bg-white p-2 lg:p-3">
          <div className="hidden lg:block px-3 py-2 mb-1">
            <p className="text-xs font-semibold text-red-600">Administration</p>
            <h1 className="font-display text-lg font-bold text-neutral-950">Control Panel</h1>
          </div>

          <nav
            aria-label="Admin sections"
            className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar"
          >
            {navTabs.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[42px] px-3 sm:px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-medium flex items-center justify-between gap-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-white/90' : 'text-neutral-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="flex-1 min-w-0 w-full space-y-6">
        {/* 1. DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-5 sm:space-y-6">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                Dashboard
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                Real-time overview of users, orders, pending deposits, and revenue.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
              {[
                { label: 'Total Users', value: stats.totalUsers.toLocaleString(), accent: false },
                { label: 'Total Orders', value: stats.totalOrders.toLocaleString(), accent: false },
                {
                  label: 'Running Orders',
                  value: stats.runningOrders.toLocaleString(),
                  accent: true,
                },
                {
                  label: 'Completed Orders',
                  value: stats.completedOrders.toLocaleString(),
                  accent: false,
                },
                {
                  label: 'Pending Deposits',
                  value: stats.pendingDeposits.toLocaleString(),
                  accent: stats.pendingDeposits > 0,
                },
                {
                  label: 'Total Revenue',
                  value: formatCurrency(stats.totalRevenue),
                  accent: true,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-6"
                >
                  <p className="text-xs font-medium text-neutral-500">{card.label}</p>
                  <p
                    className={`mt-1.5 sm:mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${
                      card.accent ? 'text-red-600' : 'text-neutral-950'
                    }`}
                  >
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Quick Action Queues */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
              <div className="rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-6 min-w-0">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h3 className="font-display text-sm sm:text-base font-bold text-neutral-950">
                    Pending Deposit Queue
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab('deposits')}
                    className="text-xs font-semibold text-red-600 hover:underline cursor-pointer shrink-0"
                  >
                    View all
                  </button>
                </div>
                {deposits.filter((d) => d.status === 'Pending').length === 0 ? (
                  <p className="text-xs sm:text-sm text-neutral-500 py-4">
                    No pending deposit requests.
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-200/70">
                    {deposits
                      .filter((d) => d.status === 'Pending')
                      .slice(0, 4)
                      .map((dep) => (
                        <div
                          key={dep.id}
                          className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-neutral-950 truncate">
                              {userMap.get(dep.uid)?.name || 'User'} · {dep.method}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-mono text-neutral-600 break-all">
                                {dep.trxId}
                              </span>
                              <CopyButton value={dep.trxId} label="Copy" />
                            </div>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                            <span className="text-sm font-bold text-neutral-950 tabular-nums">
                              {formatCurrency(dep.amount)}
                            </span>
                            <button
                              type="button"
                              disabled={processingId === dep.id}
                              onClick={() => handleAction(dep.id, () => onApproveDeposit(dep))}
                              className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {processingId === dep.id ? (
                                <ActionSpinner className="w-3.5 h-3.5" />
                              ) : null}
                              <span>Approve</span>
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-6 min-w-0">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h3 className="font-display text-sm sm:text-base font-bold text-neutral-950">
                    Running Orders Queue
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-red-600 hover:underline cursor-pointer shrink-0"
                  >
                    View all
                  </button>
                </div>
                {orders.filter((o) => o.status === 'Running').length === 0 ? (
                  <p className="text-xs sm:text-sm text-neutral-500 py-4">
                    No running orders right now.
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-200/70">
                    {orders
                      .filter((o) => o.status === 'Running')
                      .slice(0, 4)
                      .map((order) => (
                        <div
                          key={order.id}
                          className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-neutral-950 truncate">
                              {order.packageName}
                            </p>
                            {order.gameUid ? (
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-mono font-semibold text-neutral-800 break-all">
                                  UID: {order.gameUid}
                                </span>
                                <CopyButton value={order.gameUid} label="Copy UID" />
                              </div>
                            ) : (
                              <p className="text-xs text-neutral-500 truncate">
                                {userMap.get(order.uid)?.email || order.uid}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={processingId === order.id}
                            onClick={() =>
                              handleAction(order.id, () =>
                                onUpdateOrderStatus(order.id, 'Complete')
                              )
                            }
                            className="min-h-[36px] px-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {processingId === order.id ? (
                              <ActionSpinner className="w-3.5 h-3.5" />
                            ) : null}
                            <span>Mark Complete</span>
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. PACKAGE MANAGEMENT */}
        {tab === 'packages' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                  Package Management
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                  Set package duration in days for auto-completion, daily limits, and unlimited
                  switches.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddPackage}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Add Package</span>
              </button>
            </div>

            {packages.length === 0 ? (
              <div className="rounded-3xl border border-neutral-200 bg-white p-8 sm:p-10 text-center">
                <p className="text-sm font-medium text-neutral-700">No packages created yet.</p>
                <button
                  type="button"
                  onClick={openAddPackage}
                  className="mt-4 min-h-[44px] px-4 py-2 rounded-2xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Create First Package
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-base sm:text-lg font-bold text-neutral-950 break-words">
                            {pkg.title}
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                            <span className="font-semibold text-neutral-950 tabular-nums">
                              {formatCurrency(pkg.price)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {pkg.durationDays} {pkg.durationDays === 1 ? 'Day' : 'Days'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {pkg.unlimited ? 'Unlimited' : `Daily Limit: ${pkg.limit}`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                pkg.active
                                  ? 'text-emerald-600 font-medium'
                                  : 'text-red-600 font-medium'
                              }
                            >
                              {pkg.active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditPackage(pkg)}
                            aria-label={`Edit ${pkg.title}`}
                            className="min-h-[38px] min-w-[38px] rounded-xl border border-neutral-200 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={processingId === pkg.id}
                            onClick={() => handleAction(pkg.id, () => onDeletePackage(pkg.id))}
                            aria-label={`Delete ${pkg.title}`}
                            className="min-h-[38px] min-w-[38px] rounded-xl border border-neutral-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 flex items-center justify-center text-neutral-700 cursor-pointer"
                          >
                            {processingId === pkg.id ? (
                              <ActionSpinner className="w-4 h-4" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {pkg.benefits.length > 0 && (
                        <ul className="mt-4 pt-3 border-t border-neutral-200/70 space-y-1.5">
                          {pkg.benefits.map((b, i) => (
                            <li key={i} className="text-xs text-neutral-600 flex items-start gap-2">
                              <Check className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                              <span className="min-w-0 break-words">{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                  All Orders
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                  Copy user Game UIDs and track Running orders with automatic completion timers.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px] sm:flex-initial">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    placeholder="Search UID, order, buyer..."
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    className="min-h-[42px] w-full sm:w-56 pl-9 pr-3 rounded-xl border border-neutral-200 bg-white text-xs text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div className="inline-flex p-1 bg-neutral-100 rounded-xl border border-neutral-200/70">
                  {(['All', 'Running', 'Complete'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setOrderFilter(status)}
                      className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        orderFilter === status
                          ? 'bg-white text-neutral-950 shadow-sm'
                          : 'text-neutral-600 hover:text-neutral-950'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-neutral-200/90 bg-white overflow-hidden">
              {filteredOrders.length === 0 ? (
                <div className="p-8 sm:p-10 text-center text-sm text-neutral-500">
                  No orders match your filter.
                </div>
              ) : (
                <div className="divide-y divide-neutral-200/80">
                  {filteredOrders.map((order) => {
                    const buyer = userMap.get(order.uid);
                    return (
                      <div
                        key={order.id}
                        className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm sm:text-base font-bold text-neutral-950">
                              {order.packageName}
                            </span>
                            <span className="font-mono text-xs text-neutral-500">
                              {shortenId(order.id)}
                            </span>
                          </div>

                          {order.gameUid && (
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1 font-semibold text-neutral-700">
                                <Gamepad2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
                                <span>Game UID:</span>
                              </span>
                              <span className="font-mono font-bold text-neutral-950 break-all">
                                {order.gameUid}
                              </span>
                              <CopyButton value={order.gameUid} label="Copy UID" />
                            </div>
                          )}

                          <p className="text-xs text-neutral-600 break-words">
                            {buyer?.name || 'Unknown User'} ({buyer?.email || order.uid}) ·{' '}
                            {formatDateTime(order.createdAt)}
                            {order.durationDays ? ` · ${order.durationDays}d` : ''}
                            {order.status === 'Running' && order.autoCompleteAt
                              ? ` (Auto-complete ${formatShortDate(order.autoCompleteAt)})`
                              : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-neutral-100">
                          <div className="text-left lg:text-right mr-1">
                            <p className="font-display text-sm font-bold text-neutral-950 tabular-nums">
                              {formatCurrency(order.price)}
                            </p>
                            <p
                              className={`text-xs font-semibold inline-flex items-center gap-1 ${
                                order.status === 'Running' ? 'text-amber-600' : 'text-emerald-600'
                              }`}
                            >
                              {order.status === 'Running' ? (
                                <Clock className="w-3.5 h-3.5" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>{order.status}</span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={order.status === 'Running' || processingId === order.id}
                              onClick={() =>
                                handleAction(order.id, () =>
                                  onUpdateOrderStatus(order.id, 'Running')
                                )
                              }
                              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                                order.status === 'Running'
                                  ? 'border-neutral-200 bg-neutral-100 text-neutral-400 cursor-not-allowed'
                                  : 'border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800'
                              }`}
                            >
                              Mark Running
                            </button>
                            <button
                              type="button"
                              disabled={order.status === 'Complete' || processingId === order.id}
                              onClick={() =>
                                handleAction(order.id, () =>
                                  onUpdateOrderStatus(order.id, 'Complete')
                                )
                              }
                              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                                order.status === 'Complete'
                                  ? 'bg-neutral-100 text-neutral-400 border border-neutral-200 cursor-not-allowed'
                                  : 'bg-red-600 hover:bg-red-700 text-white'
                              }`}
                            >
                              {processingId === order.id ? (
                                <ActionSpinner className="w-3.5 h-3.5" />
                              ) : null}
                              <span>Mark Complete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. DEPOSIT REQUESTS */}
        {tab === 'deposits' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                  Deposit Requests
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                  Copy TrxID with one click and approve to credit the user wallet automatically.
                </p>
              </div>

              <div className="inline-flex flex-wrap p-1 bg-neutral-100 rounded-xl border border-neutral-200/70 self-start">
                {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setDepositFilter(status)}
                    className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      depositFilter === status
                        ? 'bg-white text-neutral-950 shadow-sm'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-neutral-200/90 bg-white overflow-hidden">
              {filteredDeposits.length === 0 ? (
                <div className="p-8 sm:p-10 text-center text-sm text-neutral-500">
                  No deposit requests found.
                </div>
              ) : (
                <div className="divide-y divide-neutral-200/80">
                  {filteredDeposits.map((dep) => {
                    const requester = userMap.get(dep.uid);
                    return (
                      <div
                        key={dep.id}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-bold text-neutral-950 tabular-nums">
                              {formatCurrency(dep.amount)}
                            </span>
                            <span className="text-xs font-semibold text-neutral-700">
                              via {dep.method}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-neutral-500">TrxID:</span>
                            <span className="font-mono font-semibold text-neutral-900 break-all">
                              {dep.trxId}
                            </span>
                            <CopyButton value={dep.trxId} label="Copy TrxID" />
                          </div>

                          <p className="text-xs text-neutral-600 break-words">
                            {requester?.name || 'User'} ({requester?.email || dep.uid}) ·{' '}
                            {formatDateTime(dep.createdAt)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
                          {dep.status === 'Pending' ? (
                            <>
                              <button
                                type="button"
                                disabled={processingId === dep.id}
                                onClick={() => handleAction(dep.id, () => onRejectDeposit(dep))}
                                className="min-h-[40px] px-3.5 rounded-xl border border-neutral-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-xs font-semibold text-neutral-700 transition-colors cursor-pointer"
                              >
                                Reject
                              </button>
                              <button
                                type="button"
                                disabled={processingId === dep.id}
                                onClick={() => handleAction(dep.id, () => onApproveDeposit(dep))}
                                className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                {processingId === dep.id ? (
                                  <ActionSpinner className="w-3.5 h-3.5" />
                                ) : null}
                                <span>Approve</span>
                              </button>
                            </>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                dep.status === 'Approved' ? 'text-emerald-600' : 'text-red-600'
                              }`}
                            >
                              {dep.status === 'Approved' ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <XCircle className="w-4 h-4" />
                              )}
                              <span>{dep.status}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4B. ALL TRANSACTION HISTORY (Deposits + Purchases with Full Details) */}
        {tab === 'transactions' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                  All Transaction History
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                  Complete details of every deposit (method, TrxID, amount) and package purchase
                  (package, Game UID, duration).
                </p>
              </div>

              <div className="inline-flex p-1 bg-neutral-100 rounded-2xl border border-neutral-200/70 self-start">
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
                    onClick={() => setTxFilter(item.id)}
                    className={`min-h-[36px] px-3 sm:px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      txFilter === item.id
                        ? 'bg-white text-neutral-950 shadow-sm'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by user name, email, TrxID, Game UID, method, or package..."
                value={txQuery}
                onChange={(e) => setTxQuery(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-neutral-200 bg-white pl-10 pr-4 text-xs sm:text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-red-600"
              />
            </div>

            <div className="rounded-3xl border border-neutral-200/90 bg-white overflow-hidden">
              {filteredTransactions.length === 0 ? (
                <div className="p-8 sm:p-10 text-center text-sm text-neutral-500">
                  No matching transactions found.
                </div>
              ) : (
                <div className="divide-y divide-neutral-200/80">
                  {filteredTransactions.map((tx) => {
                    const buyer = userMap.get(tx.uid);
                    const isDeposit = tx.type === 'Deposit';
                    return (
                      <div
                        key={tx.id}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 hover:bg-neutral-50/50 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div
                            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              isDeposit
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-red-50 text-red-600'
                            }`}
                          >
                            {isDeposit ? (
                              <ArrowDownLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="font-display text-sm sm:text-base font-bold text-neutral-950">
                                {isDeposit
                                  ? `Deposit${tx.method ? ` · ${tx.method}` : ''}`
                                  : tx.packageName || 'Package Purchase'}
                              </span>
                              <span className="font-mono text-[11px] text-neutral-400">
                                {shortenId(tx.orderId || tx.depositId || tx.id)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600">
                              <span className="font-semibold text-neutral-900">
                                {buyer?.name || 'User'}
                              </span>
                              <span className="text-neutral-400">·</span>
                              <span className="break-all">{buyer?.email || tx.uid}</span>
                              {buyer && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedUserUid(buyer.uid);
                                    setUserDetailTab('history');
                                  }}
                                  className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                                >
                                  View User
                                </button>
                              )}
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
                              {!isDeposit && tx.durationDays
                                ? ` · ${tx.durationDays} Days`
                                : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0 pl-12 sm:pl-0">
                          <span
                            className={`font-display text-sm sm:text-base font-bold tabular-nums ${
                              isDeposit && tx.status === 'Completed'
                                ? 'text-emerald-600'
                                : 'text-neutral-950'
                            }`}
                          >
                            {isDeposit ? '+' : '-'}
                            {formatCurrency(tx.amount)}
                          </span>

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
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. PAYMENT METHODS (bKash / Nagad / Custom Methods + Numbers + On/Off Switch) */}
        {tab === 'payments' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                  Payment Methods
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                  Add bKash, Nagad, Rocket or any payment method, edit numbers, and toggle On/Off.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddPaymentMethod}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Add Payment Method</span>
              </button>
            </div>

            {paymentMethods.length === 0 ? (
              <div className="rounded-3xl border border-neutral-200 bg-white p-8 sm:p-10 text-center">
                <p className="text-sm font-medium text-neutral-700">No payment methods yet.</p>
                <button
                  type="button"
                  onClick={openAddPaymentMethod}
                  className="mt-4 min-h-[44px] px-4 py-2 rounded-2xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Add First Payment Method
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paymentMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className="rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-base sm:text-lg font-bold text-neutral-950 truncate">
                          {pm.name}
                        </h3>
                        <p className="mt-1 font-mono text-sm font-semibold text-neutral-900 break-all">
                          {pm.number}
                        </p>
                        {pm.accountType && (
                          <p className="mt-0.5 text-xs text-neutral-500">{pm.accountType}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPaymentMethod(pm)}
                          aria-label={`Edit ${pm.name}`}
                          className="min-h-[38px] min-w-[38px] rounded-xl border border-neutral-200 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={processingId === pm.id}
                          onClick={() => handleAction(pm.id, () => onDeletePaymentMethod(pm.id))}
                          aria-label={`Delete ${pm.name}`}
                          className="min-h-[38px] min-w-[38px] rounded-xl border border-neutral-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 flex items-center justify-center text-neutral-700 cursor-pointer"
                        >
                          {processingId === pm.id ? (
                            <ActionSpinner className="w-4 h-4" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <Switch
                      checked={pm.active}
                      disabled={processingId === pm.id}
                      label={pm.active ? 'Method Active (Visible to users)' : 'Method Disabled'}
                      onChange={(nextActive) =>
                        handleAction(pm.id, () =>
                          onUpdatePaymentMethod({ ...pm, active: nextActive })
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5B. MULTI-FAB FLOATING BUTTON MANAGER */}
        {tab === 'fab' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                  Floating FAB Icons
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                  Manage multi-FAB buttons stacked one above another, edit links, reorder, and
                  toggle visibility On/Off.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddFab}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Add FAB Icon</span>
              </button>
            </div>

            {/* Global Visibility & Stack Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <Switch
                checked={fabEnabled}
                disabled={processingId === 'fab-toggle'}
                label={fabEnabled ? 'Floating FAB Visible' : 'Floating FAB Hidden'}
                description="Show or hide all floating buttons on the website"
                onChange={(next) => {
                  setFabEnabled(next);
                  handleAction('fab-toggle', () =>
                    onSaveSettings(buildSettingsPayload({ fabEnabled: next }))
                  );
                }}
              />
              <Switch
                checked={fabAlwaysOpen}
                disabled={processingId === 'fab-stack'}
                label={fabAlwaysOpen ? 'Always Stacked Vertically' : 'Expand on Tap'}
                description="Keep multi-FAB icons visible one above another or expand on click"
                onChange={(next) => {
                  setFabAlwaysOpen(next);
                  handleAction('fab-stack', () =>
                    onSaveSettings(buildSettingsPayload({ fabAlwaysOpen: next }))
                  );
                }}
              />
            </div>

            {fabItems.length === 0 ? (
              <div className="rounded-3xl border border-neutral-200 bg-white p-8 sm:p-10 text-center">
                <p className="text-sm font-medium text-neutral-700">No floating FAB buttons yet.</p>
                <button
                  type="button"
                  onClick={openAddFab}
                  className="mt-4 min-h-[44px] px-4 py-2 rounded-2xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Add First FAB Button
                </button>
              </div>
            ) : (
              <div className="rounded-3xl border border-neutral-200/90 bg-white divide-y divide-neutral-200/80 overflow-hidden">
                {fabItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <span
                        style={{ backgroundColor: item.color || '#DC2626' }}
                        className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <FabSvgIcon type={item.icon} className="w-5 h-5" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-sm sm:text-base font-bold text-neutral-950 truncate">
                            {item.label}
                          </h3>
                          <span
                            className={`text-[11px] font-semibold ${
                              item.visible ? 'text-emerald-600' : 'text-neutral-400'
                            }`}
                          >
                            {item.visible ? 'Visible' : 'Hidden'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-mono text-neutral-500 truncate flex items-center gap-1">
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.url}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                      {/* Reorder Buttons */}
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0 || processingId === item.id}
                          onClick={() =>
                            handleAction(item.id, () =>
                              onSwapFabOrder(item, fabItems[idx - 1])
                            )
                          }
                          aria-label={`Move ${item.label} up`}
                          className="min-h-[36px] min-w-[36px] rounded-xl border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 flex items-center justify-center text-neutral-700 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === fabItems.length - 1 || processingId === item.id}
                          onClick={() =>
                            handleAction(item.id, () =>
                              onSwapFabOrder(item, fabItems[idx + 1])
                            )
                          }
                          aria-label={`Move ${item.label} down`}
                          className="min-h-[36px] min-w-[36px] rounded-xl border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 flex items-center justify-center text-neutral-700 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Visibility Toggle */}
                      <button
                        type="button"
                        disabled={processingId === item.id}
                        onClick={() =>
                          handleAction(item.id, () =>
                            onUpdateFabItem({ ...item, visible: !item.visible })
                          )
                        }
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                          item.visible
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                        }`}
                      >
                        {item.visible ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>On</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Off</span>
                          </>
                        )}
                      </button>

                      {/* Edit & Delete */}
                      <button
                        type="button"
                        onClick={() => openEditFab(item)}
                        aria-label={`Edit ${item.label}`}
                        className="min-h-[36px] min-w-[36px] rounded-xl border border-neutral-200 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={processingId === item.id}
                        onClick={() => handleAction(item.id, () => onDeleteFabItem(item.id))}
                        aria-label={`Delete ${item.label}`}
                        className="min-h-[36px] min-w-[36px] rounded-xl border border-neutral-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 flex items-center justify-center text-neutral-700 cursor-pointer"
                      >
                        {processingId === item.id ? (
                          <ActionSpinner className="w-4 h-4" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 6. USERS */}
        {tab === 'users' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                Users & Multi-Admin
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                Registered users, wallet balances, total orders, and instant Admin role assignment.
              </p>
            </div>

            <div className="rounded-3xl border border-neutral-200/90 bg-white overflow-hidden">
              {users.length === 0 ? (
                <div className="p-8 sm:p-10 text-center text-sm text-neutral-500">
                  No users found.
                </div>
              ) : (
                <>
                  {/* Mobile Card List (300px - 767px) */}
                  <div className="md:hidden divide-y divide-neutral-200/80">
                    {users.map((u) => {
                      const totalOrders = orderCountByUser.get(u.uid) || 0;
                      const totals = userTotalsMap.get(u.uid) || {
                        totalDeposited: 0,
                        totalSpent: 0,
                        pendingDeposits: 0,
                      };
                      const isThisAdmin =
                        u.role === 'admin' ||
                        u.email.toLowerCase() === 'sayemx690@gmail.com' ||
                        adminEmails.includes(u.email.toLowerCase());
                      return (
                        <div key={u.uid} className="p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-neutral-950 truncate">
                                {u.name}
                              </p>
                              <p className="text-xs text-neutral-500 break-all">{u.email}</p>
                            </div>
                            <span className="font-display text-sm font-bold text-neutral-950 tabular-nums shrink-0">
                              {formatCurrency(u.wallet)}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] bg-neutral-50 rounded-xl p-2.5 border border-neutral-200/60">
                            <div>
                              <span className="text-neutral-500">Deposited: </span>
                              <span className="font-semibold text-emerald-700 tabular-nums">
                                {formatCurrency(totals.totalDeposited)}
                              </span>
                            </div>
                            <div>
                              <span className="text-neutral-500">Orders: </span>
                              <span className="font-semibold text-neutral-900 tabular-nums">
                                {totalOrders} ({formatCurrency(totals.totalSpent)})
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-1">
                            <span>Joined {formatShortDate(u.createdAt)}</span>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedUserUid(u.uid);
                                  setUserDetailTab('history');
                                }}
                                className="min-h-[34px] px-3 rounded-xl text-xs font-semibold border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-red-600" />
                                <span>Details</span>
                              </button>

                              {u.uid === currentUserUid ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                                  <Shield className="w-3.5 h-3.5" />
                                  <span>Admin (You)</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={processingId === u.uid}
                                  onClick={() =>
                                    handleAction(u.uid, () =>
                                      onToggleUserAdmin(u.uid, !isThisAdmin)
                                    )
                                  }
                                  className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                    isThisAdmin
                                      ? 'border-red-200 bg-red-50 text-red-700'
                                      : 'border-neutral-200 bg-white text-neutral-700'
                                  }`}
                                >
                                  {isThisAdmin ? 'Admin' : 'Make Admin'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table (>= 768px) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-200/80 text-xs font-semibold text-neutral-500 bg-neutral-50/70">
                          <th className="py-3.5 px-5">Name</th>
                          <th className="py-3.5 px-5">Email</th>
                          <th className="py-3.5 px-5 text-right">Wallet Balance</th>
                          <th className="py-3.5 px-5 text-right">Total Deposited</th>
                          <th className="py-3.5 px-5 text-right">Orders</th>
                          <th className="py-3.5 px-5">Join Date</th>
                          <th className="py-3.5 px-5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200/70 text-sm">
                        {users.map((u) => {
                          const totalOrders = orderCountByUser.get(u.uid) || 0;
                          const totals = userTotalsMap.get(u.uid) || {
                            totalDeposited: 0,
                            totalSpent: 0,
                            pendingDeposits: 0,
                          };
                          const isThisAdmin =
                            u.role === 'admin' ||
                            u.email.toLowerCase() === 'sayemx690@gmail.com' ||
                            adminEmails.includes(u.email.toLowerCase());
                          return (
                            <tr key={u.uid} className="hover:bg-neutral-50/60 transition-colors">
                              <td className="py-3.5 px-5 font-semibold text-neutral-950 whitespace-nowrap">
                                {u.name}
                              </td>
                              <td className="py-3.5 px-5 text-neutral-600 whitespace-nowrap">
                                {u.email}
                              </td>
                              <td className="py-3.5 px-5 text-right font-semibold text-neutral-950 tabular-nums whitespace-nowrap">
                                {formatCurrency(u.wallet)}
                              </td>
                              <td className="py-3.5 px-5 text-right font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                                {formatCurrency(totals.totalDeposited)}
                              </td>
                              <td className="py-3.5 px-5 text-right text-neutral-700 tabular-nums whitespace-nowrap">
                                {totalOrders}
                              </td>
                              <td className="py-3.5 px-5 text-neutral-500 whitespace-nowrap">
                                {formatShortDate(u.createdAt)}
                              </td>
                              <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedUserUid(u.uid);
                                      setUserDetailTab('history');
                                    }}
                                    className="min-h-[34px] px-3 rounded-xl text-xs font-semibold border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-red-600" />
                                    <span>Details</span>
                                  </button>

                                  {u.uid === currentUserUid ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 px-2">
                                      <Shield className="w-3.5 h-3.5" />
                                      <span>You</span>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={processingId === u.uid}
                                      onClick={() =>
                                        handleAction(u.uid, () =>
                                          onToggleUserAdmin(u.uid, !isThisAdmin)
                                        )
                                      }
                                      className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                                        isThisAdmin
                                          ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                                      }`}
                                    >
                                      {processingId === u.uid ? (
                                        <ActionSpinner className="w-3 h-3" />
                                      ) : null}
                                      <span>{isThisAdmin ? 'Admin' : 'Make Admin'}</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* 7. SETTINGS, MULTI-ADMIN & TELEGRAM BOT */}
        {tab === 'settings' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950">
                Settings, Multi-Admin & Telegram Bot
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-neutral-600">
                Configure website branding, multiple administrators, and live Telegram Bot alerts.
              </p>
            </div>

            {/* Website Name & Tagline */}
            <form
              onSubmit={handleSettingsSubmit}
              className="rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-6 space-y-5"
            >
              <div>
                <label
                  htmlFor="setting-website-name"
                  className="block text-xs font-semibold text-neutral-700 mb-1.5"
                >
                  Website Name
                </label>
                <input
                  id="setting-website-name"
                  type="text"
                  required
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-950 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-website-tagline"
                  className="block text-xs font-semibold text-neutral-700 mb-1.5"
                >
                  Website Tagline
                </label>
                <input
                  id="setting-website-tagline"
                  type="text"
                  required
                  value={siteTagline}
                  onChange={(e) => setSiteTagline(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-950 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="min-h-[46px] px-6 rounded-2xl bg-red-600 hover:bg-red-700 active:scale-[0.98] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {savingSettings ? (
                  <>
                    <ActionSpinner className="w-4 h-4" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Website Settings</span>
                )}
              </button>
            </form>

            {/* Telegram Bot Notification Configuration */}
            <section className="rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <Bot className="w-5 h-5 text-red-600 shrink-0" />
                <div>
                  <h3 className="font-display text-base font-bold text-neutral-950">
                    Telegram Bot Notifications
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Send instant title-only alerts (New Order / New Deposit) to Telegram admins. All
                    full details remain strictly inside the Admin Panel.
                  </p>
                </div>
              </div>

              <Switch
                checked={tgEnabled}
                onChange={setTgEnabled}
                label="Telegram Bot Alerts"
                description="Notify admins on Telegram with New Order & New Deposit title alerts"
              />

              <div>
                <label
                  htmlFor="tg-bot-token"
                  className="block text-xs font-semibold text-neutral-700 mb-1.5"
                >
                  Telegram Bot Token
                </label>
                <div className="relative flex items-center">
                  <input
                    id="tg-bot-token"
                    type={showTgToken ? 'text' : 'password'}
                    placeholder="123456789:AAF..."
                    value={tgToken}
                    onChange={(e) => setTgToken(e.target.value)}
                    className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-white pl-3.5 pr-11 text-xs sm:text-sm font-mono text-neutral-950 placeholder:text-neutral-400 placeholder:font-sans focus:outline-none focus:border-red-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowTgToken((v) => !v)}
                    aria-label={showTgToken ? 'Hide Bot Token' : 'Show Bot Token'}
                    className="absolute right-2 min-h-[36px] min-w-[36px] rounded-lg text-neutral-500 hover:text-neutral-800 flex items-center justify-center cursor-pointer"
                  >
                    {showTgToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Multiple Telegram Admin Chat IDs */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-neutral-700">
                  Telegram Admin Chat IDs (Multiple)
                </label>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="Enter Telegram Chat ID (e.g. 584920192 or -100...)"
                    value={newTgAdminId}
                    onChange={(e) => setNewTgAdminId(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTgAdminId();
                      }
                    }}
                    className="flex-1 min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-xs sm:text-sm font-mono text-neutral-950 placeholder:text-neutral-400 placeholder:font-sans focus:outline-none focus:border-red-600"
                  />
                  <button
                    type="button"
                    disabled={savingSettings || !newTgAdminId.trim()}
                    onClick={handleAddTgAdminId}
                    className="min-h-[44px] px-4 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Add Chat ID
                  </button>
                </div>

                {tgAdminIds.length > 0 && (
                  <div className="divide-y divide-neutral-200/70 border border-neutral-200/80 rounded-2xl overflow-hidden">
                    {tgAdminIds.map((chatId) => (
                      <div
                        key={chatId}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm bg-neutral-50/40"
                      >
                        <span className="font-mono font-medium text-neutral-900 truncate">
                          {chatId}
                        </span>
                        <button
                          type="button"
                          disabled={savingSettings}
                          onClick={() => handleRemoveTgAdminId(chatId)}
                          className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() =>
                    handleAction('save-tg', () => onSaveSettings(buildSettingsPayload()))
                  }
                  className="min-h-[44px] px-5 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {processingId === 'save-tg' ? (
                    <ActionSpinner className="w-4 h-4" />
                  ) : null}
                  <span>Save Bot Settings</span>
                </button>

                <button
                  type="button"
                  disabled={testingBot || !tgToken.trim() || tgAdminIds.length === 0}
                  onClick={handleTestBot}
                  className="min-h-[44px] px-4 rounded-2xl border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-50 text-neutral-900 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {testingBot ? (
                    <ActionSpinner className="w-4 h-4" />
                  ) : (
                    <Send className="w-3.5 h-3.5 text-red-600" />
                  )}
                  <span>Send Test Message</span>
                </button>
              </div>
            </section>

            {/* Dedicated Multi-Admin Email Manager */}
            <section className="rounded-3xl border border-neutral-200/90 bg-white p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <UserPlus className="w-5 h-5 text-red-600 shrink-0" />
                <div>
                  <h3 className="font-display text-base font-bold text-neutral-950">
                    Multi-Admin Access (Emails)
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Add Google email addresses to grant Admin Panel access upon sign-in.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  placeholder="Enter Google email (e.g. partner@gmail.com)"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddAdminEmail();
                    }
                  }}
                  className="flex-1 min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-xs sm:text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-red-600"
                />
                <button
                  type="button"
                  disabled={savingSettings || !newAdminEmail.trim()}
                  onClick={handleAddAdminEmail}
                  className="min-h-[44px] px-4 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Add Admin
                </button>
              </div>

              <div className="divide-y divide-neutral-200/70 border border-neutral-200/80 rounded-2xl overflow-hidden">
                {adminEmails.map((email) => {
                  const isPrimary = email === 'sayemx690@gmail.com';
                  return (
                    <div
                      key={email}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm bg-neutral-50/40"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Shield className="w-4 h-4 text-red-600 shrink-0" />
                        <span className="font-medium text-neutral-900 truncate">{email}</span>
                      </div>
                      {isPrimary ? (
                        <span className="text-[11px] font-semibold text-neutral-500 shrink-0">
                          Owner
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={savingSettings}
                          onClick={() => handleRemoveAdminEmail(email)}
                          aria-label={`Remove admin ${email}`}
                          className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Add / Edit Package Modal */}
      <AnimatePresence>
        {pkgModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !savingPkg && setPkgModalOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              className="relative z-10 w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-neutral-200 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 mb-5">
                <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-950">
                  {pkgForm.id ? 'Edit Package' : 'Add New Package'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPkgModalOpen(false)}
                  aria-label="Close package modal"
                  className="min-h-[40px] min-w-[40px] rounded-xl text-neutral-500 hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSavePackage} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 500 Free Fire Likes"
                    value={pkgForm.title}
                    onChange={(e) => setPkgForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm text-neutral-950 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Price (৳)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      required
                      placeholder="99"
                      value={pkgForm.price}
                      onChange={(e) => setPkgForm((p) => ({ ...p, price: e.target.value }))}
                      className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm text-neutral-950 tabular-nums focus:outline-none focus:border-red-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Duration (Days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="7"
                      value={pkgForm.durationDays}
                      onChange={(e) =>
                        setPkgForm((p) => ({ ...p, durationDays: e.target.value }))
                      }
                      className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm text-neutral-950 tabular-nums focus:outline-none focus:border-red-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Daily Limit
                    </label>
                    <input
                      type="number"
                      min="1"
                      disabled={pkgForm.unlimited}
                      required={!pkgForm.unlimited}
                      value={pkgForm.unlimited ? '' : pkgForm.limit}
                      placeholder={pkgForm.unlimited ? 'Unlimited' : '2'}
                      onChange={(e) => setPkgForm((p) => ({ ...p, limit: e.target.value }))}
                      className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm text-neutral-950 tabular-nums disabled:bg-neutral-100 disabled:text-neutral-400 focus:outline-none focus:border-red-600"
                    />
                  </div>
                </div>

                {/* On/Off Switches */}
                <div className="space-y-2.5 pt-1">
                  <Switch
                    checked={pkgForm.unlimited}
                    onChange={(val) => setPkgForm((p) => ({ ...p, unlimited: val }))}
                    label="Unlimited Purchases"
                    description="Allow users to buy this package without a daily cap"
                  />

                  <Switch
                    checked={pkgForm.active}
                    onChange={(val) => setPkgForm((p) => ({ ...p, active: val }))}
                    label="Package Active"
                    description="Show this package on the Service page"
                  />
                </div>

                {/* Benefits Builder */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Benefits (Multiple Points)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add a benefit point..."
                      value={newBenefit}
                      onChange={(e) => setNewBenefit(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddBenefitPoint();
                        }
                      }}
                      className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-neutral-200 px-3.5 text-sm text-neutral-950 focus:outline-none focus:border-red-600"
                    />
                    <button
                      type="button"
                      onClick={handleAddBenefitPoint}
                      className="min-h-[42px] px-4 rounded-xl bg-neutral-950 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>

                  {pkgForm.benefits.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {pkgForm.benefits.map((b, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200/80 bg-neutral-50 px-3 py-2 text-xs text-neutral-800"
                        >
                          <span className="min-w-0 truncate">{b}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveBenefitPoint(idx)}
                            aria-label="Remove benefit"
                            className="text-neutral-400 hover:text-red-600 p-1 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-3 flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    disabled={savingPkg}
                    onClick={() => setPkgModalOpen(false)}
                    className="flex-1 min-h-[46px] rounded-2xl border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPkg}
                    className="flex-1 min-h-[46px] rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {savingPkg ? (
                      <>
                        <ActionSpinner className="w-4 h-4" />
                        <span>Saving...</span>
                      </>
                    ) : pkgForm.id ? (
                      <span>Update Package</span>
                    ) : (
                      <span>Create Package</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Payment Method Modal */}
      <AnimatePresence>
        {pmModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !savingPm && setPmModalOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              className="relative z-10 w-full sm:max-w-md bg-white border border-neutral-200 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 mb-5">
                <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-950">
                  {pmForm.id ? 'Edit Payment Method' : 'Add Payment Method'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPmModalOpen(false)}
                  aria-label="Close payment method modal"
                  className="min-h-[40px] min-w-[40px] rounded-xl text-neutral-500 hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSavePaymentMethod} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Method Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. bKash, Nagad, Rocket"
                    value={pmForm.name}
                    onChange={(e) => setPmForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm text-neutral-950 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Account / Wallet Number
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 017XXXXXXXX"
                    value={pmForm.number}
                    onChange={(e) => setPmForm((p) => ({ ...p, number: e.target.value }))}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm font-mono text-neutral-950 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Account Type / Note
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Personal · Send Money"
                    value={pmForm.accountType}
                    onChange={(e) => setPmForm((p) => ({ ...p, accountType: e.target.value }))}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm text-neutral-950 focus:outline-none focus:border-red-600"
                  />
                </div>

                <Switch
                  checked={pmForm.active}
                  onChange={(val) => setPmForm((p) => ({ ...p, active: val }))}
                  label="Method Active"
                  description="Show this method in user Add Fund form"
                />

                <div className="pt-2 flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    disabled={savingPm}
                    onClick={() => setPmModalOpen(false)}
                    className="flex-1 min-h-[46px] rounded-2xl border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPm}
                    className="flex-1 min-h-[46px] rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {savingPm ? (
                      <>
                        <ActionSpinner className="w-4 h-4" />
                        <span>Saving...</span>
                      </>
                    ) : pmForm.id ? (
                      <span>Update Method</span>
                    ) : (
                      <span>Save Method</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Full Details Modal (Complete Profile, Wallet, Deposits with TrxID, Orders with Game UID, Full History) */}
      <AnimatePresence>
        {selectedUserForDetails && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedUserUid(null)}
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              className="relative z-10 w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-white border border-neutral-200 rounded-t-3xl sm:rounded-3xl shadow-2xl"
            >
              {/* Modal Sticky Header */}
              <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-neutral-200/80 p-4 sm:p-6 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  {selectedUserForDetails.photo ? (
                    <img
                      src={selectedUserForDetails.photo}
                      alt={selectedUserForDetails.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-2xl object-cover border border-neutral-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-red-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                      {selectedUserForDetails.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="font-display text-base sm:text-xl font-bold text-neutral-950 truncate">
                      {selectedUserForDetails.name}
                    </h3>
                    <p className="text-xs text-neutral-600 break-all">
                      {selectedUserForDetails.email}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                      <span>UID:</span>
                      <span className="font-mono text-neutral-700 break-all">
                        {selectedUserForDetails.uid}
                      </span>
                      <CopyButton value={selectedUserForDetails.uid} label="Copy" />
                      <span>· Joined {formatShortDate(selectedUserForDetails.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedUserUid(null)}
                  aria-label="Close user details modal"
                  className="min-h-[40px] min-w-[40px] rounded-xl text-neutral-500 hover:bg-neutral-100 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-5">
                {/* 4-Metric Financial Summary */}
                {(() => {
                  const totals = userTotalsMap.get(selectedUserForDetails.uid) || {
                    totalDeposited: 0,
                    totalSpent: 0,
                    pendingDeposits: 0,
                  };
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-2xl border border-neutral-200/80 bg-neutral-950 text-white p-3.5">
                        <p className="text-[11px] text-neutral-400">Wallet Balance</p>
                        <p className="mt-1 font-display text-lg font-extrabold tabular-nums">
                          {formatCurrency(selectedUserForDetails.wallet)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50 p-3.5">
                        <p className="text-[11px] text-neutral-500">Total Deposited</p>
                        <p className="mt-1 font-display text-lg font-bold text-emerald-600 tabular-nums">
                          {formatCurrency(totals.totalDeposited)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50 p-3.5">
                        <p className="text-[11px] text-neutral-500">Total Purchased</p>
                        <p className="mt-1 font-display text-lg font-bold text-neutral-950 tabular-nums">
                          {formatCurrency(totals.totalSpent)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50 p-3.5">
                        <p className="text-[11px] text-neutral-500">Total Orders</p>
                        <p className="mt-1 font-display text-lg font-bold text-red-600 tabular-nums">
                          {selectedUserOrders.length}
                        </p>
                      </div>
                    </div>
                  );
                })()}

                {/* Detail Tabs */}
                <div className="inline-flex p-1 bg-neutral-100 rounded-2xl border border-neutral-200/70">
                  {(
                    [
                      {
                        id: 'history',
                        label: `Full History (${selectedUserHistory.length})`,
                      },
                      {
                        id: 'orders',
                        label: `Orders (${selectedUserOrders.length})`,
                      },
                      {
                        id: 'deposits',
                        label: `Deposits (${selectedUserDeposits.length})`,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setUserDetailTab(item.id)}
                      className={`min-h-[36px] px-3 sm:px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        userDetailTab === item.id
                          ? 'bg-white text-neutral-950 shadow-sm'
                          : 'text-neutral-600 hover:text-neutral-950'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Inner Tab 1: Complete History */}
                {userDetailTab === 'history' && (
                  <div className="rounded-2xl border border-neutral-200/80 divide-y divide-neutral-200/80 overflow-hidden">
                    {selectedUserHistory.length === 0 ? (
                      <div className="p-6 text-center text-xs text-neutral-500">
                        No transactions recorded for this user yet.
                      </div>
                    ) : (
                      selectedUserHistory.map((tx) => {
                        const isDeposit = tx.type === 'Deposit';
                        return (
                          <div
                            key={tx.id}
                            className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
                          >
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                  isDeposit
                                    ? 'bg-emerald-50 text-emerald-600'
                                    : 'bg-red-50 text-red-600'
                                }`}
                              >
                                {isDeposit ? (
                                  <ArrowDownLeft className="w-4 h-4" />
                                ) : (
                                  <ArrowUpRight className="w-4 h-4" />
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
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
                                    <span className="text-neutral-500">Game UID:</span>
                                    <span className="font-mono font-semibold text-neutral-900 break-all">
                                      {tx.gameUid}
                                    </span>
                                    <CopyButton value={tx.gameUid} label="Copy UID" />
                                  </div>
                                )}

                                <p className="text-[11px] text-neutral-500">
                                  {formatDateTime(tx.createdAt)}
                                  {!isDeposit && tx.durationDays
                                    ? ` · ${tx.durationDays} Days`
                                    : ''}
                                </p>
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 pl-10 sm:pl-0">
                              <span
                                className={`font-display text-sm font-bold tabular-nums ${
                                  isDeposit && tx.status === 'Completed'
                                    ? 'text-emerald-600'
                                    : 'text-neutral-950'
                                }`}
                              >
                                {isDeposit ? '+' : '-'}
                                {formatCurrency(tx.amount)}
                              </span>
                              <span
                                className={`text-xs font-semibold ${
                                  tx.status === 'Completed'
                                    ? 'text-emerald-600'
                                    : tx.status === 'Rejected'
                                    ? 'text-red-600'
                                    : 'text-amber-600'
                                }`}
                              >
                                {tx.status}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Inner Tab 2: Orders */}
                {userDetailTab === 'orders' && (
                  <div className="rounded-2xl border border-neutral-200/80 divide-y divide-neutral-200/80 overflow-hidden">
                    {selectedUserOrders.length === 0 ? (
                      <div className="p-6 text-center text-xs text-neutral-500">
                        No package orders placed by this user.
                      </div>
                    ) : (
                      selectedUserOrders.map((order) => (
                        <div
                          key={order.id}
                          className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs sm:text-sm font-bold text-neutral-950">
                                {order.packageName}
                              </p>
                              <span className="font-mono text-[11px] text-neutral-400">
                                {shortenId(order.id)}
                              </span>
                            </div>

                            {order.gameUid && (
                              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                <span className="text-neutral-500">Game UID:</span>
                                <span className="font-mono font-semibold text-neutral-900 break-all">
                                  {order.gameUid}
                                </span>
                                <CopyButton value={order.gameUid} label="Copy UID" />
                              </div>
                            )}

                            <p className="text-[11px] text-neutral-500">
                              {formatCurrency(order.price)} · {formatDateTime(order.createdAt)}
                              {order.durationDays ? ` · ${order.durationDays} Days` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-xs font-semibold ${
                                order.status === 'Running' ? 'text-amber-600' : 'text-emerald-600'
                              }`}
                            >
                              {order.status}
                            </span>
                            {order.status === 'Running' ? (
                              <button
                                type="button"
                                disabled={processingId === order.id}
                                onClick={() =>
                                  handleAction(order.id, () =>
                                    onUpdateOrderStatus(order.id, 'Complete')
                                  )
                                }
                                className="min-h-[34px] px-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                Mark Complete
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={processingId === order.id}
                                onClick={() =>
                                  handleAction(order.id, () =>
                                    onUpdateOrderStatus(order.id, 'Running')
                                  )
                                }
                                className="min-h-[34px] px-3 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer"
                              >
                                Mark Running
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Inner Tab 3: Deposits */}
                {userDetailTab === 'deposits' && (
                  <div className="rounded-2xl border border-neutral-200/80 divide-y divide-neutral-200/80 overflow-hidden">
                    {selectedUserDeposits.length === 0 ? (
                      <div className="p-6 text-center text-xs text-neutral-500">
                        No deposit requests submitted by this user.
                      </div>
                    ) : (
                      selectedUserDeposits.map((dep) => (
                        <div
                          key={dep.id}
                          className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs sm:text-sm font-bold text-neutral-950">
                                {dep.method} · {formatCurrency(dep.amount)}
                              </p>
                              <span className="font-mono text-[11px] text-neutral-400">
                                {shortenId(dep.id)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              <span className="text-neutral-500">TrxID:</span>
                              <span className="font-mono font-semibold text-neutral-900 break-all">
                                {dep.trxId}
                              </span>
                              <CopyButton value={dep.trxId} label="Copy TrxID" />
                            </div>

                            <p className="text-[11px] text-neutral-500">
                              {formatDateTime(dep.createdAt)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {dep.status === 'Pending' ? (
                              <>
                                <button
                                  type="button"
                                  disabled={processingId === dep.id}
                                  onClick={() => handleAction(dep.id, () => onRejectDeposit(dep))}
                                  className="min-h-[34px] px-3 rounded-xl border border-neutral-200 hover:bg-red-50 hover:text-red-600 text-xs font-semibold text-neutral-700 cursor-pointer"
                                >
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  disabled={processingId === dep.id}
                                  onClick={() => handleAction(dep.id, () => onApproveDeposit(dep))}
                                  className="min-h-[34px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Approve
                                </button>
                              </>
                            ) : (
                              <span
                                className={`text-xs font-semibold ${
                                  dep.status === 'Approved' ? 'text-emerald-600' : 'text-red-600'
                                }`}
                              >
                                {dep.status}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Floating FAB Item Modal */}
      <AnimatePresence>
        {fabModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !savingFab && setFabModalOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              className="relative z-10 w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-neutral-200 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 mb-5">
                <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-950">
                  {fabForm.id ? 'Edit Floating FAB' : 'Add Floating FAB'}
                </h3>
                <button
                  type="button"
                  onClick={() => setFabModalOpen(false)}
                  aria-label="Close FAB modal"
                  className="min-h-[40px] min-w-[40px] rounded-xl text-neutral-500 hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveFab} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Button Title / Tooltip
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Telegram Support"
                    value={fabForm.label}
                    onChange={(e) => setFabForm((f) => ({ ...f, label: e.target.value }))}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm text-neutral-950 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Destination Link (URL)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="https://t.me/yourchannel or https://wa.me/8801..."
                    value={fabForm.url}
                    onChange={(e) => setFabForm((f) => ({ ...f, url: e.target.value }))}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-3.5 text-sm font-mono text-neutral-950 placeholder:font-sans focus:outline-none focus:border-red-600"
                  />
                </div>

                {/* SVG Icon Picker */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-2">
                    Select SVG Icon
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {FAB_ICON_OPTIONS.map((opt) => {
                      const active = fabForm.icon === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFabForm((f) => ({ ...f, icon: opt.id }))}
                          className={`min-h-[56px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-red-600 bg-red-50 text-red-700'
                              : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                          }`}
                        >
                          <FabSvgIcon type={opt.id} className="w-4 h-4" />
                          <span className="truncate max-w-full">{opt.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color Swatches */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-2">
                    Button Color
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {FAB_COLOR_OPTIONS.map((c) => {
                      const active = fabForm.color === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setFabForm((f) => ({ ...f, color: c.hex }))}
                          aria-label={c.name}
                          style={{ backgroundColor: c.hex }}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-white cursor-pointer transition-transform ${
                            active ? 'ring-2 ring-offset-2 ring-neutral-950 scale-105' : ''
                          }`}
                        >
                          {active ? <Check className="w-4 h-4" /> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Switch
                  checked={fabForm.visible}
                  onChange={(val) => setFabForm((f) => ({ ...f, visible: val }))}
                  label="Visible on Website"
                  description="Show or hide this floating icon"
                />

                <div className="pt-2 flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    disabled={savingFab}
                    onClick={() => setFabModalOpen(false)}
                    className="flex-1 min-h-[46px] rounded-2xl border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingFab}
                    className="flex-1 min-h-[46px] rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {savingFab ? (
                      <>
                        <ActionSpinner className="w-4 h-4" />
                        <span>Saving...</span>
                      </>
                    ) : fabForm.id ? (
                      <span>Update FAB</span>
                    ) : (
                      <span>Create FAB</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
