import { User } from 'firebase/auth';
import {
  get,
  onValue,
  push,
  ref,
  remove,
  runTransaction,
  set,
  update,
  Unsubscribe,
} from 'firebase/database';
import { db } from './firebase';
import {
  DepositItem,
  FabItem,
  OrderItem,
  OrderStatus,
  PackageItem,
  PaymentMethodItem,
  SiteSettings,
  TransactionItem,
  UserProfile,
} from '../types';
import { isSameCalendarDay } from './format';

const DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_ADMIN_EMAILS = ['sayemx690@gmail.com'];

export const DEFAULT_SETTINGS: SiteSettings = {
  websiteName: 'SM FF LIKE BD',
  websiteTagline: 'FREE FIRE LIKE BUY WEBSITE',
  adminEmails: DEFAULT_ADMIN_EMAILS,
  telegramBotEnabled: false,
  telegramBotToken: '',
  telegramAdminIds: [],
  fabEnabled: true,
  fabAlwaysOpen: true,
};

const INITIAL_PACKAGES: Omit<PackageItem, 'id'>[] = [
  {
    title: '100 Free Fire Likes',
    price: 25,
    limit: 3,
    unlimited: false,
    durationDays: 7,
    benefits: [
      'Instant automated profile like delivery',
      'Safe UID-only method with zero password needed',
      'Auto-completes automatically after 7 days',
    ],
    active: true,
  },
  {
    title: '500 Free Fire Likes',
    price: 99,
    limit: 2,
    unlimited: false,
    durationDays: 15,
    benefits: [
      'Priority queue delivery speed',
      '100% account-safe organic boost',
      'Auto-completes automatically after 15 days',
    ],
    active: true,
  },
  {
    title: '1,000 Free Fire Likes',
    price: 185,
    limit: 2,
    unlimited: false,
    durationDays: 15,
    benefits: [
      'High-volume profile boost in minutes',
      'Zero drop guarantee and full status tracking',
      'Dedicated priority order processing',
    ],
    active: true,
  },
  {
    title: 'VIP Unlimited Likes Pass',
    price: 349,
    limit: 0,
    unlimited: true,
    durationDays: 30,
    benefits: [
      'No daily purchase cap — order anytime',
      'Fastest express delivery channel',
      'Full 30-day VIP delivery coverage',
    ],
    active: true,
  },
];

export const PREVIEW_PACKAGES: PackageItem[] = INITIAL_PACKAGES.map((pkg, idx) => ({
  ...pkg,
  id: `preview-${idx + 1}`,
}));

const INITIAL_PAYMENT_METHODS: Omit<PaymentMethodItem, 'id'>[] = [
  {
    name: 'bKash',
    number: '01700000000',
    accountType: 'Personal · Send Money',
    active: true,
  },
  {
    name: 'Nagad',
    number: '01800000000',
    accountType: 'Personal · Send Money',
    active: true,
  },
  {
    name: 'Rocket',
    number: '01900000000',
    accountType: 'Personal · Send Money',
    active: true,
  },
];

const INITIAL_FAB_ITEMS: Omit<FabItem, 'id'>[] = [
  {
    label: 'Telegram Support',
    url: 'https://t.me/',
    icon: 'telegram',
    color: '#0284C7',
    visible: true,
    order: 0,
  },
  {
    label: 'WhatsApp Help',
    url: 'https://wa.me/',
    icon: 'whatsapp',
    color: '#059669',
    visible: true,
    order: 1,
  },
];

export function isUserAdmin(
  user: UserProfile | null,
  authEmail: string | null | undefined,
  settings: SiteSettings
): boolean {
  const email = (user?.email || authEmail || '').trim().toLowerCase();
  if (!email) return false;
  if (user?.role === 'admin') return true;
  if (DEFAULT_ADMIN_EMAILS.includes(email)) return true;
  const configured = settings.adminEmails || [];
  return configured.some((entry) => entry.trim().toLowerCase() === email);
}

export async function syncUserOnLogin(firebaseUser: User): Promise<void> {
  const userRef = ref(db, `users/${firebaseUser.uid}`);
  const snapshot = await get(userRef);
  const email = firebaseUser.email || '';
  const isDefaultAdmin = DEFAULT_ADMIN_EMAILS.includes(email.toLowerCase());

  if (!snapshot.exists()) {
    const newUser: UserProfile = {
      uid: firebaseUser.uid,
      name: firebaseUser.displayName || 'Player',
      email,
      photo: firebaseUser.photoURL || '',
      wallet: 0,
      createdAt: Date.now(),
      role: isDefaultAdmin ? 'admin' : 'user',
    };
    await set(userRef, newUser);
  } else {
    const existing = snapshot.val() as Partial<UserProfile>;
    const updates: Partial<UserProfile> = {
      name: firebaseUser.displayName || existing.name || 'Player',
      email: email || existing.email || '',
      photo: firebaseUser.photoURL || existing.photo || '',
    };
    if (isDefaultAdmin && existing.role !== 'admin') {
      updates.role = 'admin';
    }
    await update(userRef, updates);
  }
}

