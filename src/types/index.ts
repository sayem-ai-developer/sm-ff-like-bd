export type OrderStatus = 'Running' | 'Complete';
export type DepositStatus = 'Pending' | 'Approved' | 'Rejected';
export type TransactionType = 'Deposit' | 'Purchase';
export type TransactionStatus = 'Pending' | 'Completed' | 'Rejected';
export type UserRole = 'user' | 'admin';

export type AppPage = 'services' | 'orders' | 'profile' | 'admin';
export type AdminTab =
  | 'dashboard'
  | 'packages'
  | 'orders'
  | 'deposits'
  | 'transactions'
  | 'payments'
  | 'fab'
  | 'users'
  | 'settings';

export type FabIconType =
  | 'telegram'
  | 'whatsapp'
  | 'messenger'
  | 'youtube'
  | 'support'
  | 'phone'
  | 'globe'
  | 'thumbsup';

export interface FabItem {
  id: string;
  label: string;
  url: string;
  icon: FabIconType;
  color: string;
  visible: boolean;
  order: number;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photo: string;
  wallet: number;
  createdAt: number;
  role?: UserRole;
}

export interface PackageItem {
  id: string;
  title: string;
  price: number;
  limit: number;
  unlimited: boolean;
  durationDays: number;
  benefits: string[];
  active: boolean;
}

export interface OrderItem {
  id: string;
  uid: string;
  gameUid?: string;
  packageId: string;
  packageName: string;
  price: number;
  durationDays?: number;
  autoCompleteAt?: number;
  status: OrderStatus;
  createdAt: number;
}

export interface PaymentMethodItem {
  id: string;
  name: string;
  number: string;
  accountType?: string;
  active: boolean;
}

export interface DepositItem {
  id: string;
  uid: string;
  method: string;
  amount: number;
  trxId: string;
  transactionId?: string;
  status: DepositStatus;
  createdAt: number;
}

export interface TransactionItem {
  id: string;
  uid: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  createdAt: number;
  updatedAt?: number;
  // Deposit details
  depositId?: string;
  method?: string;
  trxId?: string;
  // Purchase details
  orderId?: string;
  packageName?: string;
  gameUid?: string;
  durationDays?: number;
}

export interface SiteSettings {
  websiteName: string;
  websiteTagline: string;
  adminEmails?: string[];
  telegramBotEnabled?: boolean;
  telegramBotToken?: string;
  telegramAdminIds?: string[];
  fabEnabled?: boolean;
  fabAlwaysOpen?: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
