import { useState, useEffect, useMemo } from 'react';
import {
  Circle,
  Grid3X3,
  Package,
  Clock,
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  CheckCircle,
  CircleDollarSign,
  CreditCard,
  AlertCircle,
} from 'lucide-react';
import { useStore } from '@/store';
import {
  calculateRentalFee,
  calculateDurationMinutes,
  formatDuration,
  formatCurrency,
} from '@/utils/billing';
import Modal from '@/components/Modal';
import AmountDisplay from '@/components/AmountDisplay';
import type {
  RentalItem,
  RentalCatalogItem,
  RentalItemCategory,
  Session,
} from '@/types';

type RentalTab = 'all' | RentalItemCategory;
type CatalogTab = 'all' | RentalItemCategory;

const CueIcon = Circle;

function getCategoryIcon(category: RentalItemCategory) {
  switch (category) {
    case 'cue':
      return CueIcon;
    case 'board':
      return Grid3X3;
    case 'accessory':
      return Package;
  }
}

function getCategoryLabel(category: RentalItemCategory): string {
  switch (category) {
    case 'cue':
      return '球杆';
    case 'board':
      return '棋盘';
    case 'accessory':
      return '配件';
  }
}

function getCategoryBadgeClass(category: RentalItemCategory): string {
  switch (category) {
    case 'cue':
      return 'bg-blue-100 text-blue-700';
    case 'board':
      return 'bg-green-100 text-green-700';
    case 'accessory':
      return 'bg-gray-100 text-gray-700';
  }
}

function getRentalCategory(rental: RentalItem, catalog: RentalCatalogItem[]): RentalItemCategory {
  const item = catalog.find((c) => c.id === rental.itemId);
  return item?.category ?? 'accessory';
}

function findSessionForRental(
  rentalId: string,
  sessions: Session[]
): Session | undefined {
  return sessions.find((s) => s.rentals.some((r) => r.rentalId === rentalId));
}

function formatDateTime(date: Date): string {
  const d = new Date(date);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getMonth() + 1}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  iconBg: string;
  iconColor: string;
}

function StatCard({
  icon: Icon,
  label,
  value,
  iconBg,
  iconColor,
}: StatCardProps) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}
      >
        <Icon className={`w-6 h-6 ${iconColor}`} />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-900 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

interface TabBarProps {
  tabs: { key: string; label: string }[];
  active: string;
  onChange: (key: string) => void;
}