export async function seedDefaultDataIfEmpty(): Promise<void> {
  try {
    const settingsRef = ref(db, 'settings');
    const settingsSnap = await get(settingsRef);
    if (!settingsSnap.exists()) {
      await set(settingsRef, DEFAULT_SETTINGS);
    }

    const packagesRef = ref(db, 'packages');
    const packagesSnap = await get(packagesRef);
    if (!packagesSnap.exists()) {
      for (const pkg of INITIAL_PACKAGES) {
        const newPkgRef = push(packagesRef);
        if (newPkgRef.key) {
          await set(newPkgRef, {
            id: newPkgRef.key,
            ...pkg,
          });
        }
      }
    }

    const methodsRef = ref(db, 'paymentMethods');
    const methodsSnap = await get(methodsRef);
    if (!methodsSnap.exists()) {
      for (const pm of INITIAL_PAYMENT_METHODS) {
        const newPmRef = push(methodsRef);
        if (newPmRef.key) {
          await set(newPmRef, {
            id: newPmRef.key,
            ...pm,
          });
        }
      }
    }

    const fabRef = ref(db, 'fabItems');
    const fabSnap = await get(fabRef);
    if (!fabSnap.exists()) {
      for (const fab of INITIAL_FAB_ITEMS) {
        const newFabRef = push(fabRef);
        if (newFabRef.key) {
          await set(newFabRef, {
            id: newFabRef.key,
            ...fab,
          });
        }
      }
    }
  } catch {
    // Ignore seed errors if RTDB rules restrict write access for non-admin accounts
  }
}

export function subscribeSettings(callback: (settings: SiteSettings) => void): Unsubscribe {
  const settingsRef = ref(db, 'settings');
  return onValue(
    settingsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(DEFAULT_SETTINGS);
        return;
      }
      const val = snapshot.val() as Partial<SiteSettings>;
      callback({
        websiteName: val.websiteName || DEFAULT_SETTINGS.websiteName,
        websiteTagline: val.websiteTagline || DEFAULT_SETTINGS.websiteTagline,
        adminEmails: Array.isArray(val.adminEmails)
          ? val.adminEmails
          : DEFAULT_SETTINGS.adminEmails,
        telegramBotEnabled: Boolean(val.telegramBotEnabled),
        telegramBotToken: val.telegramBotToken || '',
        telegramAdminIds: Array.isArray(val.telegramAdminIds) ? val.telegramAdminIds : [],
        fabEnabled: val.fabEnabled !== false,
        fabAlwaysOpen: val.fabAlwaysOpen !== false,
      });
    },
    () => {
      callback(DEFAULT_SETTINGS);
    }
  );
}

export function subscribeUserProfile(
  uid: string,
  callback: (profile: UserProfile | null) => void
): Unsubscribe {
  const userRef = ref(db, `users/${uid}`);
  return onValue(
    userRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }
      const val = snapshot.val() as UserProfile;
      callback({
        ...val,
        wallet: Number(val.wallet || 0),
      });
    },
    () => {
      callback(null);
    }
  );
}

export function subscribePackages(callback: (packages: PackageItem[]) => void): Unsubscribe {
  const packagesRef = ref(db, 'packages');
  return onValue(
    packagesRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const raw = snapshot.val() as Record<string, PackageItem>;
      const list = Object.entries(raw).map(([key, item]) => ({
        ...item,
        id: item.id || key,
        price: Number(item.price || 0),
        limit: Number(item.limit || 0),
        unlimited: Boolean(item.unlimited),
        durationDays: Math.max(1, Number(item.durationDays || 7)),
        active: item.active !== false,
        benefits: Array.isArray(item.benefits) ? item.benefits : [],
      }));
      callback(list.sort((a, b) => a.price - b.price));
    },
    () => {
      callback([]);
    }
  );
}

