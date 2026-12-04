import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Compass, MapPin, Plus, Users } from 'lucide-react';
import { tripService } from '@/services/trip.service';
import { useAuthStore } from '@/store/authStore';
import { CreateTripModal } from '@/features/trips/CreateTripModal';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateRange } from '@/lib/formatters';

export const DashboardPage = () => {
  const [createOpen, setCreateOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { data: trips = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['trips'],
    queryFn: tripService.getMyTrips,
  });

  const upcoming = trips.filter((trip) => trip.endDate >= new Date().toISOString().slice(0, 10));
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-700">{greeting}</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">{user?.fullName || 'Traveler'}</h1>
          <p className="text-sm text-navy-500 mt-1">Here is what is happening with your trips.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>Plan a trip</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5"><div className="flex items-center gap-3"><div className="p-2.5 rounded-xl bg-teal-50 text-teal-700"><Compass className="w-5 h-5" /></div><div><p className="text-xs text-navy-500">All trips</p><p className="text-2xl font-extrabold text-navy-900">{trips.length}</p></div></div></Card>
        <Card className="p-5"><div className="flex items-center gap-3"><div className="p-2.5 rounded-xl bg-coral-50 text-coral-700"><CalendarDays className="w-5 h-5" /></div><div><p className="text-xs text-navy-500">Upcoming</p><p className="text-2xl font-extrabold text-navy-900">{upcoming.length}</p></div></div></Card>
        <Card className="p-5"><div className="flex items-center gap-3"><div className="p-2.5 rounded-xl bg-sand-200 text-navy-700"><Users className="w-5 h-5" /></div><div><p className="text-xs text-navy-500">Next destination</p><p className="text-sm font-bold text-navy-900 truncate max-w-40">{upcoming[0]?.destination || 'No trips yet'}</p></div></div></Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-5"><div><h2 className="text-lg font-bold text-navy-900">Upcoming trips</h2><p className="text-xs text-navy-500">Trips you are planning or currently taking</p></div><Button variant="ghost" size="sm" onClick={() => navigate('/trips')}>View all</Button></div>
        {isLoading ? <div className="grid sm:grid-cols-2 gap-3">{[1,2].map((i) => <div key={i} className="h-32 rounded-xl bg-sand-100 animate-pulse" />)}</div>
          : isError ? <div className="text-center py-8"><p className="text-sm text-rose-600 mb-3">Could not load your trips.</p><Button variant="outline" onClick={() => refetch()}>Try again</Button></div>
          : upcoming.length === 0 ? <EmptyState icon={Compass} title="No upcoming trips" description="Create a trip to start planning your itinerary." action={<Button onClick={() => setCreateOpen(true)}>Create trip</Button>} />
          : <div className="grid sm:grid-cols-2 gap-3">{upcoming.slice(0, 4).map((trip) => <button key={trip.id} onClick={() => navigate(`/trips/${trip.id}`)} className="text-left rounded-xl border border-navy-100 p-4 hover:border-teal-300 hover:bg-teal-50/20 transition-colors"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-navy-900">{trip.title}</h3><p className="text-xs text-navy-500 mt-1 flex items-center gap-1"><MapPin className="w-3 h-3" />{trip.destination}</p></div><CalendarDays className="w-4 h-4 text-teal-700" /></div><p className="mt-4 text-xs font-semibold text-navy-700">{formatDateRange(trip.startDate, trip.endDate)}</p></button>)}</div>}
      </Card>
      <CreateTripModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};
