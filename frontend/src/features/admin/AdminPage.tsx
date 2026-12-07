import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Trash2 } from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

export const AdminPage = () => {
  const queryClient = useQueryClient();
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [deleteUserId, setDeleteUserId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const { data: users = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-users'],
    queryFn: adminService.getAllUsers,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'ACTIVE' | 'DISABLED' }) =>
      adminService.updateUserStatus(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Account status updated.');
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });

  const resetMutation = useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) =>
      adminService.resetPassword(id, { newPassword: password }),
    onSuccess: () => {
      toast.success('Password reset.');
      setResetUserId(null);
      setNewPassword('');
      setPasswordError(null);
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Account deleted.');
      setDeleteUserId(null);
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8 || newPassword.length > 72) {
      setPasswordError('Password must be between 8 and 72 characters.');
      return;
    }
    setPasswordError(null);
    if (resetUserId !== null) {
      resetMutation.mutate({ id: resetUserId, password: newPassword });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">Admin Control</h1>
        <p className="text-sm text-navy-500 mt-1">Manage user accounts and access status.</p>
      </div>

      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-6 h-40 animate-pulse bg-sand-100" />
        ) : isError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600 mb-3">Could not load users.</p>
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-sand-100 border-b border-navy-100">
                <tr>
                  <th className="px-5 py-3 text-xs font-bold text-navy-600">User</th>
                  <th className="px-5 py-3 text-xs font-bold text-navy-600">Role</th>
                  <th className="px-5 py-3 text-xs font-bold text-navy-600">Status</th>
                  <th className="px-5 py-3 text-xs font-bold text-navy-600 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100">
                {users.map((account) => (
                  <tr key={account.id} className="hover:bg-sand-50/50">
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-navy-900">{account.fullName}</p>
                      <p className="text-xs text-navy-500">{account.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={account.role === 'ADMIN' ? 'coral' : 'navy'}>
                        {account.role}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={account.status === 'ACTIVE' ? 'emerald' : 'rose'}>
                        {account.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            statusMutation.mutate({
                              id: account.id,
                              status: account.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE',
                            })
                          }
                        >
                          {account.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<KeyRound className="w-4 h-4" />}
                          onClick={() => {
                            setNewPassword('');
                            setPasswordError(null);
                            resetMutation.reset();
                            setResetUserId(account.id);
                          }}
                        >
                          Reset
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<Trash2 className="w-4 h-4" />}
                          onClick={() => setDeleteUserId(account.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={resetUserId !== null}
        onClose={() => {
          setResetUserId(null);
          setNewPassword('');
          setPasswordError(null);
        }}
        title="Reset user password"
        description="Enter a replacement password (8-72 characters)."
        maxWidth="sm"
      >
        {resetMutation.isError && (
          <ErrorAlert
            message={extractErrorMessage(resetMutation.error)}
            onDismiss={() => resetMutation.reset()}
            className="mb-4"
          />
        )}
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <Input
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              setPasswordError(null);
            }}
            error={passwordError || undefined}
            required
          />
          <div className="flex justify-end gap-3 pt-3 border-t border-navy-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetUserId(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={resetMutation.isPending}>
              Reset password
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteUserId !== null}
        onClose={() => setDeleteUserId(null)}
        onConfirm={() => deleteUserId && deleteMutation.mutate(deleteUserId)}
        title="Delete account"
        message="This permanently deletes the selected user account."
        confirmText="Delete account"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