export function subscribePaymentMethods(
  callback: (methods: PaymentMethodItem[]) => void
): Unsubscribe {
  const methodsRef = ref(db, 'paymentMethods');
  return onValue(
    methodsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const raw = snapshot.val() as Record<string, PaymentMethodItem>;
      const list = Object.entries(raw).map(([key, item]) => ({
        ...item,
        id: item.id || key,
        name: item.name || 'Method',
        number: item.number || '',
        accountType: item.accountType || '',
        active: item.active !== false,
      }));
      callback(list);
    },
    () => {
      callback([]);
    }
  );
}

export function subscribeFabItems(callback: (items: FabItem[]) => void): Unsubscribe {
  const fabRef = ref(db, 'fabItems');
  return onValue(
    fabRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const raw = snapshot.val() as Record<string, FabItem>;
      const list = Object.entries(raw).map(([key, item]) => ({
        ...item,
        id: item.id || key,
        label: item.label || 'Quick Link',
        url: item.url || '#',
        icon: item.icon || 'globe',
        color: item.color || '#DC2626',
        visible: item.visible !== false,
        order: Number(item.order ?? 0),
      }));
      callback(list.sort((a, b) => a.order - b.order));
    },
    () => {
      callback([]);
    }
  );
}

export function subscribeOrders(
  callback: (orders: OrderItem[]) => void,
  filterUid?: string
): Unsubscribe {
  const ordersRef = ref(db, 'orders');
  return onValue(
    ordersRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const raw = snapshot.val() as Record<string, OrderItem>;
      let list = Object.entries(raw).map(([key, item]) => ({
        ...item,
        id: item.id || key,
        price: Number(item.price || 0),
        durationDays: item.durationDays ? Number(item.durationDays) : undefined,
        autoCompleteAt: item.autoCompleteAt ? Number(item.autoCompleteAt) : undefined,
        createdAt: Number(item.createdAt || 0),
      }));
      if (filterUid) {
        list = list.filter((item) => item.uid === filterUid);
      }
      callback(list.sort((a, b) => b.createdAt - a.createdAt));
    },
    () => {
      callback([]);
    }
  );
}

export async function autoCompleteExpiredOrders(orders: OrderItem[]): Promise<void> {
  const now = Date.now();
  const expired = orders.filter(
    (order) =>
      order.status === 'Running' &&
      typeof order.autoCompleteAt === 'number' &&
      order.autoCompleteAt > 0 &&
      now >= order.autoCompleteAt
  );
  if (expired.length === 0) return;

  await Promise.allSettled(
    expired.map((order) => update(ref(db, `orders/${order.id}`), { status: 'Complete' }))
  );
}

export function subscribeDeposits(
  callback: (deposits: DepositItem[]) => void,
  filterUid?: string
): Unsubscribe {
  const depositsRef = ref(db, 'deposits');
  return onValue(
    depositsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const raw = snapshot.val() as Record<string, DepositItem>;
      let list = Object.entries(raw).map(([key, item]) => ({
        ...item,
        id: item.id || key,
        amount: Number(item.amount || 0),
        createdAt: Number(item.createdAt || 0),
      }));
      if (filterUid) {
        list = list.filter((item) => item.uid === filterUid);
      }
      callback(list.sort((a, b) => b.createdAt - a.createdAt));
    },
    () => {
      callback([]);
    }
  );
}

export function subscribeTransactions(
  callback: (transactions: TransactionItem[]) => void,
  filterUid?: string
): Unsubscribe {
  const txRef = ref(db, 'transactions');
  return onValue(
    txRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const raw = snapshot.val() as Record<string, TransactionItem>;
      let list = Object.entries(raw).map(([key, item]) => ({
        ...item,
        id: item.id || key,
        amount: Number(item.amount || 0),
        createdAt: Number(item.createdAt || 0),
      }));
      if (filterUid) {
        list = list.filter((item) => item.uid === filterUid);
      }
      callback(list.sort((a, b) => b.createdAt - a.createdAt));
    },
    () => {
      callback([]);
    }
  );
}

export function subscribeAllUsers(callback: (users: UserProfile[]) => void): Unsubscribe {
  const usersRef = ref(db, 'users');
  return onValue(
    usersRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const raw = snapshot.val() as Record<string, UserProfile>;
      const list = Object.entries(raw).map(([key, item]) => ({
        ...item,
        uid: item.uid || key,
        wallet: Number(item.wallet || 0),
        createdAt: Number(item.createdAt || 0),
      }));
      callback(list.sort((a, b) => b.createdAt - a.createdAt));
    },
    () => {
      callback([]);
    }
  );
}

export function getTodayPurchaseCount(
  orders: OrderItem[],
  uid: string,
  packageId: string
): number {
  const now = Date.now();
  return orders.filter(
    (order) =>
      order.uid === uid &&
      order.packageId === packageId &&
      isSameCalendarDay(order.createdAt, now)
  ).length;
}

