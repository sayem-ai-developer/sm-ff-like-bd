import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { auth, googleProvider } from './lib/firebase';
import {
  approveDeposit,
  autoCompleteExpiredOrders,
  createFabItem,
  createPackage,
  createPaymentMethod,
  DEFAULT_SETTINGS,
  deleteFabItem,
  deletePackage,
  deletePaymentMethod,
  isUserAdmin,
  purchasePackage,
  rejectDeposit,
  seedDefaultDataIfEmpty,
  submitDepositRequest,
  subscribeAllUsers,
  subscribeDeposits,
  subscribeFabItems,
  subscribeOrders,
  subscribePackages,
  subscribePaymentMethods,
  subscribeSettings,
  subscribeTransactions,
  subscribeUserProfile,
  swapFabItemsOrder,
  syncUserOnLogin,
  toggleUserAdminRole,
  updateFabItem,
  updateOrderStatus,
  updatePackage,
  updatePaymentMethod,
  updateSiteSettings,
} from './lib/db';
import {
  sendTelegramDepositNotification,
  sendTelegramOrderNotification,
  sendTelegramTestMessage,
} from './lib/telegram';
import {
  AppPage,
  DepositItem,
  FabItem,
  OrderItem,
  OrderStatus,
  PackageItem,
  PaymentMethodItem,
  SiteSettings,
  ToastMessage,
  TransactionItem,
  UserProfile,
} from './types';
import { BrandScreenLoader } from './components/LoadingSpinner';
import { LandingPage } from './components/LandingPage';
import { LoginGate } from './components/LoginGate';
import { Navbar } from './components/Navbar';
import { ServicePage } from './components/ServicePage';
import { OrdersPage } from './components/OrdersPage';
import { ProfilePage } from './components/ProfilePage';
import { AdminPanel } from './components/AdminPanel';
import { FloatingFabWidget } from './components/FloatingFabWidget';
import { ToastContainer } from './components/Toast';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [guestView, setGuestView] = useState<'landing' | 'login' | 'register'>('landing');
  const [activePage, setActivePage] = useState<AppPage>('services');

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(true);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>([]);
  const [fabItems, setFabItems] = useState<FabItem[]>([]);

  const [userOrders, setUserOrders] = useState<OrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [userDeposits, setUserDeposits] = useState<DepositItem[]>([]);
  const [userTransactions, setUserTransactions] = useState<TransactionItem[]>([]);

  // Admin collections
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allOrders, setAllOrders] = useState<OrderItem[]>([]);
  const [allDeposits, setAllDeposits] = useState<DepositItem[]>([]);
  const [allTransactions, setAllTransactions] = useState<TransactionItem[]>([]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Subscribe to public website settings, packages preview, and floating FABs
  useEffect(() => {
    setPackagesLoading(true);
    const unsubSettings = subscribeSettings((nextSettings) => {
      setSettings(nextSettings);
      document.title = `${nextSettings.websiteName} — ${nextSettings.websiteTagline}`;
    });
    const unsubPackages = subscribePackages((list) => {
      setPackages(list);
      setPackagesLoading(false);
    });
    const unsubFab = subscribeFabItems((list) => {
      setFabItems(list);
    });
    return () => {
      unsubSettings();
      unsubPackages();
      unsubFab();
    };
  }, [authUser?.uid]);

  // Auth listener: blocks private pages when not logged in; redirects directly to Service (Home) on login
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthUser(firebaseUser);
      if (firebaseUser) {
        try {
          await syncUserOnLogin(firebaseUser);
          await seedDefaultDataIfEmpty();
        } catch (err) {
          console.error('User sync error:', err);
        }
        setActivePage('services');
      } else {
        setUserProfile(null);
        setUserOrders([]);
        setUserDeposits([]);
        setUserTransactions([]);
        setAllUsers([]);
        setAllOrders([]);
        setAllDeposits([]);
        setAllTransactions([]);
      }
      setAuthLoading(false);
    });
    return () => unsubAuth();
  }, []);

  // Authenticated user subscriptions
  useEffect(() => {
    if (!authUser) return;

    setOrdersLoading(true);

    const unsubProfile = subscribeUserProfile(authUser.uid, (profile) => {
      setUserProfile(profile);
    });

    const unsubMethods = subscribePaymentMethods((list) => {
      setPaymentMethods(list);
    });

    const unsubOrders = subscribeOrders((list) => {
      setUserOrders(list);
      setOrdersLoading(false);
    }, authUser.uid);

    const unsubDeposits = subscribeDeposits((list) => {
      setUserDeposits(list);
    }, authUser.uid);

    const unsubTransactions = subscribeTransactions((list) => {
      setUserTransactions(list);
    }, authUser.uid);

    return () => {
      unsubProfile();
      unsubMethods();
      unsubOrders();
      unsubDeposits();
      unsubTransactions();
    };
  }, [authUser]);

  const adminStatus = useMemo(
    () => isUserAdmin(userProfile, authUser?.email, settings),
    [userProfile, authUser, settings]
  );

  // Admin subscriptions
  useEffect(() => {
    if (!authUser || !adminStatus) return;

    const unsubAllUsers = subscribeAllUsers(setAllUsers);
    const unsubAllOrders = subscribeOrders(setAllOrders);
    const unsubAllDeposits = subscribeDeposits(setAllDeposits);
    const unsubAllTransactions = subscribeTransactions(setAllTransactions);

    return () => {
      unsubAllUsers();
      unsubAllOrders();
      unsubAllDeposits();
      unsubAllTransactions();
    };
  }, [authUser, adminStatus]);

  // Auto-complete expired orders based on package durationDays (e.g. 7 days, 15 days)
  useEffect(() => {
    if (!authUser) return;
    const targets = adminStatus ? allOrders : userOrders;
    autoCompleteExpiredOrders(targets);

    const interval = window.setInterval(() => {
      autoCompleteExpiredOrders(targets);
    }, 60_000);

    return () => window.clearInterval(interval);
  }, [authUser, adminStatus, userOrders, allOrders]);

  // Ensure non-admin cannot stay on admin page
  useEffect(() => {
    if (activePage === 'admin' && !adminStatus) {
      setActivePage('services');
    }
  }, [activePage, adminStatus]);

  const handleGoogleLogin = async () => {
    await signInWithPopup(auth, googleProvider);
    setActivePage('services');
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setGuestView('landing');
    setActivePage('services');
  };

  const effectiveProfile: UserProfile = userProfile || {
    uid: authUser?.uid || '',
    name: authUser?.displayName || 'Player',
    email: authUser?.email || '',
    photo: authUser?.photoURL || '',
    wallet: 0,
    createdAt: Date.now(),
    role: adminStatus ? 'admin' : 'user',
  };

  const handleBuyPackage = async (pkg: PackageItem, gameUid: string) => {
    if (!authUser) return;
    try {
      const order = await purchasePackage(authUser.uid, pkg, userOrders, gameUid);
      pushToast(
        'success',
        `Order placed for ${order.packageName} (UID: ${order.gameUid}) — Running.`
      );
      sendTelegramOrderNotification(settings).catch(() => {});
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Purchase failed.');
    }
  };

  const handleSubmitDeposit = async (method: string, amount: number, trxId: string) => {
    if (!authUser) return;
    try {
      await submitDepositRequest(authUser.uid, method, amount, trxId);
      pushToast('success', 'Deposit request submitted with Pending status.');
      sendTelegramDepositNotification(settings).catch(() => {});
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to submit deposit.');
    }
  };

  // Admin Handlers
  const handleCreatePackage = async (pkg: Omit<PackageItem, 'id'>) => {
    try {
      await createPackage(pkg);
      pushToast('success', 'Package created successfully.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not create package.');
    }
  };

  const handleUpdatePackage = async (pkg: PackageItem) => {
    try {
      await updatePackage(pkg);
      pushToast('success', 'Package updated successfully.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not update package.');
    }
  };

  const handleDeletePackage = async (id: string) => {
    try {
      await deletePackage(id);
      pushToast('success', 'Package deleted.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not delete package.');
    }
  };

  const handleCreatePaymentMethod = async (method: Omit<PaymentMethodItem, 'id'>) => {
    try {
      await createPaymentMethod(method);
      pushToast('success', 'Payment method added.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not add payment method.');
    }
  };

  const handleUpdatePaymentMethod = async (method: PaymentMethodItem) => {
    try {
      await updatePaymentMethod(method);
      pushToast('success', 'Payment method updated.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not update payment method.');
    }
  };

  const handleDeletePaymentMethod = async (id: string) => {
    try {
      await deletePaymentMethod(id);
      pushToast('success', 'Payment method deleted.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not delete payment method.');
    }
  };

  const handleCreateFabItem = async (item: Omit<FabItem, 'id'>) => {
    try {
      await createFabItem(item);
      pushToast('success', 'Floating FAB icon added.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not add FAB icon.');
    }
  };

  const handleUpdateFabItem = async (item: FabItem) => {
    try {
      await updateFabItem(item);
      pushToast('success', 'Floating FAB icon updated.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not update FAB icon.');
    }
  };

  const handleDeleteFabItem = async (id: string) => {
    try {
      await deleteFabItem(id);
      pushToast('success', 'Floating FAB icon deleted.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not delete FAB icon.');
    }
  };

  const handleSwapFabOrder = async (first: FabItem, second: FabItem) => {
    try {
      await swapFabItemsOrder(first, second);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not reorder FAB icons.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, status);
      pushToast('success', `Order marked as ${status}.`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not update order.');
    }
  };

  const handleApproveDeposit = async (deposit: DepositItem) => {
    try {
      await approveDeposit(deposit);
      pushToast('success', 'Deposit approved and user wallet credited.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Approval failed.');
    }
  };

  const handleRejectDeposit = async (deposit: DepositItem) => {
    try {
      await rejectDeposit(deposit);
      pushToast('info', 'Deposit request rejected.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Rejection failed.');
    }
  };

  const handleSaveSettings = async (nextSettings: SiteSettings) => {
    try {
      await updateSiteSettings(nextSettings);
      pushToast('success', 'Settings saved.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    }
  };

  const handleTestTelegramBot = async (botToken: string, chatIds: string[]) => {
    try {
      const res = await sendTelegramTestMessage(botToken, chatIds);
      if (res.sent > 0 && res.failed === 0) {
        pushToast('success', `Test message sent to ${res.sent} Telegram admin(s).`);
      } else if (res.sent > 0) {
        pushToast(
          'info',
          `Sent to ${res.sent}, failed for ${res.failed}: ${res.lastError || 'Check Chat ID'}`
        );
      } else {
        pushToast('error', res.lastError || 'Failed to send Telegram test message.');
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Telegram test failed.');
    }
  };

  const handleToggleUserAdmin = async (uid: string, makeAdmin: boolean) => {
    try {
      await toggleUserAdminRole(uid, makeAdmin);
      pushToast('success', makeAdmin ? 'User granted Admin access.' : 'Admin access removed.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to update role.');
    }
  };

  if (authLoading) {
    return <BrandScreenLoader label="Connecting to SM FF LIKE BD..." />;
  }

  // Default to Landing Page when not logged in; block all private user/admin pages
  if (!authUser) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        {guestView === 'landing' ? (
          <>
            <LandingPage
              settings={settings}
              packages={packages}
              fabItems={fabItems}
              onOpenLogin={() => setGuestView('login')}
              onOpenRegister={() => setGuestView('register')}
            />
            <FloatingFabWidget
              enabled={settings.fabEnabled !== false}
              alwaysOpen={settings.fabAlwaysOpen !== false}
              items={fabItems}
              bottomClass="bottom-5"
            />
          </>
        ) : (
          <LoginGate
            settings={settings}
            mode={guestView}
            onModeChange={setGuestView}
            onBack={() => setGuestView('landing')}
            onGoogleLogin={handleGoogleLogin}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-white text-neutral-950 flex flex-col">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Navbar
        settings={settings}
        activePage={activePage}
        isAdmin={adminStatus}
        onNavigate={setActivePage}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {activePage === 'services' && (
              <ServicePage
                settings={settings}
                user={effectiveProfile}
                packages={packages}
                userOrders={userOrders}
                loading={packagesLoading}
                onBuyPackage={handleBuyPackage}
                onNavigate={setActivePage}
              />
            )}

            {activePage === 'orders' && (
              <OrdersPage
                orders={userOrders}
                loading={ordersLoading}
                onNavigate={setActivePage}
              />
            )}

            {activePage === 'profile' && (
              <ProfilePage
                user={effectiveProfile}
                paymentMethods={paymentMethods}
                deposits={userDeposits}
                orders={userOrders}
                transactions={userTransactions}
                onSubmitDeposit={handleSubmitDeposit}
              />
            )}

            {activePage === 'admin' && adminStatus && (
              <AdminPanel
                currentUserUid={authUser.uid}
                users={allUsers}
                packages={packages}
                orders={allOrders}
                deposits={allDeposits}
                transactions={allTransactions}
                paymentMethods={paymentMethods}
                fabItems={fabItems}
                settings={settings}
                onCreatePackage={handleCreatePackage}
                onUpdatePackage={handleUpdatePackage}
                onDeletePackage={handleDeletePackage}
                onCreatePaymentMethod={handleCreatePaymentMethod}
                onUpdatePaymentMethod={handleUpdatePaymentMethod}
                onDeletePaymentMethod={handleDeletePaymentMethod}
                onCreateFabItem={handleCreateFabItem}
                onUpdateFabItem={handleUpdateFabItem}
                onDeleteFabItem={handleDeleteFabItem}
                onSwapFabOrder={handleSwapFabOrder}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onApproveDeposit={handleApproveDeposit}
                onRejectDeposit={handleRejectDeposit}
                onSaveSettings={handleSaveSettings}
                onTestTelegramBot={handleTestTelegramBot}
                onToggleUserAdmin={handleToggleUserAdmin}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <FloatingFabWidget
        enabled={settings.fabEnabled !== false}
        alwaysOpen={settings.fabAlwaysOpen !== false}
        items={fabItems}
      />
    </div>
  );
}
