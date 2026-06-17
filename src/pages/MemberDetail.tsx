import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Wallet,
  Gift,
  History,
  ShoppingBag,
  Coins,
  CreditCard,
  Check,
  ChevronRight,
} from 'lucide-react';
import { useStore } from '@/store';
import { MemberLevel } from '@/types';
import { formatCurrency, getRechargeBonus } from '@/utils/billing';
import { cn } from '@/lib/utils';
import Modal from '@/components/Modal';

const levelBadgeConfig: Record<MemberLevel, { label: string; class: string }> = {
  normal: { label: '普通', class: 'bg-gray-100 text-gray-600 border-gray-200' },
  silver: { label: '银卡', class: 'bg-slate-100 text-slate-600 border-slate-300' },
  gold: { label: '金卡', class: 'bg-amber-50 text-amber-700 border-amber-300' },
  diamond: { label: '钻石', class: 'bg-blue-50 text-blue-700 border-blue-300' },
};

const levelUpgradeThresholds: Record<MemberLevel, { next: MemberLevel | null; required: number }> = {
  normal: { next: 'silver', required: 3000 },
  silver: { next: 'gold', required: 10000 },
  gold: { next: 'diamond', required: 30000 },
  diamond: { next: null, required: 0 },
};

const rechargeQuickAmounts = [500, 1000, 2000, 5000];

const exchangeOptions = [
  { points: 1000, name: '免费1小时台球', value: 58 },
  { points: 3000, name: '免费3小时场次', value: 150 },
  { points: 5000, name: '全天包场券', value: 388 },
];

function LevelBadge({ level, size = 'md' }: { level: MemberLevel; size?: 'sm' | 'md' }) {
  const config = levelBadgeConfig[level];
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-semibold border',
        sizeClass,
        config.class
      )}
    >
      {config.label}
    </span>
  );
}

type TabType = 'recharge' | 'consumption' | 'points';

