import { useEffect, useState, useMemo } from 'react';
import {
  Monitor,
  Users,
  CircleDollarSign,
  CalendarClock,
  Clock,
  TrendingUp,
  Phone,
  Gamepad2,
  Cigarette,
} from 'lucide-react';
import { useStore } from '@/store';
import {
  calculateHourlyFee,
  calculateFixedFee,
  formatDuration,
  formatCurrency,
} from '@/utils/billing';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Table, Session, Reservation, Member } from '@/types';

function useTicker(interval: number = 5000) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), interval);
    return () => clearInterval(id);
  }, [interval]);
}

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

interface SessionFeeInfo {
  minutes: number;
  fee: number;
  durationText: string;
  member?: Member;
  rentalCount: number;
}

function computeSessionFee(
  session: Session,
  members: Member[]
): SessionFeeInfo {
  let minutes = 0;
  let fee = 0;
  if (session.billingMode === 'fixed' && session.fixedAmount) {
    const r = calculateFixedFee(
      session.startTime,
      session.fixedAmount,
      session.hourlyRate
    );
    minutes = r.minutes;
    fee = r.fee;
  } else {
    const r = calculateHourlyFee(session.startTime, session.hourlyRate);
    minutes = r.minutes;
    fee = r.fee;
  }
  const member = session.memberId
    ? members.find((m) => m.id === session.memberId)
    : undefined;
  const rentalCount = session.rentals.filter((r) => r.status === 'rented').length;
  return {
    minutes,
    fee,
    durationText: formatDuration(minutes),
    member,
    rentalCount,
  };
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
  suffix,
}: {
  icon: any;
  label: string;
  value: string | number;
  accent: 'green' | 'blue' | 'gold' | 'red';
  suffix?: string;
}) {
  const accentClasses: Record<string, string> = {
    green: 'from-emerald-500/20 to-emerald-500/5 text-emerald-400 border-emerald-500/30',
    blue: 'from-sky-500/20 to-sky-500/5 text-sky-400 border-sky-500/30',
    gold: 'from-gold-400/20 to-gold-400/5 text-gold-400 border-gold-400/30',
    red: 'from-orange-500/20 to-orange-500/5 text-orange-400 border-orange-500/30',
  };
  return (
    <div
      className={cn(
        'relative flex items-center gap-4 px-6 py-4 rounded-xl border bg-gradient-to-br backdrop-blur-sm overflow-hidden',
        accentClasses[accent]
      )}
    >
      <div className="shrink-0 w-14 h-14 rounded-xl bg-black/20 flex items-center justify-center">
        <Icon className="w-7 h-7" strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-gray-400 font-medium tracking-wider mb-1 uppercase">
          {label}
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold text-white font-mono tracking-tight">
            {value}
          </span>
          {suffix && (
            <span className="text-sm text-gray-400 font-medium">{suffix}</span>
          )}
        </div>
      </div>
      <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full opacity-20 blur-2xl bg-current" />
    </div>
  );
}

