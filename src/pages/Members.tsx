import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Wallet,
  Gift,
  UserPlus,
  Search,
  Filter,
  Plus,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { useStore } from '@/store';
import { MemberLevel } from '@/types';
import { formatCurrency } from '@/utils/billing';
import { cn } from '@/lib/utils';
import Modal from '@/components/Modal';

const levelOptions: { value: MemberLevel | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'normal', label: '普通' },
  { value: 'silver', label: '银卡' },
  { value: 'gold', label: '金卡' },
  { value: 'diamond', label: '钻石' },
];

const levelBadgeConfig: Record<MemberLevel, { label: string; class: string }> = {
  normal: { label: '普通', class: 'bg-gray-100 text-gray-600 border-gray-200' },
  silver: { label: '银卡', class: 'bg-slate-100 text-slate-600 border-slate-300' },
  gold: { label: '金卡', class: 'bg-amber-50 text-amber-700 border-amber-300' },
  diamond: { label: '钻石', class: 'bg-blue-50 text-blue-700 border-blue-300' },
};

function LevelBadge({ level }: { level: MemberLevel }) {
  const config = levelBadgeConfig[level];
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border',
        config.class
      )}
    >
      {config.label}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  iconBg,
  iconColor,
  valueClass,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  iconBg: string;
  iconColor: string;
  valueClass?: string;
}) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div
        className={cn(
          'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
          iconBg
        )}
      >
        <Icon className={cn('w-6 h-6', iconColor)} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500 mb-1">{label}</p>
        <p className={cn('text-2xl font-bold text-gray-900 truncate', valueClass)}>
          {value}
        </p>
      </div>
    </div>
  );
}

