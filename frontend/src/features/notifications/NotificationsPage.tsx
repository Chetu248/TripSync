import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  Bell,
  CheckCheck,
  Compass,
  MailOpen,
  Receipt,
} from 'lucide-react';
import { notificationService } from '@/services/notification.service';
import { NotificationType } from '@/types/notification.types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/formatters';
import { toast } from 'sonner';

function getIcon(type: NotificationType) {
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

export const NotificationsPage = () => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.getMyNotifications,
    refetchInterval: 20000,
  });

  const markReadMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (updated > 0) toast.success(`Marked ${updated} notifications as read.`);
    },
  });

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const handleOpen = (id: number, tripId: number, isRead: boolean, targetTab?: string | null) => {
    if (!isRead) {
      markReadMutation.mutate(id);
    }
    navigate(targetTab ? `/trips/${tripId}?tab=${encodeURIComponent(targetTab)}` : `/trips/${tripId}`);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">Notifications</h1>
          <p className="text-sm text-navy-500 mt-1">
            Stay on top of invites, shared expenses, and settlement confirmations.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<CheckCheck className="w-4 h-4" />}
            isLoading={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            Mark all as read ({unreadCount})
          </Button>
        )}
      </div>

      <div className="flex gap-1 rounded-xl bg-sand-100 p-1 w-fit border border-navy-100">
        {(['all', 'unread'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
              filter === tab
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-navy-500 hover:text-navy-800'
            }`}
          >
            {tab === 'unread' ? `Unread (${unreadCount})` : `All (${notifications.length})`}
          </button>
        ))}
      </div>

      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-sand-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Bell}
              title={filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
              description={
                filter === 'unread'
                  ? 'You have no unread notifications.'
                  : 'Updates about trip invitations, expenses, and settlements will appear here.'
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-navy-100">
            {visible.map((n) => {
              const Icon = getIcon(n.type);
              return (
                <div
                  key={n.id}
                  onClick={() => handleOpen(n.id, n.tripId, n.read, n.targetTab)}
                  className={`p-4 sm:p-5 flex items-start gap-3.5 cursor-pointer transition-colors hover:bg-sand-50 ${
                    !n.read ? 'bg-teal-50/40' : ''
                  }`}
                >
                  <div
                    className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                      !n.read ? 'bg-teal-100 text-teal-800' : 'bg-sand-200 text-navy-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-navy-900">{n.title}</p>
                      <span className="text-[11px] text-navy-400">
                        {formatDate(n.createdAt, 'MMM d, h:mm a')}
                      </span>
                    </div>
                    <p className="text-sm text-navy-600 mt-0.5 leading-relaxed">{n.message}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {n.tripTitle && (
                        <Badge variant="navy" size="sm">
                          {n.tripTitle}
                        </Badge>
                      )}
                      {!n.read && (
                        <Badge variant="teal" size="sm">
                          Unread
                        </Badge>
                      )}
                    </div>
                  </div>
                  {!n.read && (
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Mark as read"
                      onClick={(e) => {
                        e.stopPropagation();
                        markReadMutation.mutate(n.id);
                      }}
                    >
                      <CheckCheck className="w-4 h-4 text-teal-700" />
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
