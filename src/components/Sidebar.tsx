import {
  Monitor,
  LayoutGrid,
  CalendarCheck,
  Users,
  Package,
  BarChart3,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MenuItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

const menuItems: MenuItem[] = [
  { path: '/dashboard', label: '大屏看板', icon: Monitor },
  { path: '/tables', label: '台位管理', icon: LayoutGrid },
  { path: '/reservations', label: '预约管理', icon: CalendarCheck },
  { path: '/members', label: '会员管理', icon: Users },
  { path: '/rentals', label: '用品租借', icon: Package },
  { path: '/reports', label: '统计报表', icon: BarChart3 },
];

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export default function Sidebar({ currentPath, onNavigate }: SidebarProps) {
  return (
    <aside className="flex flex-col w-64 h-full bg-white border-r border-gray-100 shadow-card">
      <div className="flex items-center gap-3 px-6 py-6 border-b border-gray-100">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-500 shadow-md">
          <span className="text-gold-400 text-xl font-bold">C</span>
        </div>
        <div className="flex flex-col">
          <span className="text-lg font-bold text-primary-800">CueTime</span>
          <span className="text-xs text-gold-500 font-medium tracking-wide">
            台位管家
          </span>
        </div>
      </div>

      <nav className="flex-1 p-3 overflow-y-auto">
        <ul className="flex flex-col gap-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;
            return (
              <li key={item.path}>
                <button
                  onClick={() => onNavigate(item.path)}
                  className={cn(
                    'flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-primary-500 text-gold-400 shadow-md shadow-primary-500/20'
                      : 'text-gray-600 hover:bg-primary-50 hover:text-primary-700'
                  )}
                >
                  <Icon
                    className={cn(
                      'w-5 h-5 flex-shrink-0',
                      isActive ? 'text-gold-400' : 'text-gray-400'
                    )}
                  />
                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-gray-100">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-primary-50/50">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-semibold text-sm">
            管
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-primary-800 truncate">
              管理员
            </span>
            <span className="text-xs text-gray-400">admin@cuetime</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
