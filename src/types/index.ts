export type TableStatus = 'idle' | 'in_use' | 'reserved' | 'maintenance';
export type BillingMode = 'hourly' | 'fixed';
export type TableType = 'billiards' | 'boardgame';
export type SessionStatus = 'active' | 'completed';

export interface Table {
  id: string;
  number: string;
  type: TableType;
  name: string;
  hourlyRate: number;
  status: TableStatus;
  currentSession?: Session;
}

export interface Session {
  id: string;
  tableId: string;
  startTime: Date;
  billingMode: BillingMode;
  hourlyRate: number;
  fixedAmount?: number;
  memberId?: string;
  rentals: RentalItem[];
  status: SessionStatus;
}

export type MemberLevel = 'normal' | 'silver' | 'gold' | 'diamond';

export interface Member {
  id: string;
  name: string;
  phone: string;
  level: MemberLevel;
  balance: number;
  points: number;
  totalSpent: number;
  registerDate: Date;
  consumptionHistory: ConsumptionRecord[];
  rechargeHistory: RechargeRecord[];
  pointHistory: PointRecord[];
}

export interface ConsumptionRecord {
  id: string;
  date: Date;
  amount: number;
  description: string;
  pointsEarned: number;
}

export interface RechargeRecord {
  id: string;
  date: Date;
  amount: number;
  bonus: number;
  operator: string;
}

export interface PointRecord {
  id: string;
  date: Date;
  change: number;
  reason: string;
}

export type ReservationStatus = 'pending' | 'checked_in' | 'cancelled' | 'expired';

export interface Reservation {
  id: string;
  tableId: string;
  customerName: string;
  phone: string;
  startTime: Date;
  endTime: Date;
  status: ReservationStatus;
  createdAt: Date;
}

export type RentalItemStatus = 'rented' | 'returned';
export type RentalItemCategory = 'cue' | 'board' | 'accessory';

export interface RentalItem {
  id: string;
  rentalId: string;
  itemId: string;
  itemName: string;
  hourlyFee: number;
  deposit: number;
  startTime: Date;
  returnTime?: Date;
  status: RentalItemStatus;
}

export interface RentalCatalogItem {
  id: string;
  name: string;
  category: RentalItemCategory;
  hourlyFee: number;
  deposit: number;
  stock: number;
  available: number;
}

export interface TableUsageStat {
  tableId: string;
  tableNumber: string;
  usageHours: number;
  usageRate: number;
  revenue: number;
  sessionCount: number;
}

export interface TimeSlotHeatmap {
  day: number;
  hour: number;
  count: number;
}

export interface RevenueTrendItem {
  date: string;
  revenue: number;
  memberRevenue: number;
  walkInRevenue: number;
}

export type PaymentMethod = 'cash' | 'wechat' | 'alipay' | 'balance' | 'points';

export interface PaymentDetail {
  method: PaymentMethod;
  balanceUsed?: number;
  pointsUsed?: number;
  cashAmount?: number;
}

export interface AppStoreActions {
  openTable: (tableId: string, mode: BillingMode, memberId?: string) => void;
  closeTable: (sessionId: string, payment: PaymentDetail) => number;
  addReservation: (data: Omit<Reservation, 'id' | 'createdAt' | 'status'>) => void;
  checkInReservation: (id: string) => void;
  cancelReservation: (id: string) => void;
  rechargeMember: (memberId: string, amount: number, bonus: number, operator: string) => void;
  deductMemberBalance: (memberId: string, amount: number, description: string) => void;
  addPoints: (memberId: string, points: number, reason: string) => void;
  deductPoints: (memberId: string, points: number, reason: string) => void;
  rentItem: (itemId: string, sessionId: string) => void;
  returnItem: (rentalId: string) => number;
  createMember: (data: Omit<Member, 'id' | 'registerDate' | 'consumptionHistory' | 'rechargeHistory' | 'pointHistory' | 'totalSpent' | 'balance' | 'points'>) => void;
  exchangePoints: (memberId: string, points: number, reward: string) => void;
}
