import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { GoogleSignInButton } from './GoogleSignInButton';
import { Eye, EyeOff, Lock, Mail, User, Plane, ShieldCheck, Users, Wallet } from 'lucide-react';
import { extractErrorMessage } from '@/lib/api-client';

const registerSchema = z.object({
  fullName: z
    .string()
    .min(1, 'Full name is required')
    .max(100, 'Full name cannot exceed 100 characters'),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Enter a valid email address')
    .max(150, 'Email cannot exceed 150 characters'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password cannot exceed 72 characters'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const nextParam = searchParams.get('next');
  const safeNext = nextParam && nextParam.startsWith('/') ? nextParam : null;
  const targetRoute = safeNext || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
    },
  });

  const handleOAuthSuccess = useCallback(() => {
    navigate(targetRoute, { replace: true });
  }, [navigate, targetRoute]);

  const handleOAuthError = useCallback((msg: string) => {
    setApiError(msg);
  }, []);

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      setApiError(null);
      const userResponse = await authService.register(values);
      const authResponse = await authService.login({
        email: values.email,
        password: values.password,
      });
      setAuth(authResponse.accessToken, userResponse);
      navigate(targetRoute, { replace: true });
    } catch (err) {
      setApiError(extractErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-sand-100 grid lg:grid-cols-2">
      {/* Left editorial brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-teal-900 text-white p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(45,212,191,0.18),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(249,115,22,0.14),transparent_45%)]" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-700/80 border border-teal-500/40 flex items-center justify-center">
            <Plane className="w-5 h-5 text-teal-100" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">TripSync</span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            One workspace for every group trip.
          </h2>
          <p className="text-sm text-teal-100/85 leading-relaxed">
            Create your account in seconds with Google or email and start collaborating with your
            travel group right away.
          </p>
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 text-sm text-teal-50">
              <Users className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Real email invitations with secure token links</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-teal-50">
              <Wallet className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Clear “you owe” and “owes you” balances</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-teal-50">
              <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Instant notifications for every trip event</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-teal-200/70">
          Every trip, in sync.
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-md">
          <div className="text-center lg:text-left mb-7">
            <div className="lg:hidden inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-700 text-white shadow-card mb-4">
              <Plane className="w-6 h-6 text-teal-100" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Create your account
            </h1>
            <p className="text-sm text-navy-500 mt-1.5">
              Start planning trips and splitting expenses effortlessly.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-navy-100 shadow-lifted p-6 sm:p-8">
            {apiError && (
              <ErrorAlert message={apiError} onDismiss={() => setApiError(null)} className="mb-5" />
            )}

            <GoogleSignInButton
              mode="signup"
              onSuccess={handleOAuthSuccess}
              onError={handleOAuthError}
            />

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-navy-100" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-navy-400 font-semibold tracking-wider">
                  Or register with email
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                label="Full Name"
                placeholder="Alex Morgan"
                leftIcon={<User className="w-4 h-4" />}
                error={errors.fullName?.message}
                required
                {...register('fullName')}
              />

              <Input
                label="Email Address"
                type="email"
                placeholder="alex@example.com"
                leftIcon={<Mail className="w-4 h-4" />}
                error={errors.email?.message}
                required
                {...register('email')}
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min 8 characters"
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
                helperText="Must be 8 to 72 characters long."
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
                Create Account
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-navy-100 text-center text-xs text-navy-600">
              <span>Already have an account? </span>
              <Link
                to={safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : '/login'}
                className="font-bold text-teal-700 hover:text-teal-800 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
