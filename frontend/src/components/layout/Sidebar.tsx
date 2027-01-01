import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { notificationService } from '@/services/notification.service';
import {
  Bell,
  Compass,
  LayoutDashboard,
  MapPin,
  User,
  Shield,
  X,
  Plane,
} from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const { user } = useAuthStore();

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: notificationService.getUnreadCount,
    refetchInterval: 20000,
  });

  const navItems = [
    {
      label: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'My Trips',
      to: '/trips',
      icon: Compass,
    },
    {
      label: 'Notifications',
      to: '/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      label: 'Profile & UPI',
      to: '/profile',
      icon: User,
    },
  ];

  if (user?.role === 'ADMIN') {
    navItems.push({
      label: 'Admin Control',
      to: '/admin',
      icon: Shield,
    });
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-sand-100 border-r border-navy-200/80 flex flex-col transition-transform duration-200 ease-in-out lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between h-16 px-6 border-b border-navy-200/60">
          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shadow-sm">
              <Plane className="w-5 h-5 text-teal-100" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-navy-900 block">
                TripSync
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-teal-800 -mt-1 block">
                Every trip, in sync
              </span>
            </div>
          </NavLink>

          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-navy-500 hover:bg-sand-200"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold tracking-wider uppercase text-navy-400">
            Workspace
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150',
                    isActive
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-navy-700 hover:bg-sand-200/70 hover:text-navy-900'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={cn(
                          'text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center',
                          isActive ? 'bg-white text-teal-800' : 'bg-teal-600 text-white'
                        )}
                      >
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        <div className="p-4 m-3 rounded-xl bg-sand-200/60 border border-sand-300/80">
          <div className="flex items-center gap-2 mb-1">
            <MapPin className="w-4 h-4 text-teal-700" />
            <span className="text-xs font-bold text-navy-900">TripSync</span>
          </div>
          <p className="text-[11px] text-navy-600 leading-relaxed">
            Itineraries, group invites, UPI settlements, and real-time updates in one place.
          </p>
        </div>
      </aside>
    </>
  );
};