export async function purchasePackage(
  uid: string,
  pkg: PackageItem,
  currentUserOrders: OrderItem[],
  gameUid: string
): Promise<OrderItem> {
  const cleanGameUid = gameUid.trim();
  if (!cleanGameUid) {
    throw new Error('Please enter your Free Fire Game UID.');
  }
  if (!pkg.active) {
    throw new Error('This package is currently unavailable.');
  }

  const todayCount = getTodayPurchaseCount(currentUserOrders, uid, pkg.id);
  if (!pkg.unlimited && todayCount >= pkg.limit) {
    throw new Error('Daily purchase limit reached for this package.');
  }

  const walletRef = ref(db, `users/${uid}/wallet`);
  const txResult = await runTransaction(walletRef, (currentBalance) => {
    const balance = Number(currentBalance || 0);
    if (balance < pkg.price) {
      return; // Abort transaction
    }
    return balance - pkg.price;
  });

  if (!txResult.committed) {
    throw new Error('Insufficient wallet balance. Please add funds in your Profile.');
  }

  const now = Date.now();
  const durationDays = Math.max(1, Number(pkg.durationDays || 7));
  const autoCompleteAt = now + durationDays * DAY_MS;

  const ordersRef = ref(db, 'orders');
  const newOrderRef = push(ordersRef);
  const orderId = newOrderRef.key;
  if (!orderId) {
    throw new Error('Could not generate order ID.');
  }

  const newOrder: OrderItem = {
    id: orderId,
    uid,
    gameUid: cleanGameUid,
    packageId: pkg.id,
    packageName: pkg.title,
    price: pkg.price,
    durationDays,
    autoCompleteAt,
    status: 'Running',
    createdAt: now,
  };

  await set(newOrderRef, newOrder);

  const txRef = push(ref(db, 'transactions'));
  if (txRef.key) {
    const newTx: TransactionItem = {
      id: txRef.key,
      uid,
      type: 'Purchase',
      amount: pkg.price,
      status: 'Completed',
      createdAt: now,
      orderId,
      packageName: pkg.title,
      gameUid: cleanGameUid,
      durationDays,
    };
    await set(txRef, newTx);
  }

  return newOrder;
}

export async function submitDepositRequest(
  uid: string,
  method: string,
  amount: number,
  trxId: string
): Promise<DepositItem> {
  const cleanTrxId = trxId.trim();
  if (!method.trim()) {
    throw new Error('Please select a payment method.');
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Enter a valid deposit amount greater than 0.');
  }
  if (!cleanTrxId) {
    throw new Error('Enter a valid Transaction ID.');
  }

  const now = Date.now();
  const depositsRef = ref(db, 'deposits');
  const newDepRef = push(depositsRef);
  const id = newDepRef.key;
  if (!id) {
    throw new Error('Unable to create deposit request.');
  }

  const txRef = push(ref(db, 'transactions'));
  const transactionId = txRef.key || undefined;

  const deposit: DepositItem = {
    id,
    uid,
    method: method.trim(),
    amount,
    trxId: cleanTrxId,
    transactionId,
    status: 'Pending',
    createdAt: now,
  };

  await set(newDepRef, deposit);

  if (txRef.key) {
    const pendingTx: TransactionItem = {
      id: txRef.key,
      uid,
      type: 'Deposit',
      amount,
      status: 'Pending',
      createdAt: now,
      depositId: id,
      method: deposit.method,
      trxId: deposit.trxId,
    };
    await set(txRef, pendingTx);
  }

  return deposit;
}

export async function createPackage(pkg: Omit<PackageItem, 'id'>): Promise<void> {
  const packagesRef = ref(db, 'packages');
  const newRef = push(packagesRef);
  if (!newRef.key) throw new Error('Failed to create package.');
  await set(newRef, {
    ...pkg,
    durationDays: Math.max(1, Number(pkg.durationDays || 7)),
    id: newRef.key,
  });
}

export async function updatePackage(pkg: PackageItem): Promise<void> {
  const pkgRef = ref(db, `packages/${pkg.id}`);
  await update(pkgRef, {
    title: pkg.title,
    price: pkg.price,
    limit: pkg.limit,
    unlimited: pkg.unlimited,
    durationDays: Math.max(1, Number(pkg.durationDays || 7)),
    benefits: pkg.benefits,
    active: pkg.active,
  });
}

export async function deletePackage(packageId: string): Promise<void> {
  await remove(ref(db, `packages/${packageId}`));
}

