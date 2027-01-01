import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { GoogleSignInButton } from './GoogleSignInButton';
import { Eye, EyeOff, Lock, Mail, Plane, ShieldCheck, Users, Wallet } from 'lucide-react';
import { extractErrorMessage } from '@/lib/api-client';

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
  const [searchParams] = useSearchParams();

  const nextParam = searchParams.get('next');
  const safeNext = nextParam && nextParam.startsWith('/') ? nextParam : null;
  const from = safeNext || (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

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

  const handleOAuthSuccess = useCallback(() => {
    navigate(from, { replace: true });
  }, [from, navigate]);

  const handleOAuthError = useCallback((msg: string) => {
    setApiError(msg);
  }, []);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      setApiError(null);
      const authResponse = await authService.login(values);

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

      setAuth(authResponse.accessToken, {
        id: 0,
        email: emailFromToken,
        fullName: emailFromToken.split('@')[0],
        role: 'USER',
        status: 'ACTIVE',
      });

      try {
        const profile = await authService.getMyProfile();
        setAuth(authResponse.accessToken, profile);
      } catch {
        // keep initial fallback user until next hydration
      }

      navigate(from, { replace: true });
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
            Plan trips together. Settle every rupee cleanly.
          </h2>
          <p className="text-sm text-teal-100/85 leading-relaxed">
            Keep itineraries, group invitations, shared expenses, UPI payment links, and
            confirmed settlements in one calm, reliable workspace.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 text-sm text-teal-50">
              <Users className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Collaborative itineraries &amp; verified email invites</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-teal-50">
              <Wallet className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Smart debt simplification &amp; instant UPI deep links</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-teal-50">
              <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Receiver-confirmed settlements with full audit trail</span>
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
              Welcome back
            </h1>
            <p className="text-sm text-navy-500 mt-1.5">
              Sign in to manage your trips and shared balances.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-navy-100 shadow-lifted p-6 sm:p-8">
            {apiError && (
              <ErrorAlert message={apiError} onDismiss={() => setApiError(null)} className="mb-5" />
            )}

            <GoogleSignInButton
              mode="signin"
              onSuccess={handleOAuthSuccess}
              onError={handleOAuthError}
            />

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-navy-100" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-navy-400 font-semibold tracking-wider">
                  Or continue with email
                </span>
              </div>
            </div>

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

            <div className="mt-6 pt-5 border-t border-navy-100 text-center text-xs text-navy-600">
              <span>Don&apos;t have an account? </span>
              <Link
                to={safeNext ? `/register?next=${encodeURIComponent(safeNext)}` : '/register'}
                className="font-bold text-teal-700 hover:text-teal-800 transition-colors"
              >
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
