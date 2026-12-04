import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { NotificationDropdown } from './NotificationDropdown';
import { Menu, LogOut, User as UserIcon, Shield } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { Badge } from '../ui/Badge';

export interface NavbarProps {
  onMenuClick: () => void;
}

export const Navbar = ({ onMenuClick }: NavbarProps) => {
  const { user, logout } = useAuthStore();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-sand-50/80 backdrop-blur-md border-b border-navy-100">
      <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-xl text-navy-600 hover:bg-sand-200/70 transition-colors"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-navy-500">
            <span>TripSync Workspace</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <NotificationDropdown />

          <div className="h-6 w-px bg-navy-200" />

          {/* User profile menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-sand-200/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            >
              <div className="w-8 h-8 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                {user?.fullName?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="hidden md:flex flex-col text-left">
                <span className="text-xs font-bold text-navy-900 leading-tight">
                  {user?.fullName || 'Traveler'}
                </span>
                <span className="text-[11px] text-navy-500 truncate max-w-[140px]">
                  {user?.email}
                </span>
              </div>
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-navy-100 shadow-lifted py-2 z-50 animate-scaleUp">
                <div className="px-4 py-2 border-b border-navy-100">
                  <p className="text-xs font-bold text-navy-900">{user?.fullName}</p>
                  <p className="text-[11px] text-navy-500 truncate">{user?.email}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Badge variant={user?.role === 'ADMIN' ? 'coral' : 'teal'} size="sm">
                      {user?.role}
                    </Badge>
                    <Badge variant={user?.status === 'ACTIVE' ? 'emerald' : 'rose'} size="sm">
                      {user?.status}
                    </Badge>
                  </div>
                </div>

                <div className="py-1">
                  <Link
                    to="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-navy-700 hover:bg-sand-50 transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-navy-400" />
                    <span>Profile & Password</span>
                  </Link>

                  {user?.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-coral-700 hover:bg-coral-50/50 transition-colors font-medium"
                    >
                      <Shield className="w-4 h-4 text-coral-600" />
                      <span>Admin Management</span>
                    </Link>
                  )}
                </div>

                <div className="border-t border-navy-100 pt-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors font-medium text-left"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
