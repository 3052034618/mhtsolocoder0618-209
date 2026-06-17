import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Bell, LogOut, ChevronRight, Home } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import { useStore } from '@/store/index';
import { cn } from '@/lib/utils';

const pageTitleMap: Record<string, { title: string; breadcrumb: string[] }> = {
  '/dashboard': { title: '大屏看板', breadcrumb: ['首页', '大屏看板'] },
  '/tables': { title: '台位管理', breadcrumb: ['首页', '台位管理'] },
  '/members': { title: '会员管理', breadcrumb: ['首页', '会员管理'] },
  '/reservations': { title: '预约管理', breadcrumb: ['首页', '预约管理'] },
  '/rentals': { title: '用品租借', breadcrumb: ['首页', '用品租借'] },
  '/statistics': { title: '统计报表', breadcrumb: ['首页', '统计报表'] },
};

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useStore();

  const basePath = location.pathname.startsWith('/members/') ? '/members' : location.pathname;
  const pageInfo = pageTitleMap[basePath] || { title: '页面', breadcrumb: ['首页', '页面'] };

  const isMemberDetail = location.pathname.startsWith('/members/');
  const title = isMemberDetail ? '会员详情' : pageInfo.title;
  const breadcrumb = isMemberDetail
    ? ['首页', '会员管理', '会员详情']
    : pageInfo.breadcrumb;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNavigate = (path: string) => {
    navigate(path);
  };

  const roleLabel: Record<string, string> = {
    admin: '系统管理员',
    staff: '前台员工',
  };

  return (
    <div className="flex h-screen w-full bg-gray-50">
      <Sidebar currentPath={basePath} onNavigate={handleNavigate} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex-shrink-0 h-20 bg-white border-b border-gray-100 px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-gray-900 truncate">{title}</h1>
              <nav className="flex items-center gap-1.5 mt-1">
                {breadcrumb.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />}
                    <span
                      className={cn(
                        'text-xs',
                        idx === breadcrumb.length - 1
                          ? 'text-primary-600 font-medium'
                          : 'text-gray-400 flex items-center gap-1'
                      )}
                    >
                      {idx === 0 && <Home className="w-3 h-3 inline" />}
                      {item}
                    </span>
                  </div>
                ))}
              </nav>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden lg:block">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="搜索台位、会员、预约..."
                className="w-72 pl-10 pr-4 py-2 text-sm rounded-xl bg-gray-50 border border-gray-200 
                           focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent
                           focus:bg-white transition-all duration-200 placeholder-gray-400"
              />
            </div>

            <button className="relative w-10 h-10 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-500 hover:text-primary-600 hover:bg-primary-50 hover:border-primary-200 transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-gold-500" />
            </button>

            <div className="h-8 w-px bg-gray-200" />

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-semibold text-sm shadow-md">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div className="hidden sm:block min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">{user?.name}</p>
                <p className="text-xs text-gold-600 font-medium">{roleLabel[user?.role || 'admin']}</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-500 hover:text-red-500 hover:bg-red-50 hover:border-red-200 transition-colors"
              title="退出登录"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-[1800px] mx-auto animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
