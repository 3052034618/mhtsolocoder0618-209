import { useState, useMemo, useEffect } from 'react';
import {
  CalendarPlus,
  CalendarClock,
  Phone,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronRight,
  Plus,
  Filter,
} from 'lucide-react';
import Modal from '@/components/Modal';
import { useStore } from '@/store';
import { formatDuration } from '@/utils/billing';
import { cn } from '@/lib/utils';
import type { Reservation, Table } from '@/types';
import {
  format,
  differenceInMinutes,
  isToday,
  isTomorrow,
  isWithinInterval,
  startOfWeek,
  endOfWeek,
  addDays,
  startOfDay,
  endOfDay,
  parse,
} from 'date-fns';

type StatusTab = 'all' | 'pending' | 'completed' | 'cancelled' | 'expired';
type DateFilter = 'today' | 'tomorrow' | 'week' | 'custom';
type TableFilter = 'all' | 'billiards' | 'boardgame';

const statusTabConfig: Record<StatusTab, { label: string }> = {
  all: { label: '全部' },
  pending: { label: '待核销' },
  completed: { label: '已完成' },
  cancelled: { label: '已取消' },
  expired: { label: '已过期' },
};

const statusBadgeConfig: Record<string, { label: string; className: string }> = {
  pending: {
    label: '待核销',
    className: 'bg-blue-100 text-blue-700 border border-blue-200',
  },
  checked_in: {
    label: '已完成',
    className: 'bg-green-100 text-green-700 border border-green-200',
  },
  completed: {
    label: '已完成',
    className: 'bg-green-100 text-green-700 border border-green-200',
  },
  cancelled: {
    label: '已取消',
    className: 'bg-gray-100 text-gray-600 border border-gray-200',
  },
  expired: {
    label: '已过期',
    className: 'bg-orange-100 text-orange-700 border border-orange-200',
  },
};

const typeLabelMap: Record<string, { label: string; className: string }> = {
  billiards: { label: '台球', className: 'bg-primary-100 text-primary-700' },
  boardgame: { label: '桌游', className: 'bg-purple-100 text-purple-700' },
};

function generateTimeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 9; h <= 23; h++) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    if (h !== 23) {
      slots.push(`${String(h).padStart(2, '0')}:30`);
    }
  }
  return slots;
}

const TIME_SLOTS = generateTimeSlots();

