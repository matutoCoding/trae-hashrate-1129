import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileTab } from './MobileTab';
import { cn } from '@/lib/utils';

export interface AppLayoutProps {
  children?: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex h-screen">
        <Sidebar
          isMobileOpen={isMobileMenuOpen}
          onMobileClose={() => setIsMobileMenuOpen(false)}
        />

        <div className="flex flex-col flex-1 min-w-0">
          <Header onMenuClick={() => setIsMobileMenuOpen(true)} />

          <main
            className={cn(
              'flex-1 overflow-y-auto',
              'md:pb-0 pb-20'
            )}
          >
            <div className="p-4 md:p-6">
              {children || <Outlet />}
            </div>
          </main>
        </div>
      </div>

      <MobileTab />
    </div>
  );
}

export default AppLayout;
