import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarDays,
  FileText,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  Upload,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { tripService } from '@/services/trip.service';
import { itineraryService } from '@/services/itinerary.service';
import { expenseService } from '@/services/expense.service';
import { documentService } from '@/services/document.service';
import { useAuthStore } from '@/store/authStore';
import { ActivityResponse } from '@/types/itinerary.types';
import { EditTripModal } from './EditTripModal';
import { TripMembersModal } from './TripMembersModal';
import { AddItineraryModal } from '@/features/itinerary/AddItineraryModal';
import { AddActivityModal } from '@/features/itinerary/AddActivityModal';
import { AddExpenseModal } from '@/features/expenses/AddExpenseModal';
import { AddSettlementModal } from '@/features/expenses/AddSettlementModal';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import {
  formatCurrency,
  formatDate,
  formatDateRange,
  formatFileSize,
  formatTime,
} from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

export const TripDetailPage = () => {
  const { tripId } = useParams();
  const id = Number(tripId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<'itinerary' | 'expenses' | 'documents'>('itinerary');
  const [editOpen, setEditOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [itineraryOpen, setItineraryOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [activityModal, setActivityModal] = useState<{
    itineraryId: number;
    activity?: ActivityResponse | null;
  } | null>(null);
  const [deleteItineraryId, setDeleteItineraryId] = useState<number | null>(null);
  const [deleteActivityTarget, setDeleteActivityTarget] = useState<{
    itineraryId: number;
    activityId: number;
  } | null>(null);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [settlementOpen, setSettlementOpen] = useState(false);

  const tripQuery = useQuery({
    queryKey: ['trip', id],
    queryFn: () => tripService.getTripById(id),
    enabled: Number.isFinite(id),
  });
  const membersQuery = useQuery({
    queryKey: ['trip-members', id],
    queryFn: () => tripService.getMembers(id),
    enabled: Number.isFinite(id),
  });
  const itinerariesQuery = useQuery({
    queryKey: ['itineraries', id],
    queryFn: () => itineraryService.getItineraries(id),
    enabled: Number.isFinite(id),
  });
  const balancesQuery = useQuery({
    queryKey: ['balances', id],
    queryFn: () => expenseService.getBalances(id),
    enabled: tab === 'expenses' && Number.isFinite(id),
  });
  const documentsQuery = useQuery({
    queryKey: ['documents', id],
    queryFn: () => documentService.list(id),
    enabled: tab === 'documents' && Number.isFinite(id),
  });

  const members = membersQuery.data || [];
  const currentMember = members.find(
    (m) => m.email.toLowerCase() === user?.email?.toLowerCase()
  );

  useEffect(() => {
    if (currentMember && (!user?.id || user.id === 0)) {
      updateUser({ id: currentMember.userId, fullName: currentMember.fullName });
    }
  }, [currentMember, user?.id, updateUser]);

  const effectiveUserId = currentMember?.userId ?? (user?.id && user.id > 0 ? user.id : undefined);

  const deleteMutation = useMutation({
    mutationFn: () => tripService.deleteTrip(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      toast.success('Trip deleted.');
      navigate('/trips', { replace: true });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const deleteItineraryMutation = useMutation({
    mutationFn: (itineraryId: number) => itineraryService.deleteItinerary(id, itineraryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itineraries', id] });
      toast.success('Itinerary day deleted.');
      setDeleteItineraryId(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const deleteActivityMutation = useMutation({
    mutationFn: ({ itineraryId, activityId }: { itineraryId: number; activityId: number }) =>
      itineraryService.deleteActivity(id, itineraryId, activityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itineraries', id] });
      toast.success('Activity deleted.');
      setDeleteActivityTarget(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => documentService.upload(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents', id] });
      toast.success('Document uploaded.');
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: (documentId: number) => documentService.delete(id, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents', id] });
      toast.success('Document deleted.');
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (!tripQuery.data) {
    return tripQuery.isError ? (
      <Card>
        <ErrorAlert message={extractErrorMessage(tripQuery.error)} />
        <Button variant="outline" className="mt-4" onClick={() => tripQuery.refetch()}>
          Try again
        </Button>
      </Card>
    ) : (
      <div className="h-64 rounded-2xl bg-sand-100 animate-pulse" />
    );
  }

  const trip = tripQuery.data;
  const isOwner =
    currentMember?.role === 'OWNER' ||
    (effectiveUserId !== undefined && trip.ownerId === effectiveUserId);
  const canEdit = isOwner || currentMember?.role === 'EDITOR';

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/trips')}
        className="inline-flex items-center gap-2 text-sm font-semibold text-navy-600 hover:text-navy-900"
      >
        <ArrowLeft className="w-4 h-4" />
        All trips
      </button>

      <Card className="p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Trip overview
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-navy-900">
              {trip.title}
            </h1>
            <p className="mt-2 text-sm text-navy-600">{trip.destination}</p>
            <p className="mt-3 text-sm font-semibold text-navy-700 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-teal-700" />
              {formatDateRange(trip.startDate, trip.endDate)}
            </p>
            {trip.description && (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-navy-600">
                {trip.description}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<UserPlus className="w-4 h-4" />}
              onClick={() => setMembersOpen(true)}
            >
              Members ({members.length})
            </Button>
            {canEdit && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Pencil className="w-4 h-4" />}
                onClick={() => setEditOpen(true)}
              >
                Edit
              </Button>
            )}
            {isOwner && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="w-4 h-4" />}
                onClick={() => setDeleteOpen(true)}
              >
                Delete
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="flex gap-1 rounded-xl bg-sand-100 p-1 w-fit">
        {(['itinerary', 'expenses', 'documents'] as const).map((name) => (
          <button
            key={name}
            onClick={() => setTab(name)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize ${
              tab === name
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-navy-500 hover:text-navy-800'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {tab === 'itinerary' && (
        <Card>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Itinerary</h2>
              <p className="text-xs text-navy-500">Daily plans and activities</p>
            </div>
            {canEdit && (
              <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setItineraryOpen(true)}>
                Add day
              </Button>
            )}
          </div>

          {itinerariesQuery.isLoading ? (
            <div className="h-32 rounded-xl bg-sand-100 animate-pulse" />
          ) : itinerariesQuery.data?.length ? (
            <div className="space-y-4">
              {itinerariesQuery.data.map((day) => (
                <div key={day.id} className="rounded-xl border border-navy-100 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-navy-900">
                        {formatDate(day.date, 'EEEE, MMM d')}
                      </h3>
                      <span className="text-xs text-navy-400">
                        {day.activities?.length || 0} activities
                      </span>
                    </div>
                    {canEdit && (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Plus className="w-3.5 h-3.5" />}
                          onClick={() => setActivityModal({ itineraryId: day.id, activity: null })}
                        >
                          Add activity
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete itinerary day"
                          onClick={() => setDeleteItineraryId(day.id)}
                        >
                          <Trash2 className="w-4 h-4 text-rose-600" />
                        </Button>
                      </div>
                    )}
                  </div>
                  {day.notes && <p className="mt-2 text-sm text-navy-600">{day.notes}</p>}
                  <div className="mt-3 space-y-2">
                    {day.activities?.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start justify-between gap-3 rounded-lg bg-sand-50 p-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="text-xs font-bold text-teal-700 w-28 shrink-0">
                            {formatTime(activity.startTime)} - {formatTime(activity.endTime)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-navy-900">{activity.title}</p>
                            {activity.location && (
                              <p className="text-xs text-navy-500">{activity.location}</p>
                            )}
                            {activity.description && (
                              <p className="text-xs text-navy-600 mt-1">{activity.description}</p>
                            )}
                            {activity.estimatedCost !== undefined && activity.estimatedCost !== null && (
                              <p className="text-xs font-semibold text-teal-700 mt-1">
                                Est. {formatCurrency(activity.estimatedCost)}
                              </p>
                            )}
                          </div>
                        </div>
                        {canEdit && (
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="Edit activity"
                              onClick={() =>
                                setActivityModal({ itineraryId: day.id, activity })
                              }
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="Delete activity"
                              onClick={() =>
                                setDeleteActivityTarget({
                                  itineraryId: day.id,
                                  activityId: activity.id,
                                })
                              }
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="No itinerary yet"
              description="Add the first day of your trip plan."
              action={
                canEdit ? (
                  <Button onClick={() => setItineraryOpen(true)}>Add day</Button>
                ) : undefined
              }
            />
          )}
        </Card>
      )}

      {tab === 'expenses' && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Shared balances</h2>
              <p className="text-xs text-navy-500">Balances calculated by the backend</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canEdit && (
                <Button
                  size="sm"
                  leftIcon={<Receipt className="w-4 h-4" />}
                  onClick={() => setExpenseOpen(true)}
                >
                  Add expense
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                leftIcon={<ArrowRightLeft className="w-4 h-4" />}
                onClick={() => setSettlementOpen(true)}
              >
                Record settlement
              </Button>
            </div>
          </div>
          {balancesQuery.isLoading ? (
            <div className="h-32 rounded-xl bg-sand-100 animate-pulse" />
          ) : balancesQuery.data?.length ? (
            <div className="divide-y divide-navy-100">
              {balancesQuery.data.map((balance) => (
                <div key={balance.userId} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-navy-900">{balance.fullName}</p>
                    <p className="text-xs text-navy-500">
                      Paid {formatCurrency(balance.totalPaid)} · Share{' '}
                      {formatCurrency(balance.totalShare)}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-extrabold ${
                      balance.netBalance >= 0 ? 'text-teal-700' : 'text-rose-600'
                    }`}
                  >
                    {formatCurrency(balance.netBalance)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No balances"
              description="Record an expense to start tracking shared balances."
              action={
                canEdit ? (
                  <Button onClick={() => setExpenseOpen(true)}>Add expense</Button>
                ) : undefined
              }
            />
          )}
        </Card>
      )}

      {tab === 'documents' && (
        <Card>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Trip documents</h2>
              <p className="text-xs text-navy-500">Files shared with trip members</p>
            </div>
            {canEdit && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadMutation.mutate(file);
                    e.currentTarget.value = '';
                  }}
                />
                <Button
                  size="sm"
                  leftIcon={<Upload className="w-4 h-4" />}
                  isLoading={uploadMutation.isPending}
                  onClick={() => fileRef.current?.click()}
                >
                  Upload
                </Button>
              </>
            )}
          </div>
          {uploadMutation.isError && (
            <ErrorAlert
              message={extractErrorMessage(uploadMutation.error)}
              className="mb-4"
            />
          )}
          {documentsQuery.isLoading ? (
            <div className="h-32 rounded-xl bg-sand-100 animate-pulse" />
          ) : documentsQuery.data?.length ? (
            <div className="divide-y divide-navy-100">
              {documentsQuery.data.map((document) => (
                <div key={document.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    onClick={() =>
                      documentService.download(id, document.id, document.originalFileName)
                    }
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <div className="p-2 rounded-lg bg-sand-100 text-navy-600">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-navy-900 truncate">
                        {document.originalFileName}
                      </p>
                      <p className="text-xs text-navy-500">
                        {formatFileSize(document.fileSize)} · {formatDate(document.createdAt)}
                      </p>
                    </div>
                  </button>
                  {canEdit && (
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Trash2 className="w-4 h-4" />}
                      onClick={() => deleteDocumentMutation.mutate(document.id)}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No documents"
              description="Upload the first document for this trip."
            />
          )}
        </Card>
      )}

      <EditTripModal isOpen={editOpen} onClose={() => setEditOpen(false)} trip={trip} />
      <TripMembersModal
        isOpen={membersOpen}
        onClose={() => setMembersOpen(false)}
        trip={trip}
        currentUserId={effectiveUserId}
        isOwner={isOwner}
      />
      <AddItineraryModal
        isOpen={itineraryOpen}
        onClose={() => setItineraryOpen(false)}
        tripId={id}
        defaultDate={trip.startDate}
      />
      {activityModal && (
        <AddActivityModal
          isOpen={Boolean(activityModal)}
          onClose={() => setActivityModal(null)}
          tripId={id}
          itineraryId={activityModal.itineraryId}
          activity={activityModal.activity}
        />
      )}
      <AddExpenseModal
        isOpen={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        tripId={id}
        members={members}
      />
      <AddSettlementModal
        isOpen={settlementOpen}
        onClose={() => setSettlementOpen(false)}
        tripId={id}
        members={members}
        currentUserId={effectiveUserId}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete trip"
        message="This permanently deletes the trip and its related data."
        confirmText="Delete trip"
        isLoading={deleteMutation.isPending}
      />
      <ConfirmDialog
        isOpen={deleteItineraryId !== null}
        onClose={() => setDeleteItineraryId(null)}
        onConfirm={() =>
          deleteItineraryId !== null && deleteItineraryMutation.mutate(deleteItineraryId)
        }
        title="Delete itinerary day"
        message="This removes the day and all of its scheduled activities."
        confirmText="Delete day"
        isLoading={deleteItineraryMutation.isPending}
      />
      <ConfirmDialog
        isOpen={deleteActivityTarget !== null}
        onClose={() => setDeleteActivityTarget(null)}
        onConfirm={() =>
          deleteActivityTarget && deleteActivityMutation.mutate(deleteActivityTarget)
        }
        title="Delete activity"
        message="This removes the activity from the itinerary."
        confirmText="Delete activity"
        isLoading={deleteActivityMutation.isPending}
      />
    </div>
  );
};