export default function Reservations() {
  const {
    reservations,
    tables,
    addReservation,
    checkInReservation,
    cancelReservation,
    expireReservation,
  } = useStore();

  const [activeTab, setActiveTab] = useState<StatusTab>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('today');
  const [tableFilter, setTableFilter] = useState<TableFilter>('all');
  const [customDateRange, setCustomDateRange] = useState<{ start: string; end: string }>({
    start: format(new Date(), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd'),
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const [formData, setFormData] = useState({
    customerName: '',
    phone: '',
    tableId: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    startTime: '',
    endTime: '',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const dateRange = useMemo(() => {
    const today = new Date();
    switch (dateFilter) {
      case 'today':
        return { start: startOfDay(today), end: endOfDay(today) };
      case 'tomorrow':
        return { start: startOfDay(addDays(today, 1)), end: endOfDay(addDays(today, 1)) };
      case 'week':
        return { start: startOfWeek(today), end: endOfWeek(today) };
      case 'custom':
        return {
          start: startOfDay(parse(customDateRange.start, 'yyyy-MM-dd', new Date())),
          end: endOfDay(parse(customDateRange.end, 'yyyy-MM-dd', new Date())),
        };
      default:
        return { start: startOfDay(today), end: endOfDay(today) };
    }
  }, [dateFilter, customDateRange]);

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      const startDate = new Date(r.startTime);
      if (!isWithinInterval(startDate, { start: dateRange.start, end: dateRange.end })) {
        return false;
      }

      if (activeTab !== 'all') {
        if (activeTab === 'completed') {
          if (r.status !== 'checked_in') return false;
        } else if (r.status !== activeTab) {
          return false;
        }
      }

      if (tableFilter !== 'all') {
        const table = tables.find((t) => t.id === r.tableId);
        if (!table || table.type !== tableFilter) return false;
      }

      return true;
    });
  }, [reservations, dateRange, activeTab, tableFilter, tables]);

  const sortedReservations = useMemo(() => {
    return [...filteredReservations].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
  }, [filteredReservations]);

  const tabCounts = useMemo(() => {
    const counts: Record<StatusTab, number> = {
      all: reservations.length,
      pending: 0,
      completed: 0,
      cancelled: 0,
      expired: 0,
    };
    reservations.forEach((r) => {
      if (r.status === 'pending') counts.pending++;
      else if (r.status === 'checked_in') counts.completed++;
      else if (r.status === 'cancelled') counts.cancelled++;
      else if (r.status === 'expired') counts.expired++;
    });
    return counts;
  }, [reservations]);

  const availableTables = useMemo(() => {
    if (!formData.date || !formData.startTime || !formData.endTime) return tables;

    const selStart = parse(
      `${formData.date} ${formData.startTime}`,
      'yyyy-MM-dd HH:mm',
      new Date()
    );
    const selEnd = parse(
      `${formData.date} ${formData.endTime}`,
      'yyyy-MM-dd HH:mm',
      new Date()
    );

    const occupiedTableIds = new Set<string>();
    reservations.forEach((r) => {
      if (r.status === 'pending' || r.status === 'checked_in') {
        const rStart = new Date(r.startTime);
        const rEnd = new Date(r.endTime);
        if (selStart < rEnd && selEnd > rStart) {
          occupiedTableIds.add(r.tableId);
        }
      }
    });

    return tables.filter((t) => !occupiedTableIds.has(t.id));
  }, [tables, reservations, formData.date, formData.startTime, formData.endTime]);

  const endTimeOptions = useMemo(() => {
    if (!formData.startTime) return [];
    const startIdx = TIME_SLOTS.indexOf(formData.startTime);
    if (startIdx === -1) return TIME_SLOTS.slice(2);
    const minEndIdx = startIdx + 2;
    return TIME_SLOTS.slice(minEndIdx);
  }, [formData.startTime]);

  const getReservationIdDisplay = (id: string) => {
    const parts = id.split('-');
    const suffix = parts[parts.length - 1].slice(0, 6).toUpperCase();
    return `#RESV-${suffix}`;
  };

  const getMinutesUntilStart = (r: Reservation) => {
    return differenceInMinutes(new Date(r.startTime), now);
  };

  const isUrgent = (r: Reservation) => {
    if (r.status !== 'pending') return false;
    const mins = getMinutesUntilStart(r);
    return mins > 0 && mins <= 15;
  };

  const isNearStart = (r: Reservation) => {
    if (r.status !== 'pending') return false;
    const mins = getMinutesUntilStart(r);
    return mins > 15 && mins <= 30;
  };

  const isOverdue = (r: Reservation) => {
    if (r.status !== 'pending') return false;
    return getMinutesUntilStart(r) < -15;
  };

  const getStatusBadge = (r: Reservation) => {
    const config = statusBadgeConfig[r.status];
    const mins = getMinutesUntilStart(r);
    let pulseClass = '';
    let extraClass = '';

    if (r.status === 'pending') {
      if (mins <= 30 && mins > 0) {
        extraClass = '!bg-red-100 !text-red-700 !border-red-200';
        pulseClass = mins <= 15 ? 'animate-pulse-slow' : '';
      }
    }

    return (
      <span className={cn('badge border', config.className, extraClass, pulseClass)}>
        {config.label}
      </span>
    );
  };

  const getTimeInfo = (r: Reservation) => {
    const mins = getMinutesUntilStart(r);
    if (r.status !== 'pending') {
      if (r.status === 'checked_in') return { text: '已入场', color: 'text-green-600' };
      if (r.status === 'cancelled') return { text: '已取消', color: 'text-gray-500' };
      if (r.status === 'expired') return { text: '已过期', color: 'text-orange-600' };
    }
    if (mins < -15) {
      return { text: `超时 ${formatDuration(Math.abs(mins))}`, color: 'text-red-600 font-semibold' };
    }
    if (mins < 0) {
      return { text: `已迟到 ${formatDuration(Math.abs(mins))}`, color: 'text-red-500' };
    }
    if (mins === 0) {
      return { text: '即将开始', color: 'text-blue-600 font-semibold' };
    }
    if (mins <= 15) {
      return { text: `${formatDuration(mins)}后开始`, color: 'text-red-600 font-semibold animate-pulse-slow' };
    }
    if (mins < 60) {
      return { text: `${formatDuration(mins)}后开始`, color: 'text-blue-600' };
    }
    const hours = Math.floor(mins / 60);
    return {
      text: `${hours}小时${mins % 60 > 0 ? ` ${mins % 60}分` : ''}后开始`,
      color: 'text-gray-600',
    };
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.customerName.trim()) {
      errors.customerName = '请输入客户姓名';
    }
    if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      errors.phone = '请输入有效的手机号';
    }
    if (!formData.tableId) {
      errors.tableId = '请选择台位';
    }
    if (!formData.date) {
      errors.date = '请选择预约日期';
    }
    if (!formData.startTime) {
      errors.startTime = '请选择开始时间';
    }
    if (!formData.endTime) {
      errors.endTime = '请选择结束时间';
    } else if (formData.startTime && formData.endTime) {
      const startIdx = TIME_SLOTS.indexOf(formData.startTime);
      const endIdx = TIME_SLOTS.indexOf(formData.endTime);
      if (endIdx - startIdx < 2) {
        errors.endTime = '结束时间必须至少比开始时间晚1小时';
      }
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    const startTime = parse(
      `${formData.date} ${formData.startTime}`,
      'yyyy-MM-dd HH:mm',
      new Date()
    );
    const endTime = parse(
      `${formData.date} ${formData.endTime}`,
      'yyyy-MM-dd HH:mm',
      new Date()
    );

    addReservation({
      customerName: formData.customerName.trim(),
      phone: formData.phone.trim(),
      tableId: formData.tableId,
      startTime,
      endTime,
    });

    setIsModalOpen(false);
    setFormData({
      customerName: '',
      phone: '',
      tableId: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      startTime: '',
      endTime: '',
    });
    setFormErrors({});
  };

  const resetModalForm = () => {
    setFormData({
      customerName: '',
      phone: '',
      tableId: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      startTime: '',
      endTime: '',
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const openDetail = (r: Reservation) => {
    setSelectedReservation(r);
    setDetailModalOpen(true);
  };

  const getTableById = (tableId: string): Table | undefined => {
    return tables.find((t) => t.id === tableId);
  };

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gold-400 to-gold-500 flex items-center justify-center shadow-md">
              <CalendarClock className="w-6 h-6 text-primary-900" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">预约管理</h2>
              <p className="text-sm text-gray-500 mt-0.5">
                共 <span className="font-semibold text-primary-700">{sortedReservations.length}</span> 条预约记录
              </p>
            </div>
          </div>
          <button
            onClick={resetModalForm}
            className="btn-gold self-start lg:self-auto shadow-lg hover:shadow-glow-gold transition-shadow"
          >
            <Plus className="w-4 h-4" />
            新增预约
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-5 border-b border-gray-100 pb-4">
          {(Object.keys(statusTabConfig) as StatusTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                activeTab === tab
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              {statusTabConfig[tab].label}
              <span
                className={cn(
                  'ml-1.5 px-1.5 py-0.5 rounded-full text-xs font-semibold',
                  activeTab === tab
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-200 text-gray-600'
                )}
              >
                {tabCounts[tab]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6 p-4 bg-gray-50/80 rounded-xl border border-gray-100">
          <div className="flex items-start gap-3 flex-1">
            <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Filter className="w-4 h-4 text-primary-600" />
            </div>
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-gray-700">日期:</span>
                {(['today', 'tomorrow', 'week'] as DateFilter[]).map((df) => (
                  <button
                    key={df}
                    onClick={() => setDateFilter(df)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                      dateFilter === df
                        ? 'bg-primary-500 text-white'
                        : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300 hover:text-primary-600'
                    )}
                  >
                    {df === 'today' ? '今日' : df === 'tomorrow' ? '明日' : '本周'}
                  </button>
                ))}
                <button
                  onClick={() => setDateFilter('custom')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                    dateFilter === 'custom'
                      ? 'bg-primary-500 text-white'
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300 hover:text-primary-600'
                  )}
                >
                  自定义
                </button>
              </div>
              {dateFilter === 'custom' && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="date"
                    value={customDateRange.start}
                    onChange={(e) =>
                      setCustomDateRange((p) => ({ ...p, start: e.target.value }))
                    }
                    className="input-base w-auto text-sm py-1.5"
                  />
                  <span className="text-gray-400">至</span>
                  <input
                    type="date"
                    value={customDateRange.end}
                    onChange={(e) =>
                      setCustomDateRange((p) => ({ ...p, end: e.target.value }))
                    }
                    className="input-base w-auto text-sm py-1.5"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="w-full sm:w-56">
            <label className="label-base text-xs text-gray-500 mb-1">台位筛选</label>
            <select
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value as TableFilter)}
              className="input-base text-sm"
            >
              <option value="all">全部台位</option>
              <option value="billiards">A1-A8 台球</option>
              <option value="boardgame">B1-B4 桌游</option>
            </select>
          </div>
        </div>

        {sortedReservations.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
              <CalendarPlus className="w-12 h-12 text-gray-300" />
            </div>
            <p className="text-lg font-medium text-gray-600 mb-2">暂无预约记录</p>
            <p className="text-sm text-gray-400 mb-6">
              {dateFilter === 'today'
                ? '今日还没有预约，试试新增一个吧'
                : '该时间段内没有预约记录'}
            </p>
            <button onClick={resetModalForm} className="btn-gold">
              <Plus className="w-4 h-4" />
              新增预约
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-100">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100/70">
                  <th className="table-header pl-6">预约编号</th>
                  <th className="table-header">客户信息</th>
                  <th className="table-header">台位</th>
                  <th className="table-header">预约时间段</th>
                  <th className="table-header">状态</th>
                  <th className="table-header">时间进度</th>
                  <th className="table-header pr-6 text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {sortedReservations.map((r, idx) => {
                  const table = getTableById(r.tableId);
                  const timeInfo = getTimeInfo(r);
                  const urgent = isUrgent(r);
                  const near = isNearStart(r);
                  const overdue = isOverdue(r);

                  return (
                    <tr
                      key={r.id}
                      className={cn(
                        'border-t border-gray-50 transition-all duration-200 group',
                        idx % 2 === 1 ? 'bg-gray-50/40' : 'bg-white',
                        'hover:bg-primary-50/40 hover:shadow-sm',
                        urgent &&
                          '!bg-red-50/60 border-l-4 border-l-red-500 animate-pulse-slow',
                        near && !urgent && 'border-l-4 border-l-orange-400'
                      )}
                    >
                      <td className="table-cell pl-6">
                        <span className="font-mono text-sm font-semibold text-primary-700 bg-primary-50 px-2 py-1 rounded-md">
                          {getReservationIdDisplay(r.id)}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="space-y-1">
                          <div className="font-medium text-gray-900">
                            {r.customerName}
                          </div>
                          <div className="flex items-center gap-1.5 text-sm text-gray-500">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            {r.phone.replace(/(\d{3})(\d{4})(\d{4})/, '$1****$3')}
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        {table ? (
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-100 to-primary-200/60 flex items-center justify-center">
                              <MapPin className="w-4 h-4 text-primary-600" />
                            </div>
                            <div>
                              <div className="font-semibold text-gray-800">
                                {table.number}号
                              </div>
                              <span
                                className={cn(
                                  'badge text-[10px] mt-0.5',
                                  typeLabelMap[table.type].className
                                )}
                              >
                                {typeLabelMap[table.type].label}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-sm text-gray-700">
                            <Clock className="w-3.5 h-3.5 text-gray-400" />
                            <span className="font-medium">
                              {format(new Date(r.startTime), 'HH:mm')}
                              <span className="mx-1 text-gray-400">-</span>
                              {format(new Date(r.endTime), 'HH:mm')}
                            </span>
                          </div>
                          <div className="text-xs text-gray-400 flex items-center gap-1">
                            <CalendarClock className="w-3 h-3" />
                            {isToday(new Date(r.startTime))
                              ? '今天'
                              : isTomorrow(new Date(r.startTime))
                                ? '明天'
                                : format(new Date(r.startTime), 'MM月dd日')}
                            <span className="mx-1">·</span>
                            {formatDuration(
                              differenceInMinutes(
                                new Date(r.endTime),
                                new Date(r.startTime)
                              )
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">{getStatusBadge(r)}</td>
                      <td className="table-cell">
                        <div className={cn('text-sm', timeInfo.color)}>
                          {timeInfo.text}
                        </div>
                      </td>
                      <td className="table-cell pr-6 text-right">
                        {r.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-2">
                            {overdue && (
                              <button
                                onClick={() => expireReservation(r.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-orange-100 text-orange-700 hover:bg-orange-200 transition-colors border border-orange-200"
                              >
                                <AlertTriangle className="w-3 h-3" />
                                标记过期
                              </button>
                            )}
                            <button
                              onClick={() => checkInReservation(r.id)}
                              className="btn-primary !px-3 !py-1.5 text-sm"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              核销入场
                            </button>
                            <button
                              onClick={() => cancelReservation(r.id)}
                              className="btn-danger !px-2.5 !py-1.5 text-xs"
                            >
                              <XCircle className="w-3 h-3" />
                              取消
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => openDetail(r)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-primary-600 bg-primary-50 hover:bg-primary-100 transition-colors"
                          >
                            查看详情
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="新增预约"
        size="lg"
        footer={
          <>
            <button
              onClick={() => setIsModalOpen(false)}
              className="btn-secondary"
            >
              取消
            </button>
            <button onClick={handleSubmit} className="btn-gold">
              <CalendarPlus className="w-4 h-4" />
              确认预约
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-base">
                客户姓名 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="请输入客户姓名"
                value={formData.customerName}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, customerName: e.target.value }))
                }
                className={cn(
                  'input-base',
                  formErrors.customerName && '!border-red-400 !focus:ring-red-300'
                )}
              />
              {formErrors.customerName && (
                <p className="text-xs text-red-500 mt-1">{formErrors.customerName}</p>
              )}
            </div>
            <div>
              <label className="label-base">
                联系电话 <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                placeholder="请输入手机号"
                maxLength={11}
                value={formData.phone}
                onChange={(e) =>
                  setFormData((p) => ({
                    ...p,
                    phone: e.target.value.replace(/\D/g, ''),
                  }))
                }
                className={cn(
                  'input-base',
                  formErrors.phone && '!border-red-400 !focus:ring-red-300'
                )}
              />
              {formErrors.phone && (
                <p className="text-xs text-red-500 mt-1">{formErrors.phone}</p>
              )}
            </div>
          </div>

          <div>
            <label className="label-base">
              台位选择 <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.tableId}
              onChange={(e) => setFormData((p) => ({ ...p, tableId: e.target.value }))}
              className={cn(
                'input-base',
                formErrors.tableId && '!border-red-400 !focus:ring-red-300'
              )}
            >
              <option value="">请选择台位</option>
              {availableTables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.number}号 · {typeLabelMap[t.type].label} · ¥{t.hourlyRate}/小时
                </option>
              ))}
              {availableTables.length === 0 && (
                <option disabled>
                  所选时间段暂无空闲台位，请调整时间
                </option>
              )}
            </select>
            {formErrors.tableId && (
              <p className="text-xs text-red-500 mt-1">{formErrors.tableId}</p>
            )}
          </div>

          <div>
            <label className="label-base">
              预约日期 <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData.date}
              min={format(new Date(), 'yyyy-MM-dd')}
              onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
              className={cn(
                'input-base',
                formErrors.date && '!border-red-400 !focus:ring-red-300'
              )}
            />
            {formErrors.date && (
              <p className="text-xs text-red-500 mt-1">{formErrors.date}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-base">
                开始时间 <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.startTime}
                onChange={(e) =>
                  setFormData((p) => ({
                    ...p,
                    startTime: e.target.value,
                    endTime: '',
                  }))
                }
                className={cn(
                  'input-base',
                  formErrors.startTime && '!border-red-400 !focus:ring-red-300'
                )}
              >
                <option value="">请选择开始时间</option>
                {TIME_SLOTS.slice(0, -2).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {formErrors.startTime && (
                <p className="text-xs text-red-500 mt-1">{formErrors.startTime}</p>
              )}
            </div>
            <div>
              <label className="label-base">
                结束时间 <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.endTime}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, endTime: e.target.value }))
                }
                disabled={!formData.startTime}
                className={cn(
                  'input-base',
                  formErrors.endTime && '!border-red-400 !focus:ring-red-300',
                  !formData.startTime && 'opacity-50 cursor-not-allowed'
                )}
              >
                <option value="">
                  {formData.startTime ? '请选择结束时间' : '先选开始时间'}
                </option>
                {endTimeOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {formErrors.endTime && (
                <p className="text-xs text-red-500 mt-1">{formErrors.endTime}</p>
              )}
            </div>
          </div>

          {formData.startTime && formData.endTime && (
            <div className="p-4 bg-gradient-to-r from-gold-50 to-gold-100/50 rounded-xl border border-gold-200/60">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">预约时长</span>
                <span className="font-semibold text-primary-800">
                  {formatDuration(
                    differenceInMinutes(
                      parse(
                        `${formData.date} ${formData.endTime}`,
                        'yyyy-MM-dd HH:mm',
                        new Date()
                      ),
                      parse(
                        `${formData.date} ${formData.startTime}`,
                        'yyyy-MM-dd HH:mm',
                        new Date()
                      )
                    )
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedReservation(null);
        }}
        title="预约详情"
        size="md"
        footer={
          <button
            onClick={() => {
              setDetailModalOpen(false);
              setSelectedReservation(null);
            }}
            className="btn-secondary"
          >
            关闭
          </button>
        }
      >
        {selectedReservation && (
          <div className="space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <div className="text-xs text-gray-400 mb-1">预约编号</div>
                <div className="font-mono text-lg font-bold text-primary-700">
                  {getReservationIdDisplay(selectedReservation.id)}
                </div>
              </div>
              {getStatusBadge(selectedReservation)}
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <UsersIcon className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-gray-400 mb-0.5">客户信息</div>
                  <div className="font-medium text-gray-900">
                    {selectedReservation.customerName}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-0.5">
                    <Phone className="w-3 h-3 text-gray-400" />
                    {selectedReservation.phone}
                  </div>
                </div>
              </div>

              {(() => {
                const table = getTableById(selectedReservation.tableId);
                if (!table) return null;
                return (
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs text-gray-400 mb-0.5">预约台位</div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900">
                          {table.number}号
                        </span>
                        <span
                          className={cn(
                            'badge text-[10px]',
                            typeLabelMap[table.type].className
                          )}
                        >
                          {typeLabelMap[table.type].label}
                        </span>
                      </div>
                      <div className="text-sm text-gray-500 mt-0.5">
                        {table.name} · ¥{table.hourlyRate}/小时
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-gold-100 flex items-center justify-center flex-shrink-0">
                  <CalendarClock className="w-4 h-4 text-gold-600" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-gray-400 mb-0.5">预约时间</div>
                  <div className="font-medium text-gray-900">
                    {format(new Date(selectedReservation.startTime), 'yyyy年MM月dd日')}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-gray-600 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                    {format(new Date(selectedReservation.startTime), 'HH:mm')}
                    <span className="text-gray-400">—</span>
                    {format(new Date(selectedReservation.endTime), 'HH:mm')}
                    <span className="mx-1 text-gray-300">·</span>
                    <span className="text-primary-700 font-medium">
                      {formatDuration(
                        differenceInMinutes(
                          new Date(selectedReservation.endTime),
                          new Date(selectedReservation.startTime)
                        )
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                  <Plus className="w-4 h-4 text-purple-600" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-gray-400 mb-0.5">创建时间</div>
                  <div className="font-medium text-gray-700">
                    {format(
                      new Date(selectedReservation.createdAt),
                      'yyyy-MM-dd HH:mm'
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function UsersIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
