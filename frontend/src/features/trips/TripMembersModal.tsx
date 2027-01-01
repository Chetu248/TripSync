import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tripService } from '@/services/trip.service';
import { invitationService } from '@/services/invitation.service';
import { TripMemberRole, TripResponse } from '@/types/trip.types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { formatDate } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/api-client';
import { Mail, RefreshCw, Trash2, UserPlus, XCircle } from 'lucide-react';
import { toast } from 'sonner';

export interface TripMembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: TripResponse;
  currentUserId?: number;
  currentUserEmail?: string;
  isOwner: boolean;
}

export const TripMembersModal = ({
  isOpen,
  onClose,
  trip,
  currentUserId,
  isOwner,
}: TripMembersModalProps) => {
  const queryClient = useQueryClient();

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TripMemberRole>('EDITOR');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);

  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ['trip-members', trip.id],
    queryFn: () => tripService.getMembers(trip.id),
    enabled: isOpen,
  });

  const invitationsQuery = useQuery({
    queryKey: ['trip-invitations', trip.id],
    queryFn: () => invitationService.listInvitations(trip.id),
    enabled: isOpen && isOwner,
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      invitationService.inviteMember(trip.id, {
        email: inviteEmail.trim(),
        role: inviteRole,
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['trip-invitations', trip.id] });
      setInviteEmail('');
      setInviteError(null);
      if (data.emailDeliveryStatus === 'SENT') {
        toast.success(`Invitation email sent to ${data.inviteeEmail}!`);
      } else if (data.emailDeliveryStatus === 'NOT_CONFIGURED') {
        toast.warning(
          `Invitation created for ${data.inviteeEmail}, but email delivery is not configured (set RESEND_API_KEY).`
        );
      } else {
        toast.error(
          `Invitation saved, but email failed to send: ${data.emailError || 'Provider error'}. You can retry below.`
        );
      }
    },
    onError: (err) => {
      setInviteError(extractErrorMessage(err));
    },
  });

  const resendMutation = useMutation({
    mutationFn: (invitationId: number) =>
      invitationService.resendInvitation(trip.id, invitationId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['trip-invitations', trip.id] });
      if (data.emailDeliveryStatus === 'SENT') {
        toast.success(`Invitation email resent to ${data.inviteeEmail}.`);
      } else {
        toast.error(data.emailError || 'Email provider is not configured or delivery failed.');
      }
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const revokeMutation = useMutation({
    mutationFn: (invitationId: number) =>
      invitationService.revokeInvitation(trip.id, invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip-invitations', trip.id] });
      toast.success('Invitation revoked.');
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: TripMemberRole }) =>
      tripService.updateMemberRole(trip.id, userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip-members', trip.id] });
      toast.success('Member role updated!');
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const removeMutation = useMutation({
    mutationFn: (userId: number) => tripService.removeMember(trip.id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip-members', trip.id] });
      toast.success('Member removed from trip.');
      setRemovingUserId(null);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
      setRemovingUserId(null);
    },
  });

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail || !inviteEmail.includes('@')) {
      setInviteError('Please enter a valid email address.');
      return;
    }
    inviteMutation.mutate();
  };

  const getRoleBadgeVariant = (role: TripMemberRole) => {
    switch (role) {
      case 'OWNER':
        return 'coral';
      case 'EDITOR':
        return 'teal';
      case 'VIEWER':
        return 'navy';
      default:
        return 'default';
    }
  };

  const invitations = invitationsQuery.data || [];

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Trip Members & Invitations"
        description="Manage traveler permissions, send email invites, and track delivery status."
        maxWidth="lg"
      >
        <div className="space-y-6">
          {isOwner && (
            <div className="p-4 rounded-xl bg-sand-100 border border-navy-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-navy-800 mb-3 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-teal-700" />
                Invite New Member
              </h4>

              {inviteError && (
                <ErrorAlert
                  message={inviteError}
                  onDismiss={() => setInviteError(null)}
                  className="mb-3"
                />
              )}

              <form onSubmit={handleInviteSubmit} className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1">
                  <Input
                    placeholder="traveler@example.com"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    leftIcon={<Mail className="w-4 h-4" />}
                    required
                  />
                </div>
                <div className="w-full sm:w-36">
                  <Select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as TripMemberRole)}
                  >
                    <option value="EDITOR">Editor</option>
                    <option value="VIEWER">Viewer</option>
                  </Select>
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={inviteMutation.isPending}
                  className="shrink-0"
                >
                  Send Invite
                </Button>
              </form>
            </div>
          )}

          {/* Current Members */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-700 mb-3">
              Current Members ({members.length})
            </h4>

            {membersLoading ? (
              <div className="space-y-2 py-4">
                <div className="h-12 bg-navy-100/60 rounded-xl animate-pulse" />
                <div className="h-12 bg-navy-100/60 rounded-xl animate-pulse" />
              </div>
            ) : (
              <div className="divide-y divide-navy-100 border border-navy-100 rounded-xl overflow-hidden bg-white">
                {members.map((member) => {
                  const isCurrentTargetOwner = member.role === 'OWNER';
                  const isSelf = member.userId === currentUserId;

                  return (
                    <div
                      key={member.userId}
                      className="p-3.5 flex items-center justify-between gap-3 hover:bg-sand-50/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={member.fullName} src={member.avatarUrl} size="md" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-navy-900 truncate">
                            {member.fullName}{' '}
                            {isSelf && (
                              <span className="text-xs font-normal text-navy-500">(You)</span>
                            )}
                          </p>
                          <p className="text-xs text-navy-500 truncate">{member.email}</p>
                          <p className="text-[10px] text-navy-400 mt-0.5">
                            Joined {formatDate(member.joinedAt)}
                            {member.upiId ? ` · UPI ready` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isOwner && !isCurrentTargetOwner ? (
                          <div className="flex items-center gap-2">
                            <select
                              value={member.role}
                              onChange={(e) =>
                                roleMutation.mutate({
                                  userId: member.userId,
                                  role: e.target.value as TripMemberRole,
                                })
                              }
                              disabled={roleMutation.isPending}
                              className="text-xs font-semibold rounded-lg border border-navy-200 bg-sand-50 px-2 py-1 text-navy-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                            >
                              <option value="EDITOR">EDITOR</option>
                              <option value="VIEWER">VIEWER</option>
                            </select>

                            <button
                              onClick={() => setRemovingUserId(member.userId)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors"
                              title="Remove member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <Badge variant={getRoleBadgeVariant(member.role)}>{member.role}</Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sent Invitations (Owner view) */}
          {isOwner && invitations.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-navy-700 mb-3">
                Invitations ({invitations.length})
              </h4>
              <div className="divide-y divide-navy-100 border border-navy-100 rounded-xl overflow-hidden bg-white">
                {invitations.map((inv) => (
                  <div
                    key={inv.invitationId}
                    className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy-900 truncate">
                        {inv.inviteeEmail}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <Badge
                          variant={
                            inv.status === 'ACCEPTED'
                              ? 'emerald'
                              : inv.status === 'PENDING'
                              ? 'teal'
                              : 'navy'
                          }
                          size="sm"
                        >
                          {inv.status}
                        </Badge>
                        {inv.emailDeliveryStatus && (
                          <Badge
                            variant={
                              inv.emailDeliveryStatus === 'SENT'
                                ? 'emerald'
                                : inv.emailDeliveryStatus === 'FAILED'
                                ? 'rose'
                                : 'coral'
                            }
                            size="sm"
                          >
                            Email: {inv.emailDeliveryStatus.replace('_', ' ')}
                          </Badge>
                        )}
                        <span className="text-[11px] text-navy-400">
                          {inv.proposedRole} · expires {formatDate(inv.expiresAt)}
                        </span>
                      </div>
                      {inv.emailError && (
                        <p className="text-[11px] text-rose-600 mt-1">{inv.emailError}</p>
                      )}
                    </div>

                    {inv.status === 'PENDING' && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                          isLoading={resendMutation.isPending}
                          onClick={() => resendMutation.mutate(inv.invitationId)}
                        >
                          Resend
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<XCircle className="w-3.5 h-3.5 text-rose-600" />}
                          isLoading={revokeMutation.isPending}
                          onClick={() => revokeMutation.mutate(inv.invitationId)}
                        >
                          Revoke
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={removingUserId !== null}
        onClose={() => setRemovingUserId(null)}
        onConfirm={() => removingUserId && removeMutation.mutate(removingUserId)}
        title="Remove Member"
        message="Are you sure you want to remove this member from the trip? They will lose access to itineraries, expenses, and documents."
        confirmText="Remove Member"
        variant="danger"
        isLoading={removeMutation.isPending}
      />
    </>
  );
};
