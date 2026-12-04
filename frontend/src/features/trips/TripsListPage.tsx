import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, MapPin, Plus, Search } from 'lucide-react';
import { tripService } from '@/services/trip.service';
import { CreateTripModal } from './CreateTripModal';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateRange } from '@/lib/formatters';

export const TripsListPage = () => {
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { data: trips = [], isLoading, isError, refetch } = useQuery({ queryKey: ['trips'], queryFn: tripService.getMyTrips });
  const filtered = useMemo(() => trips.filter((trip) => `${trip.title} ${trip.destination}`.toLowerCase().includes(search.toLowerCase())).sort((a,b) => b.startDate.localeCompare(a.startDate)), [trips, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"><div><h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">My Trips</h1><p className="text-sm text-navy-500 mt-1">Plan and manage all of your travel together.</p></div><Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>New trip</Button></div>
      <div className="max-w-md"><Input aria-label="Search trips" placeholder="Search title or destination" value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="w-4 h-4" />} /></div>
      {isLoading ? <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{[1,2,3].map((i) => <div key={i} className="h-52 rounded-2xl bg-sand-100 animate-pulse" />)}</div>
        : isError ? <Card><div className="text-center py-8"><p className="text-sm text-rose-600 mb-3">Could not load trips.</p><Button variant="outline" onClick={() => refetch()}>Try again</Button></div></Card>
        : filtered.length === 0 ? <EmptyState icon={MapPin} title={search ? 'No matching trips' : 'No trips yet'} description={search ? 'Try a different title or destination.' : 'Create your first trip to get started.'} action={!search ? <Button onClick={() => setCreateOpen(true)}>Create trip</Button> : undefined} />
        : <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{filtered.map((trip) => <Card key={trip.id} hoverable className="p-5 cursor-pointer" onClick={() => navigate(`/trips/${trip.id}`)}><div className="flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider font-bold text-teal-700">Trip</span><CalendarDays className="w-4 h-4 text-navy-400" /></div><h2 className="mt-4 text-lg font-bold text-navy-900">{trip.title}</h2><p className="mt-1 text-sm text-navy-500 flex items-center gap-1.5"><MapPin className="w-4 h-4" />{trip.destination}</p><p className="mt-5 pt-4 border-t border-navy-100 text-xs font-semibold text-navy-700">{formatDateRange(trip.startDate, trip.endDate)}</p></Card>)}</div>}
      <CreateTripModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};
