import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Table,
  Session,
  Member,
  Reservation,
  RentalCatalogItem,
  RentalItem,
  BillingMode,
  PaymentDetail,
  MemberLevel,
} from '@/types';
import {
  calculateHourlyFee,
  calculateFixedFee,
  calculateRentalFee,
  applyMemberDiscount,
  calculatePoints,
} from '@/utils/billing';
import { addHours, addMinutes, subHours, subDays, subMinutes, formatISO } from 'date-fns';

export type UserRole = 'admin' | 'staff';

interface AppStore {
  tables: Table[];
  sessions: Session[];
  members: Member[];
  reservations: Reservation[];
  rentalCatalog: RentalCatalogItem[];
  rentalItems: RentalItem[];
  todayRevenue: number;
  currentUser: { username: string; name: string; role: UserRole } | null;
  user: { username: string; name: string; role: UserRole } | null;
  isAuthenticated: boolean;

  openTable: (
    tableId: string,
    mode: BillingMode,
    hourlyRate: number,
    fixedAmount?: number,
    memberId?: string
  ) => void;
  closeTable: (sessionId: string, paymentDetail: PaymentDetail) => number;
  addReservation: (
    data: Omit<Reservation, 'id' | 'createdAt' | 'status'>
  ) => void;
  checkInReservation: (id: string) => void;
  cancelReservation: (id: string) => void;
  expireReservation: (id: string) => void;
  rechargeMember: (
    memberId: string,
    amount: number,
    bonus: number,
    operator: string
  ) => void;
  deductMemberBalance: (
    memberId: string,
    amount: number,
    description: string
  ) => void;
  addPoints: (memberId: string, points: number, reason: string) => void;
  deductPoints: (memberId: string, points: number, reason: string) => void;
  createMember: (
    data: Omit<
      Member,
      | 'id'
      | 'registerDate'
      | 'consumptionHistory'
      | 'rechargeHistory'
      | 'pointHistory'
      | 'totalSpent'
      | 'balance'
      | 'points'
    >
  ) => void;
  exchangePoints: (
    memberId: string,
    points: number,
    rewardName: string,
    rewardValue: number
  ) => void;
  rentItem: (itemId: string, sessionId: string) => void;
  returnItem: (rentalId: string) => number;
  login: (username: string, password: string, role?: UserRole) => boolean;
  logout: () => void;
}

const genId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const now = new Date();

function createMockTables(): Table[] {
  const tables: Table[] = [];
  for (let i = 1; i <= 8; i++) {
    tables.push({
      id: `tbl-A${i}`,
      number: `A${i}`,
      type: 'billiards',
      name: `台球桌 ${i}号`,
      hourlyRate: 58,
      status: 'idle',
    });
  }
  for (let i = 1; i <= 4; i++) {
    tables.push({
      id: `tbl-B${i}`,
      number: `B${i}`,
      type: 'boardgame',
      name: `桌游区 ${i}号`,
      hourlyRate: 38,
      status: 'idle',
    });
  }
  return tables;
}

