import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, MapPin, Plus, Search } from 'lucide-react';
import { tripService } from '@/services/trip.service';
import { CreateTripModal } from './CreateTripModal';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateRange } from '@/lib/formatters';

function getTripStatus(startDate: string, endDate: string): { label: string; variant: 'teal' | 'coral' | 'navy' } {
  const today = new Date().toISOString().slice(0, 10);
  if (endDate < today) return { label: 'Completed', variant: 'navy' };
  if (startDate <= today && endDate >= today) return { label: 'Active', variant: 'coral' };
  return { label: 'Upcoming', variant: 'teal' };
}

export const TripsListPage = () => {
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const { data: trips = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['trips'],
    queryFn: tripService.getMyTrips,
  });

  const filtered = useMemo(
    () =>
      trips
        .filter((trip) =>
          `${trip.title} ${trip.destination}`.toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [trips, search]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">My Trips</h1>
          <p className="text-sm text-navy-500 mt-1">
            Plan itineraries, invite collaborators, and track shared expenses.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
          New trip
        </Button>
      </div>

      <div className="max-w-md">
        <Input
          aria-label="Search trips"
          placeholder="Search title or destination"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
        />
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 rounded-2xl bg-sand-100 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card>
          <div className="text-center py-8">
            <p className="text-sm text-rose-600 mb-3">Could not load trips.</p>
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={search ? 'No matching trips' : 'No trips yet'}
          description={
            search
              ? 'Try a different title or destination.'
              : 'Create your first trip to get started.'
          }
          action={!search ? <Button onClick={() => setCreateOpen(true)}>Create trip</Button> : undefined}
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((trip) => {
            const status = getTripStatus(trip.startDate, trip.endDate);
            return (
              <Card
                key={trip.id}
                hoverable
                className="p-5 cursor-pointer flex flex-col justify-between"
                onClick={() => navigate(`/trips/${trip.id}`)}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={status.variant} size="sm">
                      {status.label}
                    </Badge>
                    <CalendarDays className="w-4 h-4 text-navy-400" />
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold text-navy-900">{trip.title}</h2>
                  <p className="mt-1 text-sm text-navy-500 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-teal-700 shrink-0" />
                    <span className="truncate">{trip.destination}</span>
                  </p>
                  {trip.description && (
                    <p className="mt-2 text-xs text-navy-500 line-clamp-2">{trip.description}</p>
                  )}
                </div>
                <p className="mt-5 pt-4 border-t border-navy-100 text-xs font-semibold text-navy-700">
                  {formatDateRange(trip.startDate, trip.endDate)}
                </p>
              </Card>
            );
          })}
        </div>
      )}

      <CreateTripModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};
