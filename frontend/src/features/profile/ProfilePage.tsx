import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Lock, User } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services/auth.service';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

const schema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password cannot exceed 72 characters'),
});
type Values = z.infer<typeof schema>;

export const ProfilePage = () => {
  const { user } = useAuthStore();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  const mutation = useMutation({
    mutationFn: authService.changePassword,
    onSuccess: () => { toast.success('Password changed.'); reset(); },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">Profile & Security</h1><p className="text-sm text-navy-500 mt-1">Review your account and update your password.</p></div>
      <Card><div className="flex items-center gap-4 pb-5 border-b border-navy-100"><div className="w-12 h-12 rounded-full bg-teal-700 text-white flex items-center justify-center"><User className="w-5 h-5" /></div><div><p className="font-bold text-navy-900">{user?.fullName || 'Traveler'}</p><p className="text-sm text-navy-500">{user?.email}</p></div></div></Card>
      <Card><div className="mb-5"><h2 className="text-lg font-bold text-navy-900">Change password</h2><p className="text-xs text-navy-500">Use at least 8 characters.</p></div>{mutation.isError && <ErrorAlert message={extractErrorMessage(mutation.error)} onDismiss={() => mutation.reset()} className="mb-4" />}<form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4 max-w-md"><Input label="Current password" type="password" leftIcon={<Lock className="w-4 h-4" />} error={errors.currentPassword?.message} required {...register('currentPassword')} /><Input label="New password" type="password" leftIcon={<Lock className="w-4 h-4" />} error={errors.newPassword?.message} required {...register('newPassword')} /><div className="flex justify-end"><Button type="submit" isLoading={mutation.isPending}>Update password</Button></div></form></Card>
    </div>
  );
};
