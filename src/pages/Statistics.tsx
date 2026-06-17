import { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import {
  TrendingUp,
  Users,
  CircleDollarSign,
  BarChart3,
  Calendar,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  PieChart as PieChartIcon,
} from 'lucide-react';
import { useStore } from '@/store';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';

type TimeRange = 'this_month' | 'last_month' | 'last_30_days' | 'last_7_days' | 'custom';

const TIME_OPTIONS: { key: TimeRange; label: string }[] = [
  { key: 'this_month', label: '本月' },
  { key: 'last_month', label: '上月' },
  { key: 'last_30_days', label: '近30天' },
  { key: 'last_7_days', label: '近7天' },
  { key: 'custom', label: '自定义范围' },
];

const PIE_COLORS = [
  '#0F3D3E',
  '#D4A84B',
  '#267f82',
  '#ddb141',
  '#4d9c9e',
  '#e5c26a',
  '#80b8b9',
  '#ecd394',
  '#3D5A80',
  '#E07A5F',
  '#81B29A',
  '#a68235',
];

const WEEKDAYS = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'];
const HOURS = Array.from({ length: 15 }, (_, i) => i + 9);

function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function randomBetween(min: number, max: number, seed = 1) {
  return Math.round((min + seededRandom(seed) * (max - min)) * 100) / 100;
}

export default function Statistics() {
  const { tables, members, sessions } = useStore();
  const [timeRange, setTimeRange] = useState<TimeRange>('last_30_days');
  const [customStart, setCustomStart] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => setRefreshKey((k) => k + 1);

  const dateRange = useMemo(() => {
    const now = new Date();
    switch (timeRange) {
      case 'this_month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'last_month': {
        const first = startOfMonth(now);
        const lastMonthStart = subDays(first, 1);
        return {
          start: startOfMonth(lastMonthStart),
          end: endOfMonth(lastMonthStart),
        };
      }
      case 'last_30_days':
        return { start: subDays(now, 29), end: now };
      case 'last_7_days':
        return { start: subDays(now, 6), end: now };
      case 'custom':
        return { start: new Date(customStart), end: new Date(customEnd) };
    }
  }, [timeRange, customStart, customEnd, refreshKey]);

  const seed = refreshKey + timeRange.length;

  const kpiData = useMemo(() => {
    const baseRevenue =
      tables.reduce((s, t) => s + t.hourlyRate * 60, 0) *
      (timeRange === 'last_7_days' ? 0.25 : timeRange === 'last_30_days' ? 1 : 0.8);
    const totalRevenue = Math.round(baseRevenue * (0.9 + seededRandom(seed + 1) * 0.3));
    const openSessions = Math.round(
      (timeRange === 'last_7_days' ? 120 : timeRange === 'last_30_days' ? 520 : 420) *
        (0.9 + seededRandom(seed + 2) * 0.2)
    );
    const avgPrice = Math.round((totalRevenue / openSessions) * 100) / 100;
    const memberRatio = Math.round((0.38 + seededRandom(seed + 3) * 0.2) * 100);
    const memberRevenue = Math.round((totalRevenue * memberRatio) / 100);
    const walkinRevenue = totalRevenue - memberRevenue;
    const newMembers = Math.round(
      (timeRange === 'last_7_days' ? 8 : timeRange === 'last_30_days' ? 32 : 26) *
        (0.85 + seededRandom(seed + 4) * 0.3)
    );

    const chg = (val: number) => Math.round((seededRandom(val) * 20 - 8) * 10) / 10;

    return {
      totalRevenue,
      revenueChange: chg(seed + 10),
      openSessions,
      sessionsChange: chg(seed + 11),
      avgPrice,
      avgPriceChange: chg(seed + 12),
      memberRatio,
      memberRevenue,
      walkinRevenue,
      newMembers,
      newMembersChange: chg(seed + 13),
    };
  }, [seed, timeRange, tables]);

  const usageData = useMemo(() => {
    const billiardTables = tables.filter((t) => t.type === 'billiards');
    const boardTables = tables.filter((t) => t.type === 'boardgame');

    const data = [
      ...billiardTables.map((t, i) => {
        const rate = Math.round(randomBetween(40, 85, seed * 10 + i + 20));
        const hours = Math.round(rate * 1.68 * 10) / 10;
        const revenue = Math.round(hours * t.hourlyRate * (0.9 + seededRandom(seed + i) * 0.2));
        return {
          number: t.number,
          rate,
          hours,
          revenue,
          type: t.type,
        };
      }),
      ...boardTables.map((t, i) => {
        const rate = Math.round(randomBetween(30, 65, seed * 10 + i + 50));
        const hours = Math.round(rate * 1.68 * 10) / 10;
        const revenue = Math.round(hours * t.hourlyRate * (0.9 + seededRandom(seed + i + 8) * 0.2));
        return {
          number: t.number,
          rate,
          hours,
          revenue,
          type: t.type,
        };
      }),
    ].sort((a, b) => b.rate - a.rate);

    return data;
  }, [seed, tables]);

  const heatmapData = useMemo(() => {
    const data: { day: number; hour: number; count: number }[] = [];
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < HOURS.length; h++) {
        const hour = HOURS[h];
        const isWeekend = d >= 5;
        const isEvening = hour >= 19 && hour <= 22;
        const isAfternoon = hour >= 14 && hour <= 17;
        const isMorning = hour >= 9 && hour <= 11;

        let base = 1;
        if (isWeekend) base += 3;
        if (isEvening) base += 5;
        else if (isAfternoon) base += 2;
        else if (isMorning) base += 0;

        if (isWeekend && isEvening) base += 3;
        if (isWeekend && isAfternoon) base += 2;

        const noise = Math.floor(seededRandom(seed * 100 + d * 20 + h + 90) * 4) - 1;
        const count = Math.max(0, base + noise);

        data.push({ day: d, hour, count });
      }
    }
    return data;
  }, [seed]);

  const maxHeat = Math.max(...heatmapData.map((d) => d.count), 1);

  const revenueTrend = useMemo(() => {
    const days = timeRange === 'last_7_days' ? 7 : 30;
    const data = [];
    const totalDays = days;

    for (let i = totalDays - 1; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dateStr = format(date, 'MM-dd');
      const weekday = date.getDay();
      const isWeekend = weekday === 0 || weekday === 6;

      const base = isWeekend
        ? 2800 + seededRandom(seed + i + 200) * 1000
        : 1600 + seededRandom(seed + i + 200) * 600;

      const memberPart = Math.round(base * (0.35 + seededRandom(seed + i + 300) * 0.15));
      const walkinPart = Math.round(base - memberPart);

      data.push({
        date: dateStr,
        memberRevenue: memberPart,
        walkInRevenue: walkinPart,
        total: memberPart + walkinPart,
      });
    }
    return data;
  }, [seed, timeRange]);

  const pieData = useMemo(() => {
    return tables.map((t, i) => {
      const hours =
        t.type === 'billiards'
          ? randomBetween(40, 120, seed * 20 + i + 400)
          : randomBetween(25, 80, seed * 20 + i + 500);
      const revenue = Math.round(hours * t.hourlyRate);
      return {
        name: t.number,
        value: revenue,
        type: t.type,
      };
    });
  }, [seed, tables]);

  const pieTotal = pieData.reduce((s, d) => s + d.value, 0);

  const radarData = useMemo(() => {
    const dims = ['工作日', '周末', '白天', '晚间', '节假日'];
    return dims.map((dim, i) => {
      const baseBilliards =
        dim === '周末' ? 90 : dim === '晚间' ? 85 : dim === '节假日' ? 88 : dim === '白天' ? 55 : 62;
      const baseBoard =
        dim === '周末' ? 82 : dim === '晚间' ? 78 : dim === '节假日' ? 85 : dim === '白天' ? 68 : 58;

      return {
        dimension: dim,
        台球: Math.round(baseBilliards + (seededRandom(seed * 50 + i + 600) * 20 - 10)),
        桌游: Math.round(baseBoard + (seededRandom(seed * 50 + i + 700) * 20 - 10)),
      };
    });
  }, [seed]);

  function heatColor(count: number) {
    const ratio = count / maxHeat;
    if (ratio === 0) return '#f3f4f6';
    if (ratio < 0.2) return '#d1fae5';
    if (ratio < 0.4) return '#a7f3d0';
    if (ratio < 0.6) return '#6ee7b7';
    if (ratio < 0.8) return '#34d399';
    return '#065f46';
  }

  function heatTextColor(count: number) {
    const ratio = count / maxHeat;
    return ratio >= 0.6 ? '#ffffff' : '#051a1b';
  }

  function getUsageBarColor(rate: number) {
    if (rate < 45) return '#9ca3af';
    if (rate < 65) return '#3D5A80';
    return '#0F3D3E';
  }

  function ChangeBadge({ value }: { value: number }) {
    const isUp = value >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
          isUp ? 'text-emerald-600' : 'text-rose-500'
        }`}
      >
        {isUp ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
        {Math.abs(value)}%
      </span>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/20">
            <BarChart3 className="w-6 h-6 text-gold-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">经营统计</h1>
            <p className="text-sm text-gray-500 mt-0.5">数据驱动运营决策</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl">
            {TIME_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setTimeRange(opt.key)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  timeRange === opt.key
                    ? 'bg-white text-primary-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {timeRange === 'custom' && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-lg">
                <Calendar className="w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="text-sm text-gray-700 outline-none bg-transparent w-[110px]"
                />
              </div>
              <span className="text-gray-400">至</span>
              <div className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-lg">
                <Calendar className="w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="text-sm text-gray-700 outline-none bg-transparent w-[110px]"
                />
              </div>
            </div>
          )}

          <button
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:border-primary-200 transition-all duration-200"
          >
            <RefreshCw className="w-4 h-4" />
            刷新
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="card p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-gold-100/60 to-transparent rounded-full -mr-8 -mt-8" />
          <div className="relative">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-gold-50 flex items-center justify-center">
                <CircleDollarSign className="w-5 h-5 text-gold-500" />
              </div>
              <ChangeBadge value={kpiData.revenueChange} />
            </div>
            <p className="text-sm text-gray-500 font-medium">总营收</p>
            <p className="text-3xl font-bold text-gold-500 mt-1 tracking-tight">
              ¥{kpiData.totalRevenue.toLocaleString()}
            </p>
            <p className="text-xs text-gray-400 mt-2">
              {format(dateRange.start, 'MM/dd')} - {format(dateRange.end, 'MM/dd')}
            </p>
          </div>
        </div>

        <div className="card p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary-50/60 to-transparent rounded-full -mr-8 -mt-8" />
          <div className="relative">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary-600" />
              </div>
              <ChangeBadge value={kpiData.sessionsChange} />
            </div>
            <p className="text-sm text-gray-500 font-medium">开台数</p>
            <p className="text-3xl font-bold text-gray-900 mt-1 tracking-tight">
              {kpiData.openSessions.toLocaleString()}
              <span className="text-base font-semibold text-gray-400 ml-1">台次</span>
            </p>
            <p className="text-xs text-gray-400 mt-2">
              日均 {Math.round(kpiData.openSessions / 30)} 台
            </p>
          </div>
        </div>

        <div className="card p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-50 to-transparent rounded-full -mr-8 -mt-8" />
          <div className="relative">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <ChangeBadge value={kpiData.avgPriceChange} />
            </div>
            <p className="text-sm text-gray-500 font-medium">平均台时单价</p>
            <p className="text-3xl font-bold text-gray-900 mt-1 tracking-tight">
              ¥{kpiData.avgPrice}
            </p>
            <p className="text-xs text-gray-400 mt-2">基于 {kpiData.openSessions} 台计算</p>
          </div>
        </div>

        <div className="card p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-50 to-transparent rounded-full -mr-8 -mt-8" />
          <div className="relative">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Users className="w-5 h-5 text-emerald-600" />
              </div>
              <span className="badge bg-emerald-50 text-emerald-600">{kpiData.memberRatio}%</span>
            </div>
            <p className="text-sm text-gray-500 font-medium">会员消费占比</p>
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">会员收入</span>
                <span className="font-semibold text-gold-500">
                  ¥{kpiData.memberRevenue.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">散客收入</span>
                <span className="font-semibold text-primary-600">
                  ¥{kpiData.walkinRevenue.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-rose-50 to-transparent rounded-full -mr-8 -mt-8" />
          <div className="relative">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <Users className="w-5 h-5 text-rose-500" />
              </div>
              <ChangeBadge value={kpiData.newMembersChange} />
            </div>
            <p className="text-sm text-gray-500 font-medium">新增会员</p>
            <p className="text-3xl font-bold text-gray-900 mt-1 tracking-tight">
              {kpiData.newMembers}
              <span className="text-base font-semibold text-gray-400 ml-1">人</span>
            </p>
            <p className="text-xs text-gray-400 mt-2">现有会员 {members.length} 人</p>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">各台位使用率排名</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              基于所选时间段的台位使用情况统计
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-gray-400" />
              <span className="text-gray-500">低 {'<'}45%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm" style={{ background: '#3D5A80' }} />
              <span className="text-gray-500">中 45-65%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-primary-500" />
              <span className="text-gray-500">高 {'>'}65%</span>
            </div>
          </div>
        </div>
        <div className="h-[480px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={usageData}
              layout="vertical"
              margin={{ top: 5, right: 180, left: 40, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f3f4f6" />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                axisLine={{ stroke: '#e5e7eb' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="number"
                width={40}
                tick={{ fontSize: 13, fill: '#374151', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: 'none',
                  boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                  padding: 12,
                }}
                cursor={{ fill: 'rgba(15,61,62,0.04)' }}
                formatter={(value: any, name: string) => [
                  name === 'rate'
                    ? `${value}%`
                    : name === 'hours'
                    ? `${value} 小时`
                    : `¥${value}`,
                  name === 'rate' ? '使用率' : name === 'hours' ? '使用时长' : '收入',
                ]}
              />
              <Bar
                dataKey="rate"
                radius={[0, 6, 6, 0]}
                barSize={22}
                label={{
                  position: 'right',
                  offset: 8,
                  formatter: (v: number) => `${v}%`,
                  style: { fontSize: 12, fontWeight: 600, fill: '#1f2937' },
                }}
              >
                {usageData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getUsageBarColor(entry.rate)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 -mt-[460px] ml-[calc(100%-170px)] relative z-10 space-y-2 pointer-events-none">
          {usageData.map((item) => (
            <div
              key={item.number}
              className="flex items-center justify-end gap-3 text-xs h-[30px] pr-4"
              style={{ height: `${Math.floor(440 / usageData.length)}px` }}
            >
              <span className="text-gray-500">{item.hours.toFixed(1)}h</span>
              <span className="font-semibold text-primary-700">¥{item.revenue}</span>
            </div>
          ))}
        </div>
        <div className="h-[480px]" />
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">一周客流时段热力图</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              各时段开台次数分布，颜色越深代表客流越集中
            </p>
          </div>
        </div>

        <div className="flex gap-6">
          <div className="flex-1 overflow-x-auto">
            <div className="min-w-[720px]">
              <div className="flex mb-2 pl-16">
                {HOURS.map((h) => (
                  <div
                    key={h}
                    className="flex-1 text-center text-xs font-medium text-gray-400 py-1"
                  >
                    {h.toString().padStart(2, '0')}:00
                  </div>
                ))}
              </div>
              {WEEKDAYS.map((day, dIdx) => (
                <div key={day} className="flex items-center mb-1">
                  <div className="w-16 pr-3 text-right text-sm font-medium text-gray-600 shrink-0">
                    {day}
                  </div>
                  <div className="flex-1 flex gap-1">
                    {HOURS.map((h, hIdx) => {
                      const cell = heatmapData.find((c) => c.day === dIdx && c.hour === h)!;
                      const color = heatColor(cell.count);
                      const txtColor = heatTextColor(cell.count);
                      return (
                        <div
                          key={`${dIdx}-${hIdx}`}
                          className="flex-1 h-10 rounded-md flex items-center justify-center text-xs font-semibold transition-all duration-150 hover:scale-105 hover:shadow-md cursor-pointer relative group"
                          style={{ backgroundColor: color, color: txtColor }}
                          title={`${day} ${h}:00 - 开台 ${cell.count} 次`}
                        >
                          {cell.count}
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-20 shadow-lg">
                            {day} {h}:00
                            <br />
                            开台 <span className="font-bold text-gold-400">{cell.count}</span> 次
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="w-10 shrink-0 flex flex-col items-center justify-between py-2">
            <div className="flex flex-col items-center gap-2 h-full">
              <span className="text-xs font-semibold text-gray-600">{maxHeat}</span>
              <div className="flex-1 w-5 rounded-full overflow-hidden relative" style={{
                background: 'linear-gradient(to bottom, #065f46, #34d399, #a7f3d0, #f3f4f6)'
              }} />
              <span className="text-xs font-semibold text-gray-600">0</span>
            </div>
            <span className="text-[10px] text-gray-400 mt-1 -rotate-90 origin-center w-16 text-center">
              开台次数
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-gray-900">每日收入趋势</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              会员收入与散客收入对比分析
            </p>
          </div>
          <div className="h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrend} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D4A84B" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#D4A84B" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="primaryGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0F3D3E" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#0F3D3E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                  interval={timeRange === 'last_7_days' ? 0 : 3}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: 'none',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                    padding: 14,
                  }}
                  formatter={(value: number, name: string) => [
                    `¥${value.toLocaleString()}`,
                    name === 'memberRevenue' ? '会员收入' : name === 'walkInRevenue' ? '散客收入' : '总计',
                  ]}
                />
                <Legend
                  verticalAlign="top"
                  height={36}
                  formatter={(value) => (
                    <span className="text-sm text-gray-600">
                      {value === 'memberRevenue' ? '会员收入' : value === 'walkInRevenue' ? '散客收入' : value}
                    </span>
                  )}
                  iconType="circle"
                />
                <Area
                  type="monotone"
                  dataKey="memberRevenue"
                  stackId="1"
                  stroke="#D4A84B"
                  strokeWidth={2}
                  fill="url(#goldGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="walkInRevenue"
                  stackId="1"
                  stroke="#0F3D3E"
                  strokeWidth={2}
                  fill="url(#primaryGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-6">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-primary-500" />
              <h2 className="text-lg font-bold text-gray-900">台位收入贡献</h2>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              各台位收入占比分布
            </p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={1.5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                  fontSize={10}
                  fontWeight={500}
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: 'none',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                    padding: 12,
                  }}
                  formatter={(value: number, name: string) => [
                    `¥${value.toLocaleString()} (${((value / pieTotal) * 100).toFixed(1)}%)`,
                    `台位 ${name}`,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-1">
            {pieData.map((item, i) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-gray-50"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  <span className="text-gray-600 font-medium">{item.name}</span>
                </div>
                <span className="font-semibold text-gray-800">¥{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card p-6">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-gray-900">业态收入对比</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            台球与桌游在不同场景下的收入表现对比（百分制）
          </p>
        </div>
        <div className="h-[420px] max-w-[680px] mx-auto">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} margin={{ top: 20, right: 60, bottom: 20, left: 60 }}>
              <PolarGrid stroke="#e5e7eb" />
              <PolarAngleAxis
                dataKey="dimension"
                tick={{ fontSize: 13, fill: '#374151', fontWeight: 500 }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 100]}
                tick={{ fontSize: 10, fill: '#9ca3af' }}
                tickCount={6}
                axisLine={false}
              />
              <Radar
                name="台球"
                dataKey="台球"
                stroke="#0F3D3E"
                fill="#0F3D3E"
                fillOpacity={0.25}
                strokeWidth={2.5}
              />
              <Radar
                name="桌游"
                dataKey="桌游"
                stroke="#D4A84B"
                fill="#D4A84B"
                fillOpacity={0.25}
                strokeWidth={2.5}
              />
              <Legend
                verticalAlign="top"
                height={40}
                iconType="circle"
                formatter={(value) => (
                  <span className="text-sm font-medium text-gray-700">{value}</span>
                )}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: 'none',
                  boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                  padding: 12,
                }}
                formatter={(value: number, name: string) => [`${value} 分`, name]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