export default function Members() {
  const navigate = useNavigate();
  const members = useStore((s) => s.members);
  const createMember = useStore((s) => s.createMember);
  const user = useStore((s) => s.user);

  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<MemberLevel | 'all'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newMember, setNewMember] = useState({
    name: '',
    phone: '',
    level: 'normal' as MemberLevel,
  });

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchesSearch =
        !searchQuery ||
        m.name.includes(searchQuery) ||
        m.phone.includes(searchQuery);
      const matchesLevel = levelFilter === 'all' || m.level === levelFilter;
      return matchesSearch && matchesLevel;
    });
  }, [members, searchQuery, levelFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const paginatedMembers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMembers.slice(start, start + pageSize);
  }, [filteredMembers, currentPage]);

  const stats = useMemo(() => {
    const totalBalance = members.reduce((sum, m) => sum + m.balance, 0);
    const totalPoints = members.reduce((sum, m) => sum + m.points, 0);
    const now = new Date();
    const thisMonth = members.filter((m) => {
      const reg = new Date(m.registerDate);
      return (
        reg.getFullYear() === now.getFullYear() &&
        reg.getMonth() === now.getMonth()
      );
    }).length;
    return {
      totalCount: members.length,
      totalBalance,
      totalPoints,
      thisMonthNew: thisMonth,
    };
  }, [members]);

  const handleCreateMember = () => {
    if (!newMember.name.trim() || !newMember.phone.trim()) return;
    createMember({
      name: newMember.name.trim(),
      phone: newMember.phone.trim(),
      level: newMember.level,
    });
    setNewMember({ name: '', phone: '', level: 'normal' });
    setIsAddModalOpen(false);
  };

  const formatDate = (d: Date) => {
    const date = new Date(d);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">会员管理</h1>
          <p className="text-sm text-gray-500 mt-1">共 {members.length} 位会员</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜索姓名/手机号"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="input-base pl-10 w-full sm:w-60"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value as MemberLevel | 'all');
                setCurrentPage(1);
              }}
              className="input-base pl-10 w-full sm:w-36 appearance-none pr-8 cursor-pointer"
            >
              {levelOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="btn-gold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            新增会员
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="会员总数"
          value={stats.totalCount}
          iconBg="bg-primary-100"
          iconColor="text-primary-600"
        />
        <StatCard
          icon={Wallet}
          label="储值总余额"
          value={formatCurrency(stats.totalBalance)}
          iconBg="bg-gold-100"
          iconColor="text-gold-600"
          valueClass="text-gold-600"
        />
        <StatCard
          icon={Gift}
          label="积分总数"
          value={stats.totalPoints.toLocaleString()}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          icon={UserPlus}
          label="本月新增会员"
          value={stats.thisMonthNew}
          iconBg="bg-green-100"
          iconColor="text-green-600"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr>
                <th className="table-header">会员姓名</th>
                <th className="table-header">手机号</th>
                <th className="table-header">等级</th>
                <th className="table-header text-right">储值余额</th>
                <th className="table-header text-right">可用积分</th>
                <th className="table-header text-right">累计消费</th>
                <th className="table-header">注册日期</th>
                <th className="table-header text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {paginatedMembers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center text-gray-400">
                    暂无会员数据
                  </td>
                </tr>
              ) : (
                paginatedMembers.map((m, idx) => (
                  <tr
                    key={m.id}
                    className={cn(
                      'hover:bg-primary-50/40 transition-colors cursor-pointer',
                      idx % 2 === 1 ? 'bg-gray-50/30' : ''
                    )}
                    onClick={() => navigate(`/members/${m.id}`)}
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-semibold text-sm shrink-0">
                          {m.name.charAt(0)}
                        </div>
                        <span className="font-medium text-gray-900">{m.name}</span>
                      </div>
                    </td>
                    <td className="table-cell text-gray-600">{m.phone}</td>
                    <td className="table-cell">
                      <LevelBadge level={m.level} />
                    </td>
                    <td className="table-cell text-right font-semibold text-gold-600">
                      {formatCurrency(m.balance)}
                    </td>
                    <td className="table-cell text-right text-gray-700">
                      {m.points.toLocaleString()}
                    </td>
                    <td className="table-cell text-right text-gray-700">
                      {formatCurrency(m.totalSpent)}
                    </td>
                    <td className="table-cell text-gray-500">
                      {formatDate(m.registerDate)}
                    </td>
                    <td className="table-cell text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/members/${m.id}?action=recharge`)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary-900 bg-gradient-to-r from-gold-400 to-gold-500 hover:from-gold-500 hover:to-gold-600 transition-all shadow-sm"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          充值
                        </button>
                        <button
                          onClick={() => navigate(`/members/${m.id}`)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-primary-700 bg-white border border-primary-200 hover:bg-primary-50 transition-all"
                        >
                          详情
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredMembers.length > 0 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 bg-gray-50/50">
            <p className="text-sm text-gray-500">
              共 {filteredMembers.length} 条记录，第 {currentPage} / {totalPages} 页
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  currentPage === 1
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={cn(
                    'min-w-[36px] h-9 px-2 rounded-lg text-sm font-medium transition-all',
                    page === currentPage
                      ? 'bg-gradient-to-r from-primary-500 to-primary-700 text-white shadow-md'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  currentPage === totalPages
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="新增会员"
        size="md"
        footer={
          <>
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="btn-secondary"
            >
              取消
            </button>
            <button
              onClick={handleCreateMember}
              disabled={!newMember.name.trim() || !newMember.phone.trim()}
              className={cn(
                'btn-gold',
                (!newMember.name.trim() || !newMember.phone.trim()) &&
                  'opacity-50 cursor-not-allowed'
              )}
            >
              确认
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label-base">
              姓名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newMember.name}
              onChange={(e) =>
                setNewMember((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="请输入会员姓名"
              className="input-base"
            />
          </div>
          <div>
            <label className="label-base">
              手机号 <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              value={newMember.phone}
              onChange={(e) =>
                setNewMember((prev) => ({ ...prev, phone: e.target.value }))
              }
              placeholder="请输入手机号"
              className="input-base"
            />
          </div>
          <div>
            <label className="label-base">会员等级</label>
            <select
              value={newMember.level}
              onChange={(e) =>
                setNewMember((prev) => ({
                  ...prev,
                  level: e.target.value as MemberLevel,
                }))
              }
              className="input-base appearance-none cursor-pointer"
            >
              <option value="normal">普通</option>
              <option value="silver">银卡</option>
              <option value="gold">金卡</option>
              <option value="diamond">钻石</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