export async function createPaymentMethod(method: Omit<PaymentMethodItem, 'id'>): Promise<void> {
  const methodsRef = ref(db, 'paymentMethods');
  const newRef = push(methodsRef);
  if (!newRef.key) throw new Error('Failed to create payment method.');
  await set(newRef, {
    ...method,
    id: newRef.key,
  });
}

export async function updatePaymentMethod(method: PaymentMethodItem): Promise<void> {
  await update(ref(db, `paymentMethods/${method.id}`), {
    name: method.name,
    number: method.number,
    accountType: method.accountType || '',
    active: method.active,
  });
}

export async function deletePaymentMethod(methodId: string): Promise<void> {
  await remove(ref(db, `paymentMethods/${methodId}`));
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  await update(ref(db, `orders/${orderId}`), { status });
}

export async function approveDeposit(deposit: DepositItem): Promise<void> {
  const depositRef = ref(db, `deposits/${deposit.id}`);
  const statusResult = await runTransaction(depositRef, (current) => {
    if (!current || current.status !== 'Pending') {
      return;
    }
    return {
      ...current,
      status: 'Approved',
    };
  });

  if (!statusResult.committed) {
    throw new Error('This deposit request has already been processed.');
  }

  const walletRef = ref(db, `users/${deposit.uid}/wallet`);
  await runTransaction(walletRef, (currentBalance) => {
    return Number(currentBalance || 0) + Number(deposit.amount || 0);
  });

  if (deposit.transactionId) {
    await update(ref(db, `transactions/${deposit.transactionId}`), {
      status: 'Completed',
      updatedAt: Date.now(),
      method: deposit.method,
      trxId: deposit.trxId,
      depositId: deposit.id,
    });
  } else {
    const txRef = push(ref(db, 'transactions'));
    if (txRef.key) {
      const newTx: TransactionItem = {
        id: txRef.key,
        uid: deposit.uid,
        type: 'Deposit',
        amount: deposit.amount,
        status: 'Completed',
        createdAt: Date.now(),
        depositId: deposit.id,
        method: deposit.method,
        trxId: deposit.trxId,
      };
      await set(txRef, newTx);
    }
  }
}

export async function rejectDeposit(deposit: DepositItem): Promise<void> {
  const depositRef = ref(db, `deposits/${deposit.id}`);
  const statusResult = await runTransaction(depositRef, (current) => {
    if (!current || current.status !== 'Pending') {
      return;
    }
    return {
      ...current,
      status: 'Rejected',
    };
  });

  if (!statusResult.committed) {
    throw new Error('This deposit request has already been processed.');
  }

  if (deposit.transactionId) {
    await update(ref(db, `transactions/${deposit.transactionId}`), {
      status: 'Rejected',
      updatedAt: Date.now(),
      method: deposit.method,
      trxId: deposit.trxId,
      depositId: deposit.id,
    });
  } else {
    const txRef = push(ref(db, 'transactions'));
    if (txRef.key) {
      const newTx: TransactionItem = {
        id: txRef.key,
        uid: deposit.uid,
        type: 'Deposit',
        amount: deposit.amount,
        status: 'Rejected',
        createdAt: Date.now(),
        depositId: deposit.id,
        method: deposit.method,
        trxId: deposit.trxId,
      };
      await set(txRef, newTx);
    }
  }
}

export async function updateSiteSettings(settings: SiteSettings): Promise<void> {
  await set(ref(db, 'settings'), settings);
}

export async function createFabItem(item: Omit<FabItem, 'id'>): Promise<void> {
  const fabRef = ref(db, 'fabItems');
  const newRef = push(fabRef);
  if (!newRef.key) throw new Error('Failed to create floating button.');
  await set(newRef, {
    ...item,
    id: newRef.key,
  });
}

export async function updateFabItem(item: FabItem): Promise<void> {
  await update(ref(db, `fabItems/${item.id}`), {
    label: item.label,
    url: item.url,
    icon: item.icon,
    color: item.color,
    visible: item.visible,
    order: item.order,
  });
}

export async function deleteFabItem(id: string): Promise<void> {
  await remove(ref(db, `fabItems/${id}`));
}

export async function swapFabItemsOrder(first: FabItem, second: FabItem): Promise<void> {
  await Promise.all([
    update(ref(db, `fabItems/${first.id}`), { order: second.order }),
    update(ref(db, `fabItems/${second.id}`), { order: first.order }),
  ]);
}

export async function toggleUserAdminRole(uid: string, makeAdmin: boolean): Promise<void> {
  await update(ref(db, `users/${uid}`), {
    role: makeAdmin ? 'admin' : 'user',
  });
}