export default function MemberDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const actionParam = searchParams.get('action');

  const members = useStore((s) => s.members);
  const rechargeMember = useStore((s) => s.rechargeMember);
  const exchangePoints = useStore((s) => s.exchangePoints);
  const user = useStore((s) => s.user);

  const member = useMemo(() => members.find((m) => m.id === id), [members, id]);

  const [activeTab, setActiveTab] = useState<TabType>('recharge');
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false);
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState<number | ''>('');
  const [selectedExchange, setSelectedExchange] = useState<number | null>(null);

  useEffect(() => {
    if (actionParam === 'recharge') {
      setIsRechargeModalOpen(true);
    }
  }, [actionParam]);

  const formatDateTime = (d: Date) => {
    const date = new Date(d);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day} ${hh}:${mm}`;
  };

  const bonus = useMemo(() => {
    if (typeof rechargeAmount !== 'number' || rechargeAmount <= 0) return 0;
    return getRechargeBonus(rechargeAmount);
  }, [rechargeAmount]);

  const totalRechargeValue =
    typeof rechargeAmount === 'number' ? rechargeAmount + bonus : 0;

  const handleRecharge = () => {
    if (!member || typeof rechargeAmount !== 'number' || rechargeAmount <= 0) return;
    rechargeMember(
      member.id,
      rechargeAmount,
      bonus,
      user?.username || 'system'
    );
    setRechargeAmount('');
    setIsRechargeModalOpen(false);
  };

  const handleExchange = () => {
    if (!member || selectedExchange === null) return;
    const option = exchangeOptions[selectedExchange];
    if (member.points < option.points) return;
    exchangePoints(member.id, option.points, option.name, option.value);
    setSelectedExchange(null);
    setIsExchangeModalOpen(false);
  };

  const levelProgress = useMemo(() => {
    if (!member) return { percent: 0, nextLevel: null as MemberLevel | null, remaining: 0 };
    const threshold = levelUpgradeThresholds[member.level];
    if (!threshold.next) return { percent: 100, nextLevel: null, remaining: 0 };
    const spent = member.totalSpent;
    const percent = Math.min(100, Math.floor((spent / threshold.required) * 100));
    const remaining = Math.max(0, threshold.required - spent);
    return { percent, nextLevel: threshold.next, remaining };
  }, [member]);

  const consumptionStats = useMemo(() => {
    if (!member) return { totalAmount: 0, totalPoints: 0 };
    const totalAmount = member.consumptionHistory.reduce((sum, c) => sum + c.amount, 0);
    const totalPoints = member.consumptionHistory.reduce((sum, c) => sum + c.pointsEarned, 0);
    return { totalAmount, totalPoints };
  }, [member]);

  if (!member) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => navigate('/members')}
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回会员列表
        </button>
        <div className="card p-16 text-center text-gray-400">
          <p className="text-lg">会员不存在或已被删除</p>
        </div>
      </div>
    );
  }

  const tabs: { key: TabType; label: string; icon: React.ElementType }[] = [
    { key: 'recharge', label: '充值记录', icon: History },
    { key: 'consumption', label: '消费记录', icon: ShoppingBag },
    { key: 'points', label: '积分流水', icon: Coins },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/members')}
            className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-primary-50 hover:border-primary-200 text-gray-600 hover:text-primary-600 transition-all shadow-sm"
            aria-label="返回"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900">{member.name}</h1>
              <LevelBadge level={member.level} />
            </div>
            <p className="text-sm text-gray-500 mt-1">手机号：{member.phone}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="card p-6 space-y-6">
            <div className="text-center">
              <div
                className={cn(
                  'relative inline-flex items-center justify-center',
                  member.level === 'diamond' && 'animate-pulse-slow'
                )}
              >
                {member.level === 'diamond' && (
                  <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-gold-400/40 via-amber-300/50 to-gold-400/40 blur-xl" />
                )}
                <div
                  className={cn(
                    'relative w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg',
                    member.level === 'diamond'
                      ? 'bg-gradient-to-br from-gold-400 via-gold-500 to-gold-600 ring-4 ring-gold-300/50'
                      : member.level === 'gold'
                      ? 'bg-gradient-to-br from-amber-400 to-amber-600'
                      : member.level === 'silver'
                      ? 'bg-gradient-to-br from-slate-400 to-slate-600'
                      : 'bg-gradient-to-br from-primary-400 to-primary-600'
                  )}
                >
                  {member.name.charAt(0)}
                </div>
              </div>
              <h2 className="text-xl font-bold text-gray-900 mt-4">{member.name}</h2>
              <div className="mt-2">
                <LevelBadge level={member.level} />
              </div>
            </div>

            {levelProgress.nextLevel && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">
                    距离下一等级（{levelBadgeConfig[levelProgress.nextLevel].label}）
                  </span>
                  <span className="font-medium text-primary-600">
                    还差 ¥{levelProgress.remaining.toLocaleString()}
                  </span>
                </div>
                <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-gold-400 to-gold-600 rounded-full transition-all duration-500"
                    style={{ width: `${levelProgress.percent}%` }}
                  />
                </div>
              </div>
            )}
            {!levelProgress.nextLevel && (
              <div className="text-center text-xs text-gold-600 font-medium py-2 bg-gold-50 rounded-lg border border-gold-200">
                已达最高等级，尊享全部权益
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="text-center p-3 rounded-xl bg-gold-50/60 border border-gold-100">
                <p className="text-xs text-gray-500 mb-1">储值余额</p>
                <p className="text-xl font-bold text-gold-600 leading-tight">
                  {formatCurrency(member.balance)}
                </p>
              </div>
              <div className="text-center p-3 rounded-xl bg-blue-50/60 border border-blue-100">
                <p className="text-xs text-gray-500 mb-1">可用积分</p>
                <p className="text-xl font-bold text-blue-600 leading-tight">
                  {member.points.toLocaleString()}
                </p>
              </div>
              <div className="text-center p-3 rounded-xl bg-primary-50/60 border border-primary-100">
                <p className="text-xs text-gray-500 mb-1">累计消费</p>
                <p className="text-xl font-bold text-primary-600 leading-tight">
                  {formatCurrency(member.totalSpent)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => {
                  setRechargeAmount('');
                  setIsRechargeModalOpen(true);
                }}
                className="btn-gold w-full justify-center"
              >
                <CreditCard className="w-4 h-4" />
                充值
              </button>
              <button
                onClick={() => {
                  setSelectedExchange(null);
                  setIsExchangeModalOpen(true);
                }}
                className="btn-secondary w-full justify-center"
              >
                <Gift className="w-4 h-4" />
                积分兑换
              </button>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">会员信息</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">会员ID</dt>
                <dd className="font-medium text-gray-800">{member.id}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">注册日期</dt>
                <dd className="font-medium text-gray-800">
                  {formatDateTime(member.registerDate).slice(0, 10)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">充值次数</dt>
                <dd className="font-medium text-gray-800">
                  {member.rechargeHistory.length} 次
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">消费次数</dt>
                <dd className="font-medium text-gray-800">
                  {member.consumptionHistory.length} 次
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="card overflow-hidden">
            <div className="flex border-b border-gray-100">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-medium transition-all relative',
                      isActive
                        ? 'text-primary-700'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50/50'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                    {isActive && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary-500 to-gold-500" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="overflow-x-auto">
              {activeTab === 'recharge' && (
                <div>
                  <table className="w-full">
                    <thead className="bg-gray-50/80 border-b border-gray-100">
                      <tr>
                        <th className="table-header">日期</th>
                        <th className="table-header">操作员</th>
                        <th className="table-header text-right">充值金额</th>
                        <th className="table-header text-right">赠送金额</th>
                        <th className="table-header text-right">合计</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {member.rechargeHistory.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-16 text-center text-gray-400">
                            暂无充值记录
                          </td>
                        </tr>
                      ) : (
                        member.rechargeHistory.map((r, idx) => (
                          <tr
                            key={r.id}
                            className={cn(
                              'hover:bg-primary-50/30 transition-colors',
                              idx % 2 === 1 ? 'bg-gray-50/30' : ''
                            )}
                          >
                            <td className="table-cell text-gray-600">
                              {formatDateTime(r.date)}
                            </td>
                            <td className="table-cell">
                              <span className="inline-flex items-center gap-1.5">
                                <span className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 text-xs font-semibold">
                                  {r.operator.charAt(0).toUpperCase()}
                                </span>
                                <span className="text-gray-700">{r.operator}</span>
                              </span>
                            </td>
                            <td className="table-cell text-right font-medium text-gray-800">
                              {formatCurrency(r.amount)}
                            </td>
                            <td className="table-cell text-right text-green-600 font-medium">
                              +{formatCurrency(r.bonus)}
                            </td>
                            <td className="table-cell text-right font-bold text-gold-600">
                              {formatCurrency(r.amount + r.bonus)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'consumption' && (
                <div>
                  {member.consumptionHistory.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 p-4 bg-gray-50/60 border-b border-gray-100">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white shadow-sm">
                        <div className="flex items-center gap-2">
                          <ShoppingBag className="w-4 h-4 text-primary-500" />
                          <span className="text-sm text-gray-500">消费总金额</span>
                        </div>
                        <span className="text-lg font-bold text-primary-700">
                          {formatCurrency(consumptionStats.totalAmount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white shadow-sm">
                        <div className="flex items-center gap-2">
                          <Coins className="w-4 h-4 text-gold-500" />
                          <span className="text-sm text-gray-500">获得积分</span>
                        </div>
                        <span className="text-lg font-bold text-gold-600">
                          +{consumptionStats.totalPoints.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}
                  <table className="w-full">
                    <thead className="bg-gray-50/80 border-b border-gray-100">
                      <tr>
                        <th className="table-header">日期</th>
                        <th className="table-header text-right">消费金额</th>
                        <th className="table-header">描述</th>
                        <th className="table-header text-right">获得积分</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {member.consumptionHistory.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-16 text-center text-gray-400">
                            暂无消费记录
                          </td>
                        </tr>
                      ) : (
                        member.consumptionHistory.map((c, idx) => (
                          <tr
                            key={c.id}
                            className={cn(
                              'hover:bg-primary-50/30 transition-colors',
                              idx % 2 === 1 ? 'bg-gray-50/30' : ''
                            )}
                          >
                            <td className="table-cell text-gray-600">
                              {formatDateTime(c.date)}
                            </td>
                            <td className="table-cell text-right font-semibold text-gray-800">
                              {formatCurrency(c.amount)}
                            </td>
                            <td className="table-cell text-gray-600">{c.description}</td>
                            <td className="table-cell text-right font-medium text-green-600">
                              +{c.pointsEarned.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'points' && (
                <div>
                  <table className="w-full">
                    <thead className="bg-gray-50/80 border-b border-gray-100">
                      <tr>
                        <th className="table-header">日期</th>
                        <th className="table-header text-right">变动</th>
                        <th className="table-header">原因</th>
                        <th className="table-header text-right">剩余积分</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {member.pointHistory.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-16 text-center text-gray-400">
                            暂无积分流水
                          </td>
                        </tr>
                      ) : (
                        (() => {
                          let runningBalance = member.points;
                          const rowsWithBalance = member.pointHistory.map((p, i) => {
                            const balanceAtRow = runningBalance;
                            runningBalance -= p.change;
                            return { ...p, balance: balanceAtRow };
                          });
                          return rowsWithBalance.map((p, idx) => (
                            <tr
                              key={p.id}
                              className={cn(
                                'hover:bg-primary-50/30 transition-colors',
                                idx % 2 === 1 ? 'bg-gray-50/30' : ''
                              )}
                            >
                              <td className="table-cell text-gray-600">
                                {formatDateTime(p.date)}
                              </td>
                              <td
                                className={cn(
                                  'table-cell text-right font-bold',
                                  p.change > 0 ? 'text-green-600' : 'text-red-500'
                                )}
                              >
                                {p.change > 0 ? '+' : ''}
                                {p.change.toLocaleString()}
                              </td>
                              <td className="table-cell text-gray-600">{p.reason}</td>
                              <td className="table-cell text-right font-medium text-gray-800">
                                {p.balance.toLocaleString()}
                              </td>
                            </tr>
                          ));
                        })()
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isRechargeModalOpen}
        onClose={() => setIsRechargeModalOpen(false)}
        title="会员充值"
        size="md"
        footer={
          <>
            <button
              onClick={() => setIsRechargeModalOpen(false)}
              className="btn-secondary"
            >
              取消
            </button>
            <button
              onClick={handleRecharge}
              disabled={typeof rechargeAmount !== 'number' || rechargeAmount <= 0}
              className={cn(
                'btn-gold',
                (typeof rechargeAmount !== 'number' || rechargeAmount <= 0) &&
                  'opacity-50 cursor-not-allowed'
              )}
            >
              <Check className="w-4 h-4" />
              确认充值
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <label className="label-base mb-2">推荐金额</label>
            <div className="grid grid-cols-2 gap-2.5">
              {rechargeQuickAmounts.map((amount) => {
                const b = getRechargeBonus(amount);
                const isActive = rechargeAmount === amount;
                return (
                  <button
                    key={amount}
                    onClick={() => setRechargeAmount(amount)}
                    className={cn(
                      'relative p-3.5 rounded-xl border-2 text-left transition-all',
                      isActive
                        ? 'border-gold-400 bg-gold-50 shadow-md'
                        : 'border-gray-200 hover:border-gold-200 hover:bg-gray-50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          'text-xl font-bold',
                          isActive ? 'text-gold-600' : 'text-gray-800'
                        )}
                      >
                        ¥{amount}
                      </span>
                      {isActive && (
                        <span className="w-5 h-5 rounded-full bg-gold-500 flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                    </div>
                    {b > 0 && (
                      <p className="text-xs mt-1 text-green-600 font-medium">
                        赠送 ¥{b}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label-base">或输入自定义金额</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                ¥
              </span>
              <input
                type="number"
                min="0"
                value={rechargeAmount}
                onChange={(e) =>
                  setRechargeAmount(e.target.value ? Number(e.target.value) : '')
                }
                placeholder="请输入充值金额"
                className="input-base pl-8 text-lg font-semibold"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-gold-50 to-amber-50 border border-gold-200 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">充值金额</span>
              <span className="font-medium text-gray-800">
                {typeof rechargeAmount === 'number'
                  ? formatCurrency(rechargeAmount)
                  : '¥0.00'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 flex items-center gap-1">
                <Gift className="w-3.5 h-3.5 text-green-500" />
                赠送金额
              </span>
              <span className="font-medium text-green-600">+{formatCurrency(bonus)}</span>
            </div>
            <div className="h-px bg-gold-200/60 my-2" />
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-700">合计到账</span>
              <span className="text-2xl font-bold text-gold-600">
                {formatCurrency(totalRechargeValue)}
              </span>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isExchangeModalOpen}
        onClose={() => setIsExchangeModalOpen(false)}
        title="积分兑换"
        size="md"
        footer={
          <>
            <button
              onClick={() => setIsExchangeModalOpen(false)}
              className="btn-secondary"
            >
              取消
            </button>
            <button
              onClick={handleExchange}
              disabled={
                selectedExchange === null ||
                (selectedExchange !== null &&
                  member.points < exchangeOptions[selectedExchange].points)
              }
              className={cn(
                'btn-gold',
                (selectedExchange === null ||
                  (selectedExchange !== null &&
                    member.points < exchangeOptions[selectedExchange].points)) &&
                  'opacity-50 cursor-not-allowed'
              )}
            >
              <Check className="w-4 h-4" />
              确认兑换
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-primary-50/60 border border-primary-100 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">当前可用积分</p>
              <p className="text-2xl font-bold text-primary-700 mt-0.5">
                {member.points.toLocaleString()}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
              <Coins className="w-6 h-6 text-primary-600" />
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="label-base">兑换选项</label>
            {exchangeOptions.map((opt, idx) => {
              const isSelected = selectedExchange === idx;
              const canAfford = member.points >= opt.points;
              return (
                <label
                  key={idx}
                  className={cn(
                    'block p-4 rounded-xl border-2 cursor-pointer transition-all',
                    isSelected
                      ? 'border-gold-400 bg-gold-50 shadow-md'
                      : canAfford
                      ? 'border-gray-200 hover:border-gold-200 hover:bg-gray-50'
                      : 'border-gray-100 bg-gray-50/50 opacity-60 cursor-not-allowed'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="exchange"
                      checked={isSelected}
                      onChange={() => canAfford && setSelectedExchange(idx)}
                      disabled={!canAfford}
                      className="mt-1 sr-only"
                    />
                    <div
                      className={cn(
                        'w-5 h-5 mt-0.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors',
                        isSelected
                          ? 'border-gold-500 bg-gold-500'
                          : canAfford
                          ? 'border-gray-300'
                          : 'border-gray-200 bg-gray-100'
                      )}
                    >
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className="font-semibold text-gray-800">{opt.name}</p>
                        <span className="text-xs text-gray-400">
                          价值 ¥{opt.value}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1.5">
                        <p
                          className={cn(
                            'text-sm font-bold flex items-center gap-1',
                            canAfford ? 'text-gold-600' : 'text-gray-400'
                          )}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          {opt.points.toLocaleString()} 积分
                        </p>
                        {!canAfford && (
                          <span className="text-xs text-red-500">积分不足</span>
                        )}
                      </div>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          {selectedExchange !== null && (
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">当前积分</span>
                <span className="font-medium text-gray-800">
                  {member.points.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">消耗积分</span>
                <span className="font-medium text-red-500">
                  -{exchangeOptions[selectedExchange].points.toLocaleString()}
                </span>
              </div>
              <div className="h-px bg-gray-200 my-1.5" />
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-700">兑换后剩余</span>
                <span className="text-xl font-bold text-primary-600">
                  {(
                    member.points - exchangeOptions[selectedExchange].points
                  ).toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
