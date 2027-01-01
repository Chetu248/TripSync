import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, Lock, ShieldCheck, Smartphone, User } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services/auth.service';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

const profileSchema = z.object({
  fullName: z.string().min(1, 'Full name is required').max(100, 'Cannot exceed 100 characters'),
  upiId: z
    .string()
    .max(100, 'Cannot exceed 100 characters')
    .refine(
      (v) => v === '' || /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(v.trim()),
      'Enter a valid UPI ID (e.g., name@okicici or 9876543210@ybl)'
    ),
  avatarUrl: z
    .string()
    .max(500, 'URL too long')
    .refine(
      (v) => v === '' || v.startsWith('https://') || v.startsWith('http://'),
      'Avatar URL must start with https:// or http://'
    ),
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password cannot exceed 72 characters'),
});
type PasswordValues = z.infer<typeof passwordSchema>;

export const ProfilePage = () => {
  const { user, updateUser } = useAuthStore();

  const profileQuery = useQuery({
    queryKey: ['my-profile'],
    queryFn: authService.getMyProfile,
  });

  const activeUser = profileQuery.data || user;

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: activeUser?.fullName || '',
      upiId: activeUser?.upiId || '',
      avatarUrl: activeUser?.avatarUrl || '',
    },
  });

  useEffect(() => {
    if (profileQuery.data) {
      updateUser(profileQuery.data);
      resetProfile({
        fullName: profileQuery.data.fullName || '',
        upiId: profileQuery.data.upiId || '',
        avatarUrl: profileQuery.data.avatarUrl || '',
      });
    }
  }, [profileQuery.data, resetProfile, updateUser]);

  const profileMutation = useMutation({
    mutationFn: (values: ProfileValues) =>
      authService.updateMyProfile({
        fullName: values.fullName.trim(),
        upiId: values.upiId.trim(),
        avatarUrl: values.avatarUrl.trim(),
      }),
    onSuccess: (updated) => {
      updateUser(updated);
      toast.success('Profile and payment details updated.');
    },
  });

  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    reset: resetPwd,
    formState: { errors: pwdErrors },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  const pwdMutation = useMutation({
    mutationFn: authService.changePassword,
    onSuccess: () => {
      toast.success('Password changed.');
      resetPwd();
    },
  });

  const hasPassword = activeUser?.hasPassword !== false;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
          Profile &amp; Payment Settings
        </h1>
        <p className="text-sm text-navy-500 mt-1">
          Manage your display profile, UPI payment ID for trip settlements, and account security.
        </p>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-navy-100">
          <Avatar name={activeUser?.fullName} src={activeUser?.avatarUrl} size="xl" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-extrabold text-navy-900">
                {activeUser?.fullName || 'Traveler'}
              </p>
              <Badge variant={activeUser?.authProvider === 'GOOGLE' ? 'teal' : 'navy'} size="sm">
                {activeUser?.authProvider === 'GOOGLE' ? 'Google Account' : 'Email Account'}
              </Badge>
            </div>
            <p className="text-sm text-navy-500 truncate">{activeUser?.email}</p>
            {activeUser?.upiId ? (
              <p className="text-xs text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                UPI configured: {activeUser.upiId}
              </p>
            ) : (
              <p className="text-xs text-coral-700 font-medium mt-1">
                Add your UPI ID below so trip members can pay you easily.
              </p>
            )}
          </div>
        </div>

        <div className="pt-5">
          {profileMutation.isError && (
            <ErrorAlert
              message={extractErrorMessage(profileMutation.error)}
              onDismiss={() => profileMutation.reset()}
              className="mb-4"
            />
          )}

          <form
            onSubmit={handleProfileSubmit((values) => profileMutation.mutate(values))}
            className="space-y-4 max-w-lg"
          >
            <Input
              label="Display Name"
              leftIcon={<User className="w-4 h-4" />}
              error={profileErrors.fullName?.message}
              required
              {...registerProfile('fullName')}
            />

            <Input
              label="UPI ID (for receiving trip settlements)"
              placeholder="e.g., yourname@okicici or 9876543210@ybl"
              leftIcon={<Smartphone className="w-4 h-4" />}
              error={profileErrors.upiId?.message}
              helperText="Please double-check your UPI ID. You are responsible for ensuring it belongs to your account."
              {...registerProfile('upiId')}
            />

            <Input
              label="Avatar Image URL (optional)"
              placeholder="https://..."
              error={profileErrors.avatarUrl?.message}
              helperText="Leave blank to keep your Google photo or initials avatar."
              {...registerProfile('avatarUrl')}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" isLoading={profileMutation.isPending}>
                Save profile
              </Button>
            </div>
          </form>
        </div>
      </Card>

      <Card>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-navy-900">Account Security</h2>
          <p className="text-xs text-navy-500">
            {hasPassword
              ? 'Update your local password (at least 8 characters).'
              : 'You sign in using Google OAuth. Password management is handled by Google.'}
          </p>
        </div>

        {!hasPassword ? (
          <div className="flex items-center gap-3 rounded-xl bg-teal-50/60 border border-teal-100 p-4 text-sm text-teal-900">
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0" />
            <span>
              Your account is secured via <strong>Google Sign-In</strong>. No separate TripSync
              password is stored.
            </span>
          </div>
        ) : (
          <>
            {pwdMutation.isError && (
              <ErrorAlert
                message={extractErrorMessage(pwdMutation.error)}
                onDismiss={() => pwdMutation.reset()}
                className="mb-4"
              />
            )}
            <form
              onSubmit={handlePwdSubmit((values) => pwdMutation.mutate(values))}
              className="space-y-4 max-w-md"
            >
              <Input
                label="Current password"
                type="password"
                leftIcon={<Lock className="w-4 h-4" />}
                error={pwdErrors.currentPassword?.message}
                required
                {...registerPwd('currentPassword')}
              />
              <Input
                label="New password"
                type="password"
                leftIcon={<Lock className="w-4 h-4" />}
                error={pwdErrors.newPassword?.message}
                required
                {...registerPwd('newPassword')}
              />
              <div className="flex justify-end">
                <Button type="submit" isLoading={pwdMutation.isPending}>
                  Update password
                </Button>
              </div>
            </form>
          </>
        )}
      </Card>
    </div>
  );
};
