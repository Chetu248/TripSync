import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Compass,
  MapPin,
  Plus,
  Smartphone,
} from 'lucide-react';
import { tripService } from '@/services/trip.service';
import { notificationService } from '@/services/notification.service';
import { useAuthStore } from '@/store/authStore';
import { CreateTripModal } from '@/features/trips/CreateTripModal';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate, formatDateRange } from '@/lib/formatters';

function getTripBadge(startDate: string, endDate: string): { label: string; variant: 'teal' | 'coral' | 'navy' } {
  const today = new Date().toISOString().slice(0, 10);
  if (endDate < today) return { label: 'Completed', variant: 'navy' };
  if (startDate <= today && endDate >= today) return { label: 'Active', variant: 'coral' };
  return { label: 'Upcoming', variant: 'teal' };
}

export const DashboardPage = () => {
  const [createOpen, setCreateOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data: trips = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['trips'],
    queryFn: tripService.getMyTrips,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.getMyNotifications,
  });

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = trips.filter((trip) => trip.endDate >= today);
  const unreadNotifications = notifications.filter((n) => !n.read);
  const greeting =
    new Date().getHours() < 12
      ? 'Good morning'
      : new Date().getHours() < 18
      ? 'Good afternoon'
      : 'Good evening';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">{greeting}</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-0.5">
            {user?.fullName || 'Traveler'}
          </h1>
          <p className="text-sm text-navy-500 mt-1">
            Overview of your trips, upcoming plans, and recent updates.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
          Plan a trip
        </Button>
      </div>

      {/* UPI setup nudge (real data check) */}
      {user && !user.upiId && (
        <div className="rounded-2xl border border-coral-200 bg-coral-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-coral-100 text-coral-700 shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-navy-900">Add your UPI ID for faster settlements</p>
              <p className="text-xs text-navy-600">
                Let trip members pay you directly using UPI deep links when settling expenses.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/profile')}
            className="shrink-0 bg-white"
          >
            Set up UPI
          </Button>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-navy-500">All trips</p>
              <p className="text-2xl font-extrabold text-navy-900">{trips.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-coral-50 text-coral-700">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-navy-500">Upcoming &amp; active</p>
              <p className="text-2xl font-extrabold text-navy-900">{upcoming.length}</p>
            </div>
          </div>
        </Card>
        <Card
          className="p-5 cursor-pointer hover:border-teal-300 transition-colors"
          onClick={() => navigate('/notifications')}
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sand-200 text-navy-700">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-navy-500">Unread notifications</p>
              <p className="text-2xl font-extrabold text-navy-900">{unreadNotifications.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Main 2-column content */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-extrabold text-navy-900">Upcoming trips</h2>
              <p className="text-xs text-navy-500">Trips you are planning or currently taking</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => navigate('/trips')}
            >
              View all
            </Button>
          </div>

          {isLoading ? (
            <div className="grid sm:grid-cols-2 gap-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-36 rounded-xl bg-sand-100 animate-pulse" />
              ))}
            </div>
          ) : isError ? (
            <div className="text-center py-8">
              <p className="text-sm text-rose-600 mb-3">Could not load your trips.</p>
              <Button variant="outline" onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          ) : upcoming.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No upcoming trips"
              description="Create a trip to start planning your itinerary and splitting expenses."
              action={<Button onClick={() => setCreateOpen(true)}>Create trip</Button>}
            />
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {upcoming.slice(0, 4).map((trip) => {
                const status = getTripBadge(trip.startDate, trip.endDate);
                return (
                  <button
                    key={trip.id}
                    onClick={() => navigate(`/trips/${trip.id}`)}
                    className="text-left rounded-2xl border border-navy-100 p-4 hover:border-teal-300 hover:bg-teal-50/20 hover:shadow-subtle transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant={status.variant} size="sm">
                        {status.label}
                      </Badge>
                      <CalendarDays className="w-4 h-4 text-teal-700 shrink-0" />
                    </div>
                    <h3 className="font-extrabold text-navy-900 mt-3 truncate">{trip.title}</h3>
                    <p className="text-xs text-navy-500 mt-1 flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {trip.destination}
                    </p>
                    <p className="mt-4 pt-3 border-t border-navy-100 text-xs font-semibold text-navy-700">
                      {formatDateRange(trip.startDate, trip.endDate)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recent Activity / Notifications */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold text-navy-900">Recent updates</h2>
              <p className="text-xs text-navy-500">Latest trip &amp; payment alerts</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/notifications')}>
              All
            </Button>
          </div>

          {notifications.length === 0 ? (
            <div className="py-10 text-center text-navy-400">
              <Bell className="w-7 h-7 mx-auto mb-2 opacity-30" />
              <p className="text-xs">No recent updates yet</p>
            </div>
          ) : (
            <div className="divide-y divide-navy-100">
              {notifications.slice(0, 5).map((n) => (
                <button
                  key={n.id}
                  onClick={() =>
                    navigate(
                      n.targetTab
                        ? `/trips/${n.tripId}?tab=${encodeURIComponent(n.targetTab)}`
                        : `/trips/${n.tripId}`
                    )
                  }
                  className="w-full text-left py-3 hover:bg-sand-50 rounded-lg px-1.5 -mx-1.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-navy-900 truncate">{n.title}</p>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-teal-600 shrink-0" />}
                  </div>
                  <p className="text-xs text-navy-600 line-clamp-2 mt-0.5">{n.message}</p>
                  <p className="text-[10px] text-navy-400 mt-1">
                    {formatDate(n.createdAt, 'MMM d, h:mm a')}
                  </p>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      <CreateTripModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};