function createMockMembers(): Member[] {
  const members: Member[] = [];
  const names = [
    '张伟', '李娜', '王强', '刘洋', '陈静', '杨帆', '赵敏', '黄磊',
  ];
  const levels: MemberLevel[] = [
    'normal', 'normal', 'normal', 'silver',
    'silver', 'gold', 'gold', 'diamond',
  ];
  const phones = [
    '13800138001', '13800138002', '13800138003', '13800138004',
    '13800138005', '13800138006', '13800138007', '13800138008',
  ];
  const baseBalances = [200, 350, 500, 800, 1200, 2000, 3500, 8000];
  const basePoints = [180, 320, 560, 1200, 2100, 4500, 8800, 18000];
  const baseSpent = [500, 1200, 2500, 4800, 7200, 15000, 28000, 65000];

  for (let i = 0; i < 8; i++) {
    const level = levels[i];
    const registerDate = subDays(now, 30 + i * 25 + Math.floor(Math.random() * 60));

    const consumptionHistory = [];
    const rechargeHistory = [];
    const pointHistory = [];

    for (let j = 0; j < 5 + Math.floor(Math.random() * 6); j++) {
      const date = subDays(now, j * 4 + Math.floor(Math.random() * 3));
      const amount = Math.round((50 + Math.random() * 400) * 100) / 100;
      const points = calculatePoints(amount, level);
      consumptionHistory.push({
        id: `cons-${genId()}`,
        date,
        amount,
        description: j % 3 === 0 ? '台球消费' : j % 3 === 1 ? '桌游消费' : '综合消费',
        pointsEarned: points,
      });
      pointHistory.push({
        id: `pt-cons-${genId()}`,
        date,
        change: points,
        reason: `消费积分 - ${j % 3 === 0 ? '台球' : j % 3 === 1 ? '桌游' : '综合'}`,
      });
    }

    for (let j = 0; j < 2 + Math.floor(Math.random() * 3); j++) {
      const date = subDays(now, j * 10 + Math.floor(Math.random() * 5));
      const amount = [500, 1000, 2000, 5000][Math.floor(Math.random() * 4)];
      const bonus =
        amount >= 5000 ? 1000 : amount >= 2000 ? 300 : amount >= 1000 ? 100 : amount >= 500 ? 30 : 0;
      rechargeHistory.push({
        id: `rech-${genId()}`,
        date,
        amount,
        bonus,
        operator: j % 2 === 0 ? 'admin' : 'staff',
      });
      pointHistory.push({
        id: `pt-rech-${genId()}`,
        date,
        change: Math.floor(amount / 10),
        reason: `充值赠送积分 - ¥${amount}`,
      });
    }

    if (Math.random() > 0.5) {
      const date = subDays(now, Math.floor(Math.random() * 15));
      const deductPts = [100, 300, 500, 1000][Math.floor(Math.random() * 4)];
      pointHistory.push({
        id: `pt-exch-${genId()}`,
        date,
        change: -deductPts,
        reason: `积分兑换 - ${['饮品券', '小时券', '会员卡升级', '精美礼品'][Math.floor(Math.random() * 4)]}`,
      });
    }

    members.push({
      id: `mem-${i + 1}`,
      name: names[i],
      phone: phones[i],
      level,
      balance: baseBalances[i] + Math.floor(Math.random() * 500),
      points: basePoints[i] + Math.floor(Math.random() * 500),
      totalSpent: baseSpent[i] + Math.floor(Math.random() * 5000),
      registerDate,
      consumptionHistory: consumptionHistory.reverse(),
      rechargeHistory: rechargeHistory.reverse(),
      pointHistory: pointHistory.reverse(),
    });
  }
  return members;
}

function createMockRentalCatalog(): RentalCatalogItem[] {
  return [
    {
      id: 'rc-cue-1',
      name: '标准台球杆',
      category: 'cue',
      hourlyFee: 10,
      deposit: 200,
      stock: 20,
      available: 18,
    },
    {
      id: 'rc-cue-2',
      name: '高级碳纤维杆',
      category: 'cue',
      hourlyFee: 25,
      deposit: 800,
      stock: 8,
      available: 7,
    },
    {
      id: 'rc-cue-3',
      name: '职业比赛专用杆',
      category: 'cue',
      hourlyFee: 50,
      deposit: 2000,
      stock: 3,
      available: 3,
    },
    {
      id: 'rc-board-1',
      name: '麻将套装',
      category: 'board',
      hourlyFee: 8,
      deposit: 300,
      stock: 6,
      available: 5,
    },
    {
      id: 'rc-board-2',
      name: '国际象棋',
      category: 'board',
      hourlyFee: 5,
      deposit: 150,
      stock: 5,
      available: 5,
    },
    {
      id: 'rc-board-3',
      name: '围棋套装',
      category: 'board',
      hourlyFee: 5,
      deposit: 150,
      stock: 5,
      available: 5,
    },
    {
      id: 'rc-board-4',
      name: '狼人杀卡牌',
      category: 'board',
      hourlyFee: 3,
      deposit: 50,
      stock: 10,
      available: 10,
    },
    {
      id: 'rc-acc-1',
      name: '巧粉/擦杆布套装',
      category: 'accessory',
      hourlyFee: 2,
      deposit: 20,
      stock: 30,
      available: 29,
    },
  ];
}