function TabBar({ tabs, active, onChange }: TabBarProps) {
  return (
    <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
            active === tab.key
              ? 'bg-white text-primary-700 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export default function Rentals() {
  const {
    rentalItems,
    rentalCatalog,
    sessions,
    tables,
    user,
    rentItem,
    returnItem,
    todayRevenue,
  } = useStore();

  const [rentalTab, setRentalTab] = useState<RentalTab>('all');
  const [catalogTab, setCatalogTab] = useState<CatalogTab>('all');
  const [, setTick] = useState(0);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [selectedRental, setSelectedRental] = useState<RentalItem | null>(null);
  const [sessionSelections, setSessionSelections] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const rentedItems = useMemo(
    () => rentalItems.filter((r) => r.status === 'rented'),
    [rentalItems]
  );

  const filteredRentals = useMemo(() => {
    if (rentalTab === 'all') return rentedItems;
    return rentedItems.filter((r) => getRentalCategory(r, rentalCatalog) === rentalTab);
  }, [rentedItems, rentalTab, rentalCatalog]);

  const filteredCatalog = useMemo(() => {
    if (catalogTab === 'all') return rentalCatalog;
    return rentalCatalog.filter((c) => c.category === catalogTab);
  }, [rentalCatalog, catalogTab]);

  const activeSessions = useMemo(
    () => sessions.filter((s) => s.status === 'active'),
    [sessions]
  );

  const stats = useMemo(() => {
    const inRentCount = rentedItems.length;
    const availableCount = rentalCatalog.reduce((sum, c) => sum + c.available, 0);
    const totalDeposit = rentedItems.reduce((sum, r) => sum + r.deposit, 0);
    const rentalRevenueToday = rentedItems.reduce((sum, r) => {
      const { fee } = calculateRentalFee(new Date(r.startTime), r.hourlyFee);
      return sum + fee;
    }, 0);
    return {
      inRentCount,
      availableCount,
      totalDeposit,
      rentalRevenueToday,
    };
  }, [rentedItems, rentalCatalog, todayRevenue]);

  const handleReturnClick = (rental: RentalItem) => {
    setSelectedRental(rental);
    setReturnModalOpen(true);
  };

  const handleConfirmReturn = () => {
    if (!selectedRental) return;
    returnItem(selectedRental.rentalId);
    setReturnModalOpen(false);
    setSelectedRental(null);
    setToast({ type: 'success', message: '物品已归还' });
  };

  const handleRentClick = (itemId: string) => {
    const sessionId = sessionSelections[itemId];
    if (!sessionId) {
      setToast({ type: 'error', message: '请先选择台号' });
      return;
    }
    const catalogItem = rentalCatalog.find((c) => c.id === itemId);
    if (!catalogItem) return;
    rentItem(itemId, sessionId);
    setToast({ type: 'success', message: `借出成功！押金 ${formatCurrency(catalogItem.deposit)} 请收取` });
  };

  const rentalTabList = [
    { key: 'all', label: '全部在租' },
    { key: 'cue', label: '台球杆' },
    { key: 'board', label: '棋盘' },
    { key: 'accessory', label: '配件' },
  ];

  const catalogTabList = [
    { key: 'all', label: '全部' },
    { key: 'cue', label: '球杆' },
    { key: 'board', label: '棋盘' },
    { key: 'accessory', label: '配件' },
  ];

  const returnRentalInfo = (() => {
    if (!selectedRental) return null;
    const minutes = calculateDurationMinutes(new Date(selectedRental.startTime));
    const { fee } = calculateRentalFee(new Date(selectedRental.startTime), selectedRental.hourlyFee);
    const refund = selectedRental.deposit - fee;
    const needSupplement = refund < 0 ? Math.abs(refund) : 0;
    const catalogItem = rentalCatalog.find((c) => c.id === selectedRental.itemId);
    const category = catalogItem?.category ?? 'accessory';
    return {
      minutes,
      fee,
      refund,
      needSupplement,
      category,
    };
  })();

  const sessionOptions = activeSessions.map((s) => {
    const table = tables.find((t) => t.id === s.tableId);
    return {
      id: s.id,
      label: table ? `${table.number}号台` : s.id,
      status: table?.status ?? 'idle',
    };
  });

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed top-4 right-6 z-[60] px-5 py-3 rounded-xl shadow-card animate-slide-down flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <span className="font-medium">{toast.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Package}
          label="在租物品"
          value={`${stats.inRentCount}件`}
          iconBg="bg-orange-100"
          iconColor="text-orange-600"
        />
        <StatCard
          icon={CheckCircle}
          label="可用物品"
          value={`${stats.availableCount}件`}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-600"
        />
        <StatCard
          icon={CircleDollarSign}
          label="今日借出费用"
          value={formatCurrency(stats.rentalRevenueToday)}
          iconBg="bg-gold-100"
          iconColor="text-gold-600"
        />
        <StatCard
          icon={CreditCard}
          label="押金合计"
          value={formatCurrency(stats.totalDeposit)}
          iconBg="bg-primary-100"
          iconColor="text-primary-600"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-3 space-y-4">
          <div className="card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
                  <ArrowUpFromLine className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    在用租借
                    <span className="ml-2 text-sm font-normal text-gray-500">
                      ({filteredRentals.length}件在租)
                    </span>
                  </h2>
                  <p className="text-sm text-gray-500">查看和管理当前借出的物品</p>
                </div>
              </div>
              <TabBar tabs={rentalTabList} active={rentalTab} onChange={(k) => setRentalTab(k as RentalTab)} />
            </div>

            {filteredRentals.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <Package className="w-16 h-16 mx-auto mb-4 opacity-40" />
                <p className="text-lg">暂无在租物品</p>
                <p className="text-sm mt-2">从右侧物品目录选择物品借出</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="table-header">物品名称</th>
                      <th className="table-header">租借单号</th>
                      <th className="table-header">关联台号</th>
                      <th className="table-header">开始时间</th>
                      <th className="table-header">已租时长</th>
                      <th className="table-header">押金</th>
                      <th className="table-header">累计费用</th>
                      <th className="table-header text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRentals.map((rental, idx) => {
                      const category = getRentalCategory(rental, rentalCatalog);
                      const Icon = getCategoryIcon(category);
                      const session = findSessionForRental(rental.rentalId, sessions);
                      const table = session ? tables.find((t) => t.id === session.tableId) : undefined;
                      const minutes = calculateDurationMinutes(new Date(rental.startTime));
                      const { fee } = calculateRentalFee(new Date(rental.startTime), rental.hourlyFee);

                      return (
                        <tr
                          key={rental.rentalId}
                          className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'}
                        >
                          <td className="table-cell">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                  category === 'cue'
                                    ? 'bg-blue-50 text-blue-600'
                                    : category === 'board'
                                    ? 'bg-green-50 text-green-600'
                                    : 'bg-gray-50 text-gray-600'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <span className="font-medium text-gray-900">{rental.itemName}</span>
                            </div>
                          </td>
                          <td className="table-cell">
                            <span className="font-mono text-xs text-primary-600 bg-primary-50 px-2 py-1 rounded-md">
                              R-{rental.rentalId.slice(-5).toUpperCase()}
                            </span>
                          </td>
                          <td className="table-cell">
                            {table ? (
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-800">{table.number}号</span>
                                <span
                                  className={`badge ${
                                    table.status === 'in_use'
                                      ? 'status-inuse'
                                      : table.status === 'reserved'
                                      ? 'status-reserved'
                                      : 'status-idle'
                                  }`}
                                >
                                  {table.status === 'in_use'
                                    ? '使用中'
                                    : table.status === 'reserved'
                                    ? '已预订'
                                    : '空闲'}
                                </span>
                              </div>
                            ) : (
                              <span className="text-gray-400 text-sm">未关联</span>
                            )}
                          </td>
                          <td className="table-cell text-sm text-gray-600">
                            {formatDateTime(new Date(rental.startTime))}
                          </td>
                          <td className="table-cell">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-4 h-4 text-gold-500" />
                              <span className="text-base font-bold text-gray-900">
                                {formatDuration(minutes)}
                              </span>
                            </div>
                          </td>
                          <td className="table-cell">
                            <span className="font-medium text-gray-700">
                              {formatCurrency(rental.deposit)}
                            </span>
                          </td>
                          <td className="table-cell">
                            <AmountDisplay amount={fee} className="!text-base" />
                          </td>
                          <td className="table-cell text-right">
                            <button
                              onClick={() => handleReturnClick(rental)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-medium text-white
                                         bg-gradient-to-r from-orange-500 to-red-500
                                         hover:from-orange-600 hover:to-red-600
                                         transition-all duration-200 shadow-md hover:shadow-lg
                                         focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2"
                            >
                              <ArrowDownToLine className="w-4 h-4" />
                              归还
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-2 space-y-4">
          <div className="card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                  <Package className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">物品目录</h2>
                  <p className="text-sm text-gray-500">选择物品借出给客户</p>
                </div>
              </div>
              {user?.role === 'admin' && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="btn-primary !px-4 !py-2 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  新增物品
                </button>
              )}
            </div>

            <div className="mb-5">
              <TabBar tabs={catalogTabList} active={catalogTab} onChange={(k) => setCatalogTab(k as CatalogTab)} />
            </div>

            <div className="space-y-3 max-h-[calc(100vh-400px)] overflow-y-auto pr-1">
              {filteredCatalog.map((item) => {
                const Icon = getCategoryIcon(item.category);
                const selectedSessionId = sessionSelections[item.id] ?? '';
                const isDisabled = item.available <= 0;

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-xl border transition-all duration-200 ${
                      isDisabled
                        ? 'bg-gray-50 border-gray-100 opacity-70'
                        : 'bg-white border-gray-100 hover:border-gold-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                            item.category === 'cue'
                              ? 'bg-blue-50 text-blue-600'
                              : item.category === 'board'
                              ? 'bg-green-50 text-green-600'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">{item.name}</h3>
                          <span
                            className={`inline-block mt-0.5 text-xs px-2 py-0.5 rounded-full font-medium ${getCategoryBadgeClass(
                              item.category
                            )}`}
                          >
                            {getCategoryLabel(item.category)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={`text-sm font-bold ${
                            item.available > 0 ? 'text-emerald-600' : 'text-red-500'
                          }`}
                        >
                          可用{item.available}
                        </span>
                        <span className="text-sm text-gray-400">/{item.stock}</span>
                      </div>
                    </div>

                    <div className="text-xs text-gray-500 mb-4 flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        时租 {formatCurrency(item.hourlyFee)}/h
                      </span>
                      <span className="flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5" />
                        押金 {formatCurrency(item.deposit)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={selectedSessionId}
                        onChange={(e) =>
                          setSessionSelections((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        disabled={isDisabled}
                        className="flex-1 input-base !py-2 !text-sm disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                      >
                        <option value="">选择使用中台号</option>
                        {sessionOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                        {sessionOptions.length === 0 && (
                          <option value="" disabled>
                            暂无使用中的台号
                          </option>
                        )}
                      </select>
                      <button
                        onClick={() => handleRentClick(item.id)}
                        disabled={isDisabled || !selectedSessionId}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-medium text-white
                                   bg-gradient-to-r from-emerald-600 to-teal-700
                                   hover:from-emerald-700 hover:to-teal-800
                                   transition-all duration-200 shadow-md hover:shadow-lg
                                   focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2
                                   disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed disabled:shadow-none"
                      >
                        <ArrowUpFromLine className="w-4 h-4" />
                        借出
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={returnModalOpen && selectedRental !== null}
        onClose={() => {
          setReturnModalOpen(false);
          setSelectedRental(null);
        }}
        title={`归还确认 - ${selectedRental?.itemName ?? ''}`}
        size="md"
        footer={
          <>
            <button
              onClick={() => {
                setReturnModalOpen(false);
                setSelectedRental(null);
              }}
              className="btn-secondary"
            >
              取消
            </button>
            <button
              onClick={handleConfirmReturn}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-white
                         bg-gradient-to-r from-orange-500 to-red-500
                         hover:from-orange-600 hover:to-red-600
                         transition-all duration-200 shadow-md hover:shadow-lg"
            >
              <ArrowDownToLine className="w-4 h-4" />
              确认归还
            </button>
          </>
        }
      >
        {selectedRental && returnRentalInfo && (
          <div className="space-y-4">
            {returnRentalInfo.category && (
              <div className="flex items-center gap-2 mb-2">
                {(() => {
                  const CatIcon = getCategoryIcon(returnRentalInfo.category);
                  return (
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        returnRentalInfo.category === 'cue'
                          ? 'bg-blue-50 text-blue-600'
                          : returnRentalInfo.category === 'board'
                          ? 'bg-green-50 text-green-600'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      <CatIcon className="w-4 h-4" />
                    </div>
                  );
                })()}
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${getCategoryBadgeClass(
                    returnRentalInfo.category
                  )}`}
                >
                  {getCategoryLabel(returnRentalInfo.category)}
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 p-4 bg-gray-50 rounded-xl">
              <div className="text-center">
                <p className="text-xs text-gray-500 mb-1">租借时长</p>
                <div className="flex items-center justify-center gap-1">
                  <Clock className="w-4 h-4 text-primary-500" />
                  <span className="text-lg font-bold text-gray-900">
                    {formatDuration(returnRentalInfo.minutes)}
                  </span>
                </div>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 mb-1">押金金额</p>
                <AmountDisplay amount={selectedRental.deposit} className="!text-base" />
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 mb-1">租借费用</p>
                <AmountDisplay amount={returnRentalInfo.fee} className="!text-base" />
              </div>
            </div>

            <div className="pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">实际应退押金</span>
                <AmountDisplay
                  amount={Math.max(0, returnRentalInfo.refund)}
                  className={returnRentalInfo.refund < 0 ? '!text-red-500' : '!text-emerald-600'}
                />
              </div>
              {returnRentalInfo.needSupplement > 0 && (
                <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-700">需补交费用</p>
                    <p className="text-base font-bold text-red-600 mt-0.5">
                      {formatCurrency(returnRentalInfo.needSupplement)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="新增物品"
        size="md"
        footer={
          <>
            <button onClick={() => setShowAddModal(false)} className="btn-secondary">
              取消
            </button>
            <button
              onClick={() => {
                setShowAddModal(false);
                setToast({ type: 'success', message: '物品创建功能开发中' });
              }}
              className="btn-primary"
            >
              确认创建
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label-base">物品名称</label>
            <input type="text" className="input-base" placeholder="请输入物品名称" disabled />
          </div>
          <div>
            <label className="label-base">物品类别</label>
            <select className="input-base" disabled>
              <option>球杆</option>
              <option>棋盘</option>
              <option>配件</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-base">时租费用（元/h）</label>
              <input type="number" className="input-base" placeholder="10" disabled />
            </div>
            <div>
              <label className="label-base">押金金额（元）</label>
              <input type="number" className="input-base" placeholder="200" disabled />
            </div>
          </div>
          <div>
            <label className="label-base">库存数量</label>
            <input type="number" className="input-base" placeholder="10" disabled />
          </div>
          <p className="text-xs text-gray-400 flex items-center gap-1.5 pt-1">
            <AlertCircle className="w-3.5 h-3.5" />
            新增物品功能开发中，以上字段暂不可编辑
          </p>
        </div>
      </Modal>
    </div>
  );
}