function StatusBadge({ status }: { status: Table['status'] }) {
  const cfg = {
    idle: { label: '空闲', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    in_use: { label: '使用中', cls: 'bg-orange-500/15 text-orange-400 border-orange-500/30' },
    reserved: { label: '预约中', cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
    maintenance: { label: '维护中', cls: 'bg-gray-500/15 text-gray-400 border-gray-500/30' },
  } as const;
  const c = cfg[status];
  return (
    <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border', c.cls)}>
      <span className={cn('w-1.5 h-1.5 rounded-full mr-1.5', status === 'in_use' ? 'bg-orange-400 animate-pulse' : status === 'idle' ? 'bg-emerald-400' : status === 'reserved' ? 'bg-sky-400' : 'bg-gray-400')} />
      {c.label}
    </span>
  );
}

function TypeTag({ type }: { type: Table['type'] }) {
  return type === 'billiards' ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-gold-400/10 text-gold-400 border border-gold-400/20">
      <Cigarette className="w-3 h-3" />
      台球
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-purple-400/10 text-purple-400 border border-purple-400/20">
      <Gamepad2 className="w-3 h-3" />
      桌游
    </span>
  );
}

function TableCard({
  table,
  sessionInfo,
  reservation,
}: {
  table: Table;
  sessionInfo?: SessionFeeInfo;
  reservation?: Reservation;
}) {
  const borderCls =
    table.status === 'in_use'
      ? 'border-orange-500/50 shadow-glow-inuse animate-glow'
      : table.status === 'reserved'
      ? 'border-sky-500/40 shadow-glow-reserved'
      : table.status === 'idle'
      ? 'border-emerald-500/30 shadow-glow-idle'
      : 'border-gray-500/30';

  return (
    <div
      className={cn(
        'relative rounded-2xl p-5 bg-gradient-to-br from-primary-800/80 to-primary-900/90 border-2 backdrop-blur-sm',
        'transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl cursor-default group',
        borderCls
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="text-2xl font-black text-white tracking-tight font-mono">
            {table.number}
          </div>
          <TypeTag type={table.type} />
        </div>
        <StatusBadge status={table.status} />
      </div>

      {table.status === 'in_use' && sessionInfo && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-black/30 rounded-xl p-3 border border-white/5">
              <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1.5">
                <Clock className="w-3.5 h-3.5" />
                已用时长
              </div>
              <div className="text-xl font-bold text-white font-mono tracking-wider">
                {sessionInfo.durationText}
              </div>
            </div>
            <div className="bg-black/30 rounded-xl p-3 border border-gold-400/10">
              <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-gold-400" />
                当前费用
              </div>
              <div className="text-2xl font-black text-gold-400 font-mono tracking-tight">
                {formatCurrency(sessionInfo.fee)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
            <span className={cn(
              'text-xs px-2 py-1 rounded-md font-medium',
              table.currentSession?.billingMode === 'fixed'
                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
            )}>
              {table.currentSession?.billingMode === 'fixed' ? '固定时长' : '按时计费'}
            </span>
            {sessionInfo.member && (
              <span className="text-xs px-2 py-1 rounded-md font-medium bg-gold-400/10 text-gold-300 border border-gold-400/20">
                会员：{sessionInfo.member.name}
              </span>
            )}
            {sessionInfo.rentalCount > 0 && (
              <span className="text-xs px-2 py-1 rounded-md font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                租借 {sessionInfo.rentalCount} 件
              </span>
            )}
          </div>
        </div>
      )}

      {table.status === 'idle' && (
        <div className="py-6 text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-2 group-hover:scale-110 transition-transform">
            <Monitor className="w-8 h-8 text-emerald-400" />
          </div>
          <div className="text-lg font-bold text-emerald-400">可开台</div>
          <div className="text-sm text-gray-400">
            单价 <span className="text-gold-400 font-mono font-semibold">{table.hourlyRate}</span> 元/小时
          </div>
        </div>
      )}

      {table.status === 'reserved' && reservation && (
        <div className="py-4 space-y-3">
          <div className="flex items-center justify-center gap-2 py-3 bg-sky-500/10 rounded-xl border border-sky-500/20">
            <CalendarClock className="w-5 h-5 text-sky-400 animate-pulse" />
            <span className="text-sky-300 font-semibold">即将到达</span>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">客户</span>
              <span className="text-white font-medium">{reservation.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">开始时间</span>
              <span className="text-sky-300 font-mono font-medium">
                {format(new Date(reservation.startTime), 'HH:mm')}
              </span>
            </div>
            <CountdownTimer targetTime={new Date(reservation.startTime)} />
          </div>
        </div>
      )}

      {table.status === 'maintenance' && (
        <div className="py-6 text-center">
          <div className="text-gray-400 font-medium">维护中</div>
          <div className="text-xs text-gray-500 mt-1">暂不可用</div>
        </div>
      )}
    </div>
  );
}

function CountdownTimer({ targetTime }: { targetTime: Date }) {
  const now = new Date();
  const diffMs = targetTime.getTime() - now.getTime();
  const diffMins = Math.max(0, Math.ceil(diffMs / 60000));
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  const isUrgent = diffMins <= 15;

  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-400">倒计时</span>
      <span
        className={cn(
          'font-mono font-bold text-lg',
          isUrgent ? 'text-red-400 animate-pulse' : 'text-sky-300'
        )}
      >
        {hours > 0 ? `${hours}小时` : ''}
        {mins}分钟
      </span>
    </div>
  );
}

function ReservationCard({
  reservation,
  table,
  onCheckIn,
}: {
  reservation: Reservation;
  table?: Table;
  onCheckIn: (id: string) => void;
}) {
  const now = new Date();
  const diffMs = new Date(reservation.startTime).getTime() - now.getTime();
  const diffMins = Math.ceil(diffMs / 60000);
  const isUrgent = diffMins > 0 && diffMins <= 15;

  return (
    <div
      className={cn(
        'rounded-xl p-4 border transition-all',
        isUrgent
          ? 'bg-red-500/10 border-red-500/40 animate-pulse-slow'
          : 'bg-primary-800/60 border-white/10 hover:border-sky-500/30'
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className={cn('font-bold text-lg', isUrgent ? 'text-red-300' : 'text-white')}>
            {reservation.customerName}
          </div>
          <div className="flex items-center gap-2 mt-1 text-sm">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-gold-400/10 text-gold-400 border border-gold-400/20 font-mono font-semibold">
              {table?.number ?? '-'}
            </span>
            <span className="text-gray-400 font-mono">
              {format(new Date(reservation.startTime), 'HH:mm')} -{' '}
              {format(new Date(reservation.endTime), 'HH:mm')}
            </span>
          </div>
        </div>
        {isUrgent && (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30">
            即将到达
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
        <div className="flex items-center gap-1.5 text-sm text-gray-400">
          <Phone className="w-3.5 h-3.5" />
          <span className="font-mono">{reservation.phone}</span>
        </div>
        <button
          onClick={() => onCheckIn(reservation.id)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-gold-400 to-gold-500 text-primary-900 hover:from-gold-500 hover:to-gold-600 transition-all shadow-md hover:shadow-gold-gold"
        >
          <TrendingUp className="w-3.5 h-3.5" />
          核销入场
        </button>
      </div>
    </div>
  );
}

export default function Dashboard() {
  useTicker(5000);
  const clockNow = useClock();

  const { tables, sessions, members, reservations, todayRevenue, checkInReservation } = useStore();

  const sessionMap = useMemo(() => {
    const map = new Map<string, Session>();
    sessions.forEach((s) => {
      if (s.status === 'active') map.set(s.tableId, s);
    });
    return map;
  }, [sessions]);

  const sessionFeeMap = useMemo(() => {
    const map = new Map<string, SessionFeeInfo>();
    sessions.forEach((s) => {
      if (s.status === 'active') {
        map.set(s.id, computeSessionFee(s, members));
      }
    });
    return map;
  }, [sessions, members]);

  const pendingReservationsSorted = useMemo(() => {
    return reservations
      .filter((r) => r.status === 'pending')
      .sort(
        (a, b) =>
          new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      );
  }, [reservations]);

  const reservationByTableId = useMemo(() => {
    const map = new Map<string, Reservation>();
    pendingReservationsSorted.forEach((r) => {
      if (!map.has(r.tableId)) map.set(r.tableId, r);
    });
    return map;
  }, [pendingReservationsSorted]);

  const inUseCount = useMemo(
    () => tables.filter((t) => t.status === 'in_use').length,
    [tables]
  );

  const inStorePeopleCount = useMemo(() => {
    const base = inUseCount * 3;
    return base + Math.floor(inUseCount * 0.5);
  }, [inUseCount]);

  const pendingCount = pendingReservationsSorted.length;

  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const dateStr = format(clockNow, 'yyyy年MM月dd日') + ' ' + weekDays[clockNow.getDay()];
  const timeStr = format(clockNow, 'HH:mm:ss');

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 text-white overflow-hidden">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{
        backgroundImage: 'radial-gradient(circle at 2px 2px, #D4A84B 1px, transparent 0)',
        backgroundSize: '48px 48px',
      }} />

      <div className="relative p-6 lg:p-8 max-w-[1920px] mx-auto">
        <div className="flex flex-col gap-4 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-glow-gold">
                <Monitor className="w-7 h-7 text-primary-900" strokeWidth={2.5} />
              </div>
              <div>
                <h1 className="text-3xl lg:text-4xl font-black tracking-tight bg-gradient-to-r from-white via-gold-200 to-gold-400 bg-clip-text text-transparent">
                  大屏监控看板
                </h1>
                <p className="text-sm text-gray-400 mt-1">台位状态总览 · 实时计费监控 · 预约提醒</p>
              </div>
            </div>

            <div className="flex items-center gap-4 px-6 py-3 rounded-2xl bg-primary-900/80 border border-gold-400/20 backdrop-blur-sm">
              <div className="flex flex-col items-end">
                <span className="text-xs text-gray-400 tracking-wider">{dateStr}</span>
                <span className="text-3xl lg:text-4xl font-black font-mono tracking-widest text-gold-400 leading-none mt-0.5">
                  {timeStr}
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gold-400/10 flex items-center justify-center border border-gold-400/20">
                <Clock className="w-6 h-6 text-gold-400 animate-pulse" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Users} label="在店人数" value={inStorePeopleCount} accent="green" suffix="人" />
            <StatCard icon={Monitor} label="在用台数" value={`${inUseCount}/${tables.length}`} accent="blue" suffix="台" />
            <StatCard icon={CircleDollarSign} label="今日营收" value={formatCurrency(todayRevenue)} accent="gold" />
            <StatCard icon={CalendarClock} label="待核销预约" value={pendingCount} accent="red" suffix="单" />
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <span className="w-1 h-6 bg-gradient-to-b from-gold-400 to-transparent rounded-full" />
                台位状态
              </h2>
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-emerald-500/60 border border-emerald-400" />
                  <span className="text-gray-400">空闲 {tables.filter(t => t.status === 'idle').length}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-orange-500/60 border border-orange-400 animate-pulse" />
                  <span className="text-gray-400">使用中 {tables.filter(t => t.status === 'in_use').length}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-sky-500/60 border border-sky-400" />
                  <span className="text-gray-400">预约中 {tables.filter(t => t.status === 'reserved').length}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
              {tables.map((table) => {
                const session = sessionMap.get(table.id);
                const sessionInfo = session ? sessionFeeMap.get(session.id) : undefined;
                const reservation = reservationByTableId.get(table.id);
                return (
                  <TableCard
                    key={table.id}
                    table={table}
                    sessionInfo={sessionInfo}
                    reservation={reservation}
                  />
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl bg-primary-900/60 border border-white/10 backdrop-blur-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-gradient-to-r from-sky-500/10 to-transparent">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <CalendarClock className="w-5 h-5 text-sky-400" />
                  即将到来的预约
                </h2>
                <span className="text-xs px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 font-semibold">
                  {pendingCount} 单
                </span>
              </div>

              <div className="p-4 space-y-3 max-h-[calc(100vh-420px)] min-h-[500px] overflow-y-auto">
                {pendingReservationsSorted.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                    <CalendarClock className="w-16 h-16 opacity-30 mb-3" />
                    <p className="font-medium">暂无待核销预约</p>
                    <p className="text-xs mt-1 opacity-60">新的预约将显示在这里</p>
                  </div>
                ) : (
                  pendingReservationsSorted.map((r) => {
                    const table = tables.find((t) => t.id === r.tableId);
                    return (
                      <ReservationCard
                        key={r.id}
                        reservation={r}
                        table={table}
                        onCheckIn={checkInReservation}
                      />
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-2xl p-5 bg-gradient-to-br from-gold-500/10 to-primary-800/60 border border-gold-400/20 backdrop-blur-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gold-400/20 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-gold-400" />
                </div>
                <div>
                  <div className="font-bold text-lg">实时提示</div>
                  <div className="text-xs text-gray-400">运营小贴士</div>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                {inUseCount / tables.length >= 0.6 && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-orange-500/10 border border-orange-500/20">
                    <span className="text-orange-400 mt-0.5">●</span>
                    <span className="text-orange-200">
                      台位使用率达 <b>{Math.round((inUseCount / tables.length) * 100)}%</b>，建议关注人流高峰
                    </span>
                  </div>
                )}
                {pendingReservationsSorted.some((r) => {
                  const diff = (new Date(r.startTime).getTime() - Date.now()) / 60000;
                  return diff > 0 && diff <= 15;
                }) && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                    <span className="text-red-400 mt-0.5 animate-pulse">●</span>
                    <span className="text-red-200">
                      有预约将在 <b>15分钟内</b> 到达，请准备台位
                    </span>
                  </div>
                )}
                {pendingReservationsSorted.length >= 3 && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-sky-500/10 border border-sky-500/20">
                    <span className="text-sky-400 mt-0.5">●</span>
                    <span className="text-sky-200">
                      今日预约较多（<b>{pendingCount}单</b>），请合理安排台位
                    </span>
                  </div>
                )}
                {inUseCount / tables.length < 0.3 && pendingReservationsSorted.length < 2 && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-emerald-400 mt-0.5">●</span>
                    <span className="text-emerald-200">
                      当前台位充足，可灵活接待散客
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