function createInitialSessionsAndRentals(
  tables: Table[],
  members: Member[],
  catalog: RentalCatalogItem[]
): { sessions: Session[]; rentalItems: RentalItem[]; tables: Table[] } {
  const sessions: Session[] = [];
  const rentalItems: RentalItem[] = [];

  const inUseIndexes = [0, 1, 2, 4, 8];
  const memberIds = [undefined, members[0].id, members[3].id, members[5].id, members[7].id];
  const offsets = [1.5, 2, 2.8, 1, 2.2];

  inUseIndexes.forEach((tblIdx, i) => {
    const tbl = tables[tblIdx];
    const startTime = subHours(now, offsets[i]);
    const sessionId = `sess-${genId()}`;
    const mode: BillingMode = i % 2 === 0 ? 'hourly' : 'fixed';

    const session: Session = {
      id: sessionId,
      tableId: tbl.id,
      startTime,
      billingMode: mode,
      hourlyRate: tbl.hourlyRate,
      fixedAmount: mode === 'fixed' ? (tbl.type === 'billiards' ? 150 : 100) : undefined,
      memberId: memberIds[i],
      rentals: [],
      status: 'active',
    };

    tbl.status = 'in_use';
    tbl.currentSession = session;
    sessions.push(session);

    if (i === 0 || i === 2) {
      const catIdx = i === 0 ? 0 : 1;
      const item = catalog[catIdx];
      const rental: RentalItem = {
        id: `rent-${genId()}`,
        rentalId: `rent-${genId()}`,
        itemId: item.id,
        itemName: item.name,
        hourlyFee: item.hourlyFee,
        deposit: item.deposit,
        startTime: addMinutes(startTime, 5),
        status: 'rented',
      };
      rentalItems.push(rental);
      item.available -= 1;
    }

    if (i === 4) {
      const item = catalog[7];
      const rental: RentalItem = {
        id: `rent-${genId()}`,
        rentalId: `rent-${genId()}`,
        itemId: item.id,
        itemName: item.name,
        hourlyFee: item.hourlyFee,
        deposit: item.deposit,
        startTime: addMinutes(startTime, 10),
        status: 'rented',
      };
      rentalItems.push(rental);
      item.available -= 1;
    }
  });

  const reservedIndexes = [3, 9];
  reservedIndexes.forEach((idx) => {
    tables[idx].status = 'reserved';
  });

  return { sessions, rentalItems, tables };
}

function createMockReservations(tables: Table[]): Reservation[] {
  const reservedTableIds = tables.filter((t) => t.status === 'reserved').map((t) => t.id);
  const otherIdleTableIds = tables
    .filter((t) => t.status === 'idle')
    .map((t) => t.id)
    .slice(0, 2);

  const reservations: Reservation[] = [
    {
      id: `resv-${genId()}`,
      tableId: reservedTableIds[0] || 'tbl-A4',
      customerName: '孙先生',
      phone: '13912345671',
      startTime: addMinutes(now, 15),
      endTime: addHours(now, 2.25),
      status: 'pending',
      createdAt: subHours(now, 3),
    },
    {
      id: `resv-${genId()}`,
      tableId: reservedTableIds[1] || 'tbl-B2',
      customerName: '周女士',
      phone: '13912345672',
      startTime: addMinutes(now, 25),
      endTime: addHours(now, 3),
      status: 'pending',
      createdAt: subMinutes(now, 45),
    },
    {
      id: `resv-${genId()}`,
      tableId: otherIdleTableIds[0] || 'tbl-A6',
      customerName: '吴先生',
      phone: '13912345673',
      startTime: addHours(now, 2),
      endTime: addHours(now, 4),
      status: 'pending',
      createdAt: subDays(now, 1),
    },
    {
      id: `resv-${genId()}`,
      tableId: otherIdleTableIds[1] || 'tbl-B4',
      customerName: '郑女士',
      phone: '13912345674',
      startTime: addHours(now, 5),
      endTime: addHours(now, 7),
      status: 'pending',
      createdAt: subHours(now, 8),
    },
  ];

  return reservations;
}

