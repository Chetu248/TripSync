import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MailOpen, XCircle } from 'lucide-react';
import { invitationService } from '@/services/invitation.service';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

export const InvitationAcceptPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const tokenFromUrl = searchParams.get('token') || '';
  const tripIdFromUrl = searchParams.get('tripId') || '';

  const [token, setToken] = useState(tokenFromUrl);
  const [tripId, setTripId] = useState(tripIdFromUrl);
  const [formError, setFormError] = useState<string | null>(null);

  const acceptMutation = useMutation({
    mutationFn: () => invitationService.acceptInvitation(Number(tripId), token.trim()),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      toast.success('Invitation accepted! Redirecting to trip...');
      navigate(`/trips/${data.tripId}`, { replace: true });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => invitationService.rejectInvitation(Number(tripId), token.trim()),
    onSuccess: () => {
      toast.success('Invitation declined.');
      navigate('/trips', { replace: true });
    },
  });

  const validateAndRun = (action: 'accept' | 'reject') => {
    const parsedTripId = Number(tripId);
    if (!Number.isInteger(parsedTripId) || parsedTripId <= 0) {
      setFormError('Please enter a valid numeric Trip ID.');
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

  return (
    <div className="max-w-lg mx-auto py-8">
      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
            <MailOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-navy-900">Trip Invitation</h1>
            <p className="text-xs text-navy-500">
              Review and respond to your trip invitation.
            </p>
          </div>
        </div>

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

        <div className="space-y-4">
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

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-navy-100">
            <Button
              variant="outline"
              leftIcon={<XCircle className="w-4 h-4" />}
              isLoading={rejectMutation.isPending}
              disabled={acceptMutation.isPending}
              onClick={() => validateAndRun('reject')}
            >
              Decline
            </Button>
            <Button
              variant="primary"
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
              isLoading={acceptMutation.isPending}
              disabled={rejectMutation.isPending}
              onClick={() => validateAndRun('accept')}
            >
              Accept Invitation
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
