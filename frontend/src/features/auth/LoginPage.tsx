import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { Eye, EyeOff, Lock, Mail, Plane } from 'lucide-react';
import { extractErrorMessage } from '@/lib/api-client';
import { adminService } from '@/services/admin.service';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      setApiError(null);
      const authResponse = await authService.login(values);

      // Extract user info from decoded token subject or retain default
      let emailFromToken = values.email;
      try {
        const payloadBase64 = authResponse.accessToken.split('.')[1];
        if (payloadBase64) {
          const parsed = JSON.parse(atob(payloadBase64));
          if (parsed.sub) emailFromToken = parsed.sub;
        }
      } catch {
        // use fallback
      }

      // Store auth session
      setAuth(authResponse.accessToken, {
        id: 0,
        email: emailFromToken,
        fullName: emailFromToken.split('@')[0],
        role: 'USER',
        status: 'ACTIVE',
      });

      try {
        await adminService.getAllUsers();
        useAuthStore.getState().updateUser({ role: 'ADMIN' });
      } catch {
        // A successful admin endpoint call is the only runtime role check.
      }

      navigate(from, { replace: true });
    } catch (err) {
      setApiError(extractErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-sand-100 p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-700 text-white shadow-card mb-4">
            <Plane className="w-7 h-7 text-teal-100" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Welcome to TripSync
          </h1>
          <p className="text-sm text-navy-500 mt-1.5">
            Every trip, in sync. Sign in to your workspace.
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-navy-100 shadow-lifted p-6 sm:p-8">
          {apiError && <ErrorAlert message={apiError} onDismiss={() => setApiError(null)} className="mb-5" />}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="name@example.com"
              leftIcon={<Mail className="w-4 h-4" />}
              error={errors.email?.message}
              required
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              leftIcon={<Lock className="w-4 h-4" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-navy-400 hover:text-navy-600 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              error={errors.password?.message}
              required
              {...register('password')}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isSubmitting}
            >
              Sign In
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-navy-100 text-center text-xs text-navy-600">
            <span>Don't have an account? </span>
            <Link
              to="/register"
              className="font-bold text-teal-700 hover:text-teal-800 transition-colors"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