const rawTables = createMockTables();
const rawMembers = createMockMembers();
const rawCatalog = createMockRentalCatalog();
const { sessions: initSessions, rentalItems: initRentals, tables: initTables } =
  createInitialSessionsAndRentals(rawTables, rawMembers, rawCatalog);
const initReservations = createMockReservations(initTables);

let todayRevenueBase = 0;
rawMembers.slice(0, 4).forEach((m) => {
  const todayCons = m.consumptionHistory.filter(
    (c) => formatISO(c.date).slice(0, 10) === formatISO(now).slice(0, 10)
  );
  todayCons.forEach((c) => (todayRevenueBase += c.amount));
});
initSessions.forEach((s) => {
  if (s.billingMode === 'fixed' && s.fixedAmount) {
    todayRevenueBase += s.fixedAmount * 0.5;
  } else {
    const { fee } = calculateHourlyFee(s.startTime, s.hourlyRate);
    todayRevenueBase += fee * 0.5;
  }
});
initRentals.forEach((r) => {
  const { fee } = calculateRentalFee(r.startTime, r.hourlyFee);
  todayRevenueBase += fee * 0.5;
});

const initialState: Omit<AppStore, keyof { [K in keyof AppStore as AppStore[K] extends (...args: any[]) => any ? K : never]: AppStore[K] }> = {
  tables: initTables,
  sessions: initSessions,
  members: rawMembers,
  reservations: initReservations,
  rentalCatalog: rawCatalog,
  rentalItems: initRentals,
  todayRevenue: Math.round(todayRevenueBase * 100) / 100,
  currentUser: null,
  user: null,
  isAuthenticated: false,
};

