import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LogIn,
  MailOpen,
  Plane,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { invitationService } from '@/services/invitation.service';
import { useAuthStore } from '@/store/authStore';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { formatDate } from '@/lib/formatters';
import { toast } from 'sonner';

export const InvitationAcceptPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuthStore();

  const tokenFromUrl = searchParams.get('token') || '';
  const tripIdFromUrl = searchParams.get('tripId') || '';

  const [token, setToken] = useState(tokenFromUrl);
  const [tripId, setTripId] = useState(tripIdFromUrl);
  const [formError, setFormError] = useState<string | null>(null);

  const previewQuery = useQuery({
    queryKey: ['invitation-preview', tokenFromUrl],
    queryFn: () => invitationService.previewInvitation(tokenFromUrl),
    enabled: Boolean(tokenFromUrl),
    retry: false,
  });

  useEffect(() => {
    if (previewQuery.data?.tripId && !tripId) {
      setTripId(String(previewQuery.data.tripId));
    }
  }, [previewQuery.data, tripId]);

  const effectiveTripId = Number(tripId || previewQuery.data?.tripId || 0);
  const currentUrl = `/invitations/accept${tokenFromUrl ? `?tripId=${effectiveTripId || tripIdFromUrl}&token=${encodeURIComponent(tokenFromUrl)}` : ''}`;

  const acceptMutation = useMutation({
    mutationFn: () => invitationService.acceptInvitation(effectiveTripId, token.trim()),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Invitation accepted! Welcome to the trip.');
      navigate(`/trips/${data.tripId}`, { replace: true });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => invitationService.rejectInvitation(effectiveTripId, token.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Invitation declined.');
      navigate('/trips', { replace: true });
    },
  });

  const validateAndRun = (action: 'accept' | 'reject') => {
    if (!Number.isInteger(effectiveTripId) || effectiveTripId <= 0) {
      setFormError('A valid Trip ID is required.');
      return;
    }
    if (!token.trim()) {
      setFormError('Invitation token is required.');
      return;
    }
    setFormError(null);
    if (action === 'accept') {
      acceptMutation.mutate();
    } else {
      rejectMutation.mutate();
    }
  };

  const apiError = acceptMutation.error || rejectMutation.error;
  const preview = previewQuery.data;

  const content = (
    <div className="max-w-lg mx-auto py-8 px-4">
      {!isAuthenticated && (
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 text-teal-800 font-extrabold text-xl">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center">
              <Plane className="w-5 h-5" />
            </div>
            <span>TripSync</span>
          </div>
        </div>
      )}

      <Card className="p-6 sm:p-8 shadow-lifted">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <MailOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-navy-900">Trip Invitation</h1>
            <p className="text-xs text-navy-500">
              Review and respond to your invitation securely.
            </p>
          </div>
        </div>

        {previewQuery.isLoading && tokenFromUrl && (
          <div className="space-y-3 py-6">
            <div className="h-5 bg-sand-100 rounded-lg animate-pulse w-3/4" />
            <div className="h-20 bg-sand-100 rounded-xl animate-pulse" />
          </div>
        )}

        {previewQuery.isError && (
          <ErrorAlert
            message={extractErrorMessage(previewQuery.error)}
            className="mb-4"
          />
        )}

        {(formError || apiError) && (
          <ErrorAlert
            message={formError || extractErrorMessage(apiError)}
            onDismiss={() => {
              setFormError(null);
              acceptMutation.reset();
              rejectMutation.reset();
            }}
            className="mb-4"
          />
        )}

        {preview && (
          <div className="rounded-xl bg-sand-50 border border-navy-100 p-4 mb-5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  You&apos;re invited to
                </p>
                <h2 className="text-lg font-extrabold text-navy-900 mt-0.5">
                  {preview.tripTitle}
                </h2>
              </div>
              <Badge variant={preview.actionable ? 'teal' : 'rose'} size="sm">
                {preview.expired && preview.status === 'PENDING' ? 'EXPIRED' : preview.status}
              </Badge>
            </div>
            <p className="text-sm text-navy-600">
              Invited by <span className="font-semibold text-navy-900">{preview.inviterName}</span> as{' '}
              <span className="font-semibold text-navy-900">{preview.proposedRole}</span>.
            </p>
            {preview.inviteeEmailMasked && (
              <p className="text-xs text-navy-500">
                Sent to: <span className="font-medium text-navy-700">{preview.inviteeEmailMasked}</span>
              </p>
            )}
            <p className="text-xs text-navy-500 flex items-center gap-1.5 pt-1">
              <Clock className="w-3.5 h-3.5" />
              Expires {formatDate(preview.expiresAt, 'MMM d, yyyy h:mm a')}
            </p>

            {!preview.actionable && (
              <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-rose-600">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {preview.expired
                    ? 'This invitation has expired. Ask the trip owner to resend a new invite.'
                    : `This invitation is already ${preview.status.toLowerCase()}.`}
                </span>
              </div>
            )}
          </div>
        )}

        {!isAuthenticated ? (
          <div className="space-y-4">
            <p className="text-sm text-navy-600 leading-relaxed">
              Sign in or create an account with the invited email address to accept this trip
              invitation.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to={`/login?next=${encodeURIComponent(currentUrl)}`}
                className="flex-1"
              >
                <Button variant="primary" className="w-full" leftIcon={<LogIn className="w-4 h-4" />}>
                  Sign in to accept
                </Button>
              </Link>
              <Link
                to={`/register?next=${encodeURIComponent(currentUrl)}`}
                className="flex-1"
              >
                <Button variant="outline" className="w-full" leftIcon={<UserPlus className="w-4 h-4" />}>
                  Create account
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {!tokenFromUrl && (
              <>
                <Input
                  label="Trip ID"
                  type="number"
                  placeholder="e.g., 1"
                  value={tripId}
                  onChange={(e) => setTripId(e.target.value)}
                  required
                />
                <Input
                  label="Invitation Token"
                  placeholder="Paste token from invitation email"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                />
              </>
            )}

            {user?.email && (
              <p className="text-xs text-navy-500">
                Signed in as <span className="font-semibold text-navy-800">{user.email}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-navy-100">
              <Button
                variant="outline"
                leftIcon={<XCircle className="w-4 h-4" />}
                isLoading={rejectMutation.isPending}
                disabled={acceptMutation.isPending || (preview ? !preview.actionable : false)}
                onClick={() => validateAndRun('reject')}
              >
                Decline
              </Button>
              <Button
                variant="primary"
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
                isLoading={acceptMutation.isPending}
                disabled={rejectMutation.isPending || (preview ? !preview.actionable : false)}
                onClick={() => validateAndRun('accept')}
              >
                Accept Invitation
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );

  if (!isAuthenticated) {
    return <div className="min-h-screen bg-sand-100 flex items-center justify-center">{content}</div>;
  }

  return content;
};
