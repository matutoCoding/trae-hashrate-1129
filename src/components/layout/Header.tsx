import { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Menu, Bell, ChevronDown, User, LogOut, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface HeaderProps {
  onMenuClick: () => void;
}

const breadcrumbMap: Record<string, string> = {
  '/': '仪表盘',
  '/courts': '球场管理',
  '/schedule': '排期日历',
  '/rules': '周期规则',
  '/bookings': '订场记录',
  '/promotions': '优惠配置',
  '/calculator': '优惠计算器',
  '/bills': '账单管理',
  '/matching': '拼场广场',
  '/my-bookings': '我的订场',
};

export function Header({ onMenuClick }: HeaderProps) {
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const currentBreadcrumb = breadcrumbMap[location.pathname] || '首页';

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-6 sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors md:hidden"
        >
          <Menu className="w-5 h-5 text-gray-600" />
        </button>

        <nav className="hidden md:flex items-center gap-2 text-sm">
          <Link to="/" className="text-gray-500 hover:text-gray-700 transition-colors">
            首页
          </Link>
          <ChevronDown className="w-4 h-4 text-gray-400 -rotate-90" />
          <span className="text-gray-900 font-medium">{currentBreadcrumb}</span>
        </nav>

        <h1 className="text-lg font-semibold text-gray-900 md:hidden">
          {currentBreadcrumb}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowUserMenu(false);
            }}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors relative"
          >
            <Bell className="w-5 h-5 text-gray-600" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 py-2 animate-fade-in-down">
              <div className="px-4 py-2 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900">通知</h3>
              </div>
              <div className="max-h-80 overflow-y-auto">
                <div className="px-4 py-3 hover:bg-gray-50 cursor-pointer">
                  <p className="text-sm text-gray-900 font-medium">新的订场请求</p>
                  <p className="text-xs text-gray-500 mt-1">您有一个新的订场请求待处理</p>
                  <p className="text-xs text-gray-400 mt-1">2分钟前</p>
                </div>
                <div className="px-4 py-3 hover:bg-gray-50 cursor-pointer">
                  <p className="text-sm text-gray-900 font-medium">订场确认提醒</p>
                  <p className="text-xs text-gray-500 mt-1">您的订场已确认，明天14:00开始</p>
                  <p className="text-xs text-gray-400 mt-1">1小时前</p>
                </div>
              </div>
              <div className="px-4 py-2 border-t border-gray-100">
                <button className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                  查看全部通知
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-primary-600" />
            </div>
            <span className="hidden md:block text-sm font-medium text-gray-700">管理员</span>
            <ChevronDown className={cn('w-4 h-4 text-gray-400 transition-transform', showUserMenu && 'rotate-180')} />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 animate-fade-in-down">
              <button className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                <User className="w-4 h-4" />
                个人信息
              </button>
              <button className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                <Settings className="w-4 h-4" />
                设置
              </button>
              <div className="border-t border-gray-100 my-1" />
              <button className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                <LogOut className="w-4 h-4" />
                退出登录
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
