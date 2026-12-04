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
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { formatDate } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/api-client';
import { Mail, Trash2, UserPlus } from 'lucide-react';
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

  // Invite form state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TripMemberRole>('EDITOR');
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Remove confirmation state
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);

  // Fetch members
  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ['trip-members', trip.id],
    queryFn: () => tripService.getMembers(trip.id),
    enabled: isOpen,
  });

  // Invite mutation
  const inviteMutation = useMutation({
    mutationFn: () =>
      invitationService.inviteMember(trip.id, {
        email: inviteEmail.trim(),
        role: inviteRole,
      }),
    onSuccess: (data) => {
      toast.success(`Invitation sent to ${data.inviteeEmail}!`);
      setInviteEmail('');
      setInviteError(null);
    },
    onError: (err) => {
      setInviteError(extractErrorMessage(err));
    },
  });

  // Role update mutation
  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: TripMemberRole }) =>
      tripService.updateMemberRole(trip.id, userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip-members', trip.id] });
      toast.success('Member role updated!');
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });

  // Remove member mutation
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

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Trip Members & Collaborators"
        description="Manage traveler permissions and invite new members to join."
        maxWidth="lg"
      >
        <div className="space-y-6">
          {/* Invite Section (available to trip owner) */}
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

          {/* Members List */}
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
                        <div className="w-9 h-9 rounded-full bg-sand-200 text-navy-800 flex items-center justify-center font-bold text-xs shrink-0">
                          {member.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-navy-900 truncate">
                            {member.fullName} {isSelf && <span className="text-xs font-normal text-navy-500">(You)</span>}
                          </p>
                          <p className="text-xs text-navy-500 truncate">{member.email}</p>
                          <p className="text-[10px] text-navy-400 mt-0.5">
                            Joined {formatDate(member.joinedAt)}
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
                          <Badge variant={getRoleBadgeVariant(member.role)}>
                            {member.role}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Remove Confirmation Dialog */}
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
