import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '@/services/notification.service';
import { NotificationType } from '@/types/notification.types';
import { ArrowRightLeft, Bell, CheckCheck, Compass, MailOpen, Receipt } from 'lucide-react';
import { formatDate } from '@/lib/formatters';
import { useNavigate } from 'react-router-dom';

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'INVITATION_RECEIVED':
    case 'INVITATION_ACCEPTED':
    case 'INVITATION_REJECTED':
      return MailOpen;
    case 'EXPENSE_ADDED':
    case 'EXPENSE_UPDATED':
      return Receipt;
    case 'SETTLEMENT_REQUESTED':
    case 'SETTLEMENT_CONFIRMED':
    case 'SETTLEMENT_DISPUTED':
    case 'SETTLEMENT_CANCELLED':
    case 'PAYMENT_REMINDER':
      return ArrowRightLeft;
    default:
      return Compass;
  }
}

export const NotificationDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.getMyNotifications,
    refetchInterval: 20000,
  });

  const markReadMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (
    notificationId: number,
    tripId?: number,
    isRead?: boolean,
    targetTab?: string | null
  ) => {
    if (!isRead) {
      markReadMutation.mutate(notificationId);
    }
    if (tripId) {
      setIsOpen(false);
      navigate(
        targetTab
          ? `/trips/${tripId}?tab=${encodeURIComponent(targetTab)}`
          : `/trips/${tripId}`
      );
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-navy-600 hover:text-navy-900 hover:bg-sand-200/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white ring-2 ring-white animate-scaleUp">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-navy-100 shadow-lifted py-2 z-50 animate-scaleUp">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-navy-100">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-navy-900">Notifications</h4>
              {unreadCount > 0 && (
                <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full font-semibold">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllMutation.mutate()}
                disabled={markAllMutation.isPending}
                className="text-[11px] font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-navy-50 scrollbar-thin">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-navy-400">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs font-medium">No notifications yet</p>
              </div>
            ) : (
              notifications.slice(0, 12).map((n) => {
                const Icon = getNotificationIcon(n.type);
                return (
                  <div
                    key={n.id}
                    onClick={() =>
                      handleNotificationClick(n.id, n.tripId, n.read, n.targetTab)
                    }
                    className={`p-3.5 hover:bg-sand-50 transition-colors cursor-pointer flex items-start gap-3 ${
                      !n.read ? 'bg-teal-50/40' : ''
                    }`}
                  >
                    <div
                      className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                        !n.read ? 'bg-teal-100 text-teal-800' : 'bg-sand-200 text-navy-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-navy-900 truncate">{n.title}</p>
                        <span className="text-[10px] text-navy-400 shrink-0">
                          {formatDate(n.createdAt, 'MMM d, h:mm a')}
                        </span>
                      </div>
                      <p className="text-xs text-navy-600 line-clamp-2 mt-0.5 leading-relaxed">
                        {n.message}
                      </p>
                      {n.tripTitle && (
                        <p className="text-[10px] font-semibold text-teal-700 mt-1 truncate">
                          {n.tripTitle}
                        </p>
                      )}
                    </div>
                    {!n.read && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markReadMutation.mutate(n.id);
                        }}
                        title="Mark as read"
                        className="text-navy-400 hover:text-teal-600 p-1 shrink-0"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-navy-100 pt-2 px-4 text-center">
            <button
              onClick={() => {
                setIsOpen(false);
                navigate('/notifications');
              }}
              className="text-xs font-bold text-teal-700 hover:text-teal-800 py-1"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
