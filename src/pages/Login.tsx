import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Clock, Users, CalendarCheck, BarChart3, Shield, CheckCircle2 } from 'lucide-react';
import { useStore, UserRole } from '@/store/index';
import { cn } from '@/lib/utils';

const features = [
  { icon: Clock, title: '精准计费', desc: '15分钟颗粒度，自动计算超时费用' },
  { icon: Users, title: '会员管理', desc: '储值积分体系，会员等级自动升级' },
  { icon: CalendarCheck, title: '预约核销', desc: '在线预约管理，一键核销入场' },
  { icon: BarChart3, title: '数据洞察', desc: '多维度经营报表，辅助决策分析' },
];

export default function Login() {
  const navigate = useNavigate();
  const { login } = useStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('admin');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    setTimeout(() => {
      const success = login(username.trim(), password, role);
      if (success) {
        navigate('/dashboard');
      } else {
        setError('用户名或密码错误，请重试');
      }
      setLoading(false);
    }, 500);
  };

  const RoleTab = ({ value, label }: { value: UserRole; label: string }) => {
    const isActive = role === value;
    return (
      <button
        type="button"
        onClick={() => setRole(value)}
        className={cn(
          'flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200',
          isActive
            ? 'bg-primary-500 text-gold-400 shadow-md'
            : 'text-gray-500 hover:text-primary-700 hover:bg-primary-50'
        )}
      >
        <span className="flex items-center justify-center gap-2">
          {value === 'admin' && <Shield className="w-4 h-4" />}
          {label}
        </span>
      </button>
    );
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden bg-gradient-to-br from-primary-700 via-primary-600 to-primary-800">
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-gold-400/10 blur-3xl" />
      <div className="absolute bottom-[-25%] right-[-15%] w-[600px] h-[600px] rounded-full bg-primary-400/20 blur-3xl" />
      <div className="absolute top-[30%] right-[20%] w-[200px] h-[200px] rounded-full bg-gold-300/5 blur-2xl animate-pulse-slow" />

      <div className="relative w-full max-w-6xl bg-white/5 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/10 overflow-hidden">
        <div className="grid md:grid-cols-2 min-h-[600px]">
          <div className="hidden md:flex flex-col justify-between p-10 bg-gradient-to-br from-primary-700/80 to-primary-800/80">
            <div>
              <div className="flex items-center gap-3 mb-10">
                <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-500 shadow-glow-gold">
                  <span className="text-primary-900 text-2xl font-bold">C</span>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">CueTime</h1>
                  <p className="text-gold-400 text-sm font-medium tracking-wide">台位管家</p>
                </div>
              </div>

              <h2 className="text-4xl font-bold text-white mb-4 leading-tight">
                欢迎来到
                <br />
                <span className="text-gold-400">智能场馆管理</span>
              </h2>
              <p className="text-primary-100/80 mb-10 text-lg leading-relaxed">
                专业的台球室、桌游馆一体化管理解决方案，让经营更高效，服务更贴心。
              </p>

              <div className="space-y-4">
                {features.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <div key={feature.title} className="flex items-start gap-4 group">
                      <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center group-hover:bg-gold-400/20 transition-colors">
                        <Icon className="w-5 h-5 text-gold-400" />
                      </div>
                      <div>
                        <h3 className="text-white font-semibold mb-1">{feature.title}</h3>
                        <p className="text-primary-100/70 text-sm">{feature.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 text-primary-100/60 text-sm">
              <CheckCircle2 className="w-4 h-4 text-gold-400" />
              <span>系统安全可靠，数据本地加密存储</span>
            </div>
          </div>

          <div className="flex items-center justify-center p-8 md:p-12">
            <div className="w-full max-w-md">
              <div className="md:hidden flex items-center justify-center gap-3 mb-8">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-gold-400 to-gold-500">
                  <span className="text-primary-900 text-xl font-bold">C</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">CueTime</h1>
                  <p className="text-gold-400 text-xs font-medium">台位管家</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">欢迎回来</h2>
                  <p className="text-gray-500">登录以继续管理系统</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="flex gap-2 p-1 bg-gray-100 rounded-xl mb-6">
                    <RoleTab value="admin" label="管理员" />
                    <RoleTab value="staff" label="前台员工" />
                  </div>

                  <div>
                    <label className="label-base">用户名</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="请输入用户名"
                        className={cn('input-base pl-11', error && 'border-red-400 focus:ring-red-400')}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label-base">密码</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="请输入密码"
                        className={cn('input-base pl-11', error && 'border-red-400 focus:ring-red-400')}
                        required
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 px-4 py-2.5 rounded-lg">
                      <Shield className="w-4 h-4 flex-shrink-0" />
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className={cn(
                      'btn-gold w-full py-3 text-base',
                      loading && 'opacity-70 cursor-not-allowed'
                    )}
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        登录中...
                      </span>
                    ) : (
                      '登 录'
                    )}
                  </button>
                </form>

                <div className="mt-6 pt-6 border-t border-gray-100">
                  <p className="text-center text-xs text-gray-400 mb-3">测试账号</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-400 mb-1">管理员</p>
                      <p className="text-sm font-mono text-gray-700">admin / admin</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-400 mb-1">前台员工</p>
                      <p className="text-sm font-mono text-gray-700">staff / staff</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
