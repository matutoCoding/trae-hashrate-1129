import { NavLink, useLocation } from 'react-router-dom';
import { Home, Calendar, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TabItem {
  path: string;
  label: string;
  icon: React.ReactNode;
}

const tabItems: TabItem[] = [
  { path: '/', label: '首页', icon: <Home className="w-5 h-5" /> },
  { path: '/schedule', label: '排期', icon: <Calendar className="w-5 h-5" /> },
  { path: '/my-bookings', label: '我的', icon: <User className="w-5 h-5" /> },
];

export function MobileTab() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-200 md:hidden z-30">
      <div className="flex items-center justify-around h-full px-4">
        {tabItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-1 px-4 rounded-lg transition-colors',
                isActive ? 'text-primary-600' : 'text-gray-500'
              )}
            >
              <span className={cn('transition-transform', isActive && 'scale-110')}>
                {item.icon}
              </span>
              <span className="text-xs font-medium">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export default MobileTab;