const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      openTable: (tableId, mode, hourlyRate, fixedAmount, memberId) => {
        set((state) => {
          const table = state.tables.find((t) => t.id === tableId);
          if (!table || table.status === 'in_use') return state;

          const sessionId = `sess-${genId()}`;
          const newSession: Session = {
            id: sessionId,
            tableId,
            startTime: new Date(),
            billingMode: mode,
            hourlyRate,
            fixedAmount: mode === 'fixed' ? fixedAmount : undefined,
            memberId,
            rentals: [],
            status: 'active',
          };

          const newTables = state.tables.map((t) =>
            t.id === tableId
              ? { ...t, status: 'in_use' as const, currentSession: newSession }
              : t
          );

          return {
            tables: newTables,
            sessions: [...state.sessions, newSession],
          };
        });
      },

      closeTable: (sessionId, paymentDetail) => {
        const state = get();
        const session = state.sessions.find((s) => s.id === sessionId);
        if (!session || session.status !== 'active') return 0;

        let baseFee = 0;
        if (session.billingMode === 'fixed' && session.fixedAmount) {
          const { fee } = calculateFixedFee(
            session.startTime,
            session.fixedAmount,
            session.hourlyRate
          );
          baseFee = fee;
        } else {
          const { fee } = calculateHourlyFee(session.startTime, session.hourlyRate);
          baseFee = fee;
        }

        let rentalFees = 0;
        const returnRentals: RentalItem[] = [];
        state.rentalItems
          .filter((r) => r.status === 'rented')
          .forEach((r) => {
            const sess = state.sessions.find((s) => s.id === sessionId);
            if (sess && sess.rentals.some((sr) => sr.id === r.id)) {
              const { fee } = calculateRentalFee(r.startTime, r.hourlyFee);
              rentalFees += fee;
              returnRentals.push({ ...r, returnTime: new Date(), status: 'returned' });
            }
          });

        const subtotal = baseFee + rentalFees;

        let member: Member | undefined;
        let finalAmount = subtotal;
        if (session.memberId) {
          member = state.members.find((m) => m.id === session.memberId);
          if (member) {
            const d = applyMemberDiscount(subtotal, member.level);
            finalAmount = d.finalAmount;
          }
        }

        set((state) => {
          const newSessions = state.sessions.map((s) =>
            s.id === sessionId ? { ...s, status: 'completed' as const } : s
          );

          const newTables = state.tables.map((t) =>
            t.id === session.tableId
              ? { ...t, status: 'idle' as const, currentSession: undefined }
              : t
          );

          let newMembers = state.members;
          if (member) {
            const pointsEarned = calculatePoints(finalAmount, member.level);
            const consRecord = {
              id: `cons-${genId()}`,
              date: new Date(),
              amount: finalAmount,
              description: session.billingMode === 'fixed' ? '固定时长消费' : '按时消费',
              pointsEarned,
            };

            newMembers = state.members.map((m) => {
              if (m.id !== member!.id) return m;

              let newBalance = m.balance;
              let newPoints = m.points;
              const newPointHistory = [...m.pointHistory];

              if (paymentDetail.balanceUsed) {
                newBalance -= paymentDetail.balanceUsed;
              }
              if (paymentDetail.pointsUsed) {
                newPoints -= paymentDetail.pointsUsed;
                newPointHistory.unshift({
                  id: `pt-deduct-${genId()}`,
                  date: new Date(),
                  change: -paymentDetail.pointsUsed,
                  reason: '抵扣消费金额',
                });
              }
              if (pointsEarned > 0) {
                newPointHistory.unshift({
                  id: `pt-earn-${genId()}`,
                  date: new Date(),
                  change: pointsEarned,
                  reason: '消费赠积分',
                });
                newPoints += pointsEarned;
              }

              return {
                ...m,
                balance: Math.max(0, newBalance),
                points: Math.max(0, newPoints),
                totalSpent: m.totalSpent + finalAmount,
                consumptionHistory: [consRecord, ...m.consumptionHistory],
                pointHistory: newPointHistory,
              };
            });
          }

          const newRentalItems = state.rentalItems.map((r) => {
            const ret = returnRentals.find((x) => x.id === r.id);
            if (ret) return ret;
            return r;
          });

          const newCatalog = state.rentalCatalog.map((c) => {
            const returned = returnRentals.filter((r) => r.itemId === c.id);
            if (returned.length > 0) {
              return { ...c, available: c.available + returned.length };
            }
            return c;
          });

          return {
            sessions: newSessions,
            tables: newTables,
            members: newMembers,
            rentalItems: newRentalItems,
            rentalCatalog: newCatalog,
            todayRevenue: state.todayRevenue + finalAmount,
          };
        });

        return finalAmount;
      },

      addReservation: (data) => {
        set((state) => {
          const newReservation: Reservation = {
            ...data,
            id: `resv-${genId()}`,
            status: 'pending',
            createdAt: new Date(),
          };

          const newTables = state.tables.map((t) =>
            t.id === data.tableId && t.status === 'idle'
              ? { ...t, status: 'reserved' as const }
              : t
          );

          return {
            reservations: [...state.reservations, newReservation],
            tables: newTables,
          };
        });
      },

      checkInReservation: (id) => {
        const state = get();
        const reservation = state.reservations.find((r) => r.id === id);
        if (!reservation || reservation.status !== 'pending') return;

        set((state) => {
          const newReservations = state.reservations.map((r) =>
            r.id === id ? { ...r, status: 'checked_in' as const } : r
          );

          const table = state.tables.find((t) => t.id === reservation.tableId);
          if (!table) return { reservations: newReservations };

          const sessionId = `sess-${genId()}`;
          const newSession: Session = {
            id: sessionId,
            tableId: reservation.tableId,
            startTime: new Date(),
            billingMode: 'hourly',
            hourlyRate: table.hourlyRate,
            rentals: [],
            status: 'active',
          };

          const newTables = state.tables.map((t) =>
            t.id === reservation.tableId
              ? { ...t, status: 'in_use' as const, currentSession: newSession }
              : t
          );

          return {
            reservations: newReservations,
            tables: newTables,
            sessions: [...state.sessions, newSession],
          };
        });
      },

      cancelReservation: (id) => {
        set((state) => {
          const reservation = state.reservations.find((r) => r.id === id);
          const newReservations = state.reservations.map((r) =>
            r.id === id ? { ...r, status: 'cancelled' as const } : r
          );

          let newTables = state.tables;
          if (reservation) {
            const hasOtherPending = state.reservations.some(
              (r) =>
                r.id !== id &&
                r.tableId === reservation.tableId &&
                r.status === 'pending'
            );
            if (!hasOtherPending) {
              newTables = state.tables.map((t) =>
                t.id === reservation.tableId && t.status === 'reserved'
                  ? { ...t, status: 'idle' as const }
                  : t
              );
            }
          }

          return { reservations: newReservations, tables: newTables };
        });
      },

      expireReservation: (id) => {
        set((state) => {
          const reservation = state.reservations.find((r) => r.id === id);
          const newReservations = state.reservations.map((r) =>
            r.id === id ? { ...r, status: 'expired' as const } : r
          );

          let newTables = state.tables;
          if (reservation) {
            const hasOtherPending = state.reservations.some(
              (r) =>
                r.id !== id &&
                r.tableId === reservation.tableId &&
                r.status === 'pending'
            );
            if (!hasOtherPending) {
              newTables = state.tables.map((t) =>
                t.id === reservation.tableId && t.status === 'reserved'
                  ? { ...t, status: 'idle' as const }
                  : t
              );
            }
          }

          return { reservations: newReservations, tables: newTables };
        });
      },

      rechargeMember: (memberId, amount, bonus, operator) => {
        set((state) => {
          const record = {
            id: `rech-${genId()}`,
            date: new Date(),
            amount,
            bonus,
            operator,
          };
          const pointRecord = {
            id: `pt-rech-${genId()}`,
            date: new Date(),
            change: Math.floor(amount / 10),
            reason: `充值赠送积分 - ¥${amount}`,
          };

          return {
            members: state.members.map((m) =>
              m.id === memberId
                ? {
                    ...m,
                    balance: m.balance + amount + bonus,
                    points: m.points + Math.floor(amount / 10),
                    rechargeHistory: [record, ...m.rechargeHistory],
                    pointHistory: [pointRecord, ...m.pointHistory],
                  }
                : m
            ),
          };
        });
      },

      deductMemberBalance: (memberId, amount, description) => {
        set((state) => {
          const member = state.members.find((m) => m.id === memberId);
          if (!member) return state;

          const pointsEarned = calculatePoints(amount, member.level);
          const consRecord = {
            id: `cons-${genId()}`,
            date: new Date(),
            amount,
            description,
            pointsEarned,
          };
          const pointRecord = {
            id: `pt-earn-${genId()}`,
            date: new Date(),
            change: pointsEarned,
            reason: `消费赠积分 - ${description}`,
          };

          return {
            members: state.members.map((m) =>
              m.id === memberId
                ? {
                    ...m,
                    balance: Math.max(0, m.balance - amount),
                    points: m.points + pointsEarned,
                    totalSpent: m.totalSpent + amount,
                    consumptionHistory: [consRecord, ...m.consumptionHistory],
                    pointHistory: [pointRecord, ...m.pointHistory],
                  }
                : m
            ),
            todayRevenue: state.todayRevenue + amount,
          };
        });
      },

      addPoints: (memberId, points, reason) => {
        set((state) => {
          const record = {
            id: `pt-add-${genId()}`,
            date: new Date(),
            change: points,
            reason,
          };
          return {
            members: state.members.map((m) =>
              m.id === memberId
                ? {
                    ...m,
                    points: m.points + points,
                    pointHistory: [record, ...m.pointHistory],
                  }
                : m
            ),
          };
        });
      },

      deductPoints: (memberId, points, reason) => {
        set((state) => {
          const record = {
            id: `pt-deduct-${genId()}`,
            date: new Date(),
            change: -points,
            reason,
          };
          return {
            members: state.members.map((m) =>
              m.id === memberId
                ? {
                    ...m,
                    points: Math.max(0, m.points - points),
                    pointHistory: [record, ...m.pointHistory],
                  }
                : m
            ),
          };
        });
      },

      createMember: (data) => {
        set((state) => {
          const newMember: Member = {
            ...data,
            id: `mem-${genId()}`,
            registerDate: new Date(),
            balance: 0,
            points: 0,
            totalSpent: 0,
            consumptionHistory: [],
            rechargeHistory: [],
            pointHistory: [],
          };
          return { members: [...state.members, newMember] };
        });
      },

      exchangePoints: (memberId, points, rewardName, rewardValue) => {
        set((state) => {
          const member = state.members.find((m) => m.id === memberId);
          if (!member || member.points < points) return state;

          const deductRecord = {
            id: `pt-exch-${genId()}`,
            date: new Date(),
            change: -points,
            reason: `积分兑换 - ${rewardName}`,
          };
          const consRecord = {
            id: `cons-exch-${genId()}`,
            date: new Date(),
            amount: rewardValue,
            description: `积分兑换 - ${rewardName}`,
            pointsEarned: 0,
          };

          return {
            members: state.members.map((m) =>
              m.id === memberId
                ? {
                    ...m,
                    points: m.points - points,
                    totalSpent: m.totalSpent + rewardValue,
                    pointHistory: [deductRecord, ...m.pointHistory],
                    consumptionHistory: [consRecord, ...m.consumptionHistory],
                  }
                : m
            ),
            todayRevenue: state.todayRevenue + rewardValue,
          };
        });
      },

      rentItem: (itemId, sessionId) => {
        set((state) => {
          const catalogItem = state.rentalCatalog.find((c) => c.id === itemId);
          if (!catalogItem || catalogItem.available <= 0) return state;

          const session = state.sessions.find((s) => s.id === sessionId);
          if (!session) return state;

          const rentalId = `rent-${genId()}`;
          const rental: RentalItem = {
            id: rentalId,
            rentalId,
            itemId: catalogItem.id,
            itemName: catalogItem.name,
            hourlyFee: catalogItem.hourlyFee,
            deposit: catalogItem.deposit,
            startTime: new Date(),
            status: 'rented',
          };

          const newSessions = state.sessions.map((s) =>
            s.id === sessionId
              ? { ...s, rentals: [...s.rentals, rental] }
              : s
          );

          const newCatalog = state.rentalCatalog.map((c) =>
            c.id === itemId ? { ...c, available: c.available - 1 } : c
          );

          return {
            rentalItems: [...state.rentalItems, rental],
            sessions: newSessions,
            rentalCatalog: newCatalog,
          };
        });
      },

      returnItem: (rentalId) => {
        const state = get();
        const rental = state.rentalItems.find((r) => r.rentalId === rentalId);
        if (!rental || rental.status !== 'rented') return 0;

        const { fee } = calculateRentalFee(rental.startTime, rental.hourlyFee);

        set((state) => {
          const newRentalItems = state.rentalItems.map((r) =>
            r.rentalId === rentalId
              ? { ...r, returnTime: new Date(), status: 'returned' as const }
              : r
          );

          const newCatalog = state.rentalCatalog.map((c) =>
            c.id === rental.itemId ? { ...c, available: c.available + 1 } : c
          );

          const newSessions = state.sessions.map((s) => ({
            ...s,
            rentals: s.rentals.map((r) =>
              r.rentalId === rentalId
                ? { ...r, returnTime: new Date(), status: 'returned' as const }
                : r
            ),
          }));

          return {
            rentalItems: newRentalItems,
            rentalCatalog: newCatalog,
            sessions: newSessions,
            todayRevenue: state.todayRevenue + fee,
          };
        });

        return fee;
      },

      login: (username, password, role) => {
        const expectedRole = role || (username === 'admin' ? 'admin' : 'staff');
        const expectedPassword = expectedRole === 'admin' ? 'admin' : 'staff';

        if (username === expectedRole && password === expectedPassword) {
          const userData = {
            username,
            name: expectedRole === 'admin' ? '系统管理员' : '前台员工',
            role: expectedRole,
          };
          set({
            currentUser: userData,
            user: userData,
            isAuthenticated: true,
          });
          return true;
        }
        return false;
      },

      logout: () => {
        set({
          currentUser: null,
          user: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: 'billiards-boardgame-store',
    }
  )
);

export const useStore = useAppStore;
