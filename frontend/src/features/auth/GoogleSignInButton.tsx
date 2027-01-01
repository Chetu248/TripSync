import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { authService } from '@/services/auth.service';
import { extractErrorMessage } from '@/lib/api-client';
import { useAuthStore } from '@/store/authStore';
import { Loader2 } from 'lucide-react';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: 'signin_with' | 'signup_with' | 'continue_with';
              shape?: 'rectangular' | 'pill';
              logo_alignment?: 'left' | 'center';
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onSuccess: () => void;
  onError: (message: string) => void;
  mode?: 'signin' | 'signup';
}

const GSI_SCRIPT_ID = 'google-identity-services-script';

function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.id = GSI_SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Google Sign-In'));
    document.head.appendChild(script);
  });
}

export const GoogleSignInButton = ({
  onSuccess,
  onError,
  mode = 'signin',
}: GoogleSignInButtonProps) => {
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const { setAuth } = useAuthStore();

  const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  const configQuery = useQuery({
    queryKey: ['auth-config'],
    queryFn: authService.getConfig,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const clientId = envClientId || (configQuery.data?.googleOAuthEnabled ? configQuery.data.googleClientId || '' : '');
  const isEnabled = Boolean(clientId);

  useEffect(() => {
    if (!isEnabled || !buttonContainerRef.current) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonContainerRef.current || !window.google?.accounts?.id) return;
        buttonContainerRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response.credential) {
              onError('Google sign-in was cancelled or did not return a credential.');
              return;
            }
            try {
              setIsAuthenticating(true);
              const authResponse = await authService.loginWithGoogle({
                idToken: response.credential,
              });
              // Store token temporarily, then hydrate full profile from /api/users/me
              setAuth(authResponse.accessToken, {
                id: 0,
                email: '',
                fullName: 'Traveler',
                role: 'USER',
                status: 'ACTIVE',
                authProvider: 'GOOGLE',
              });
              try {
                const profile = await authService.getMyProfile();
                setAuth(authResponse.accessToken, profile);
              } catch {
                // fallback handled on next navigation
              }
              onSuccess();
            } catch (err) {
              useAuthStore.getState().logout();
              onError(extractErrorMessage(err));
            } finally {
              setIsAuthenticating(false);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        window.google.accounts.id.renderButton(buttonContainerRef.current, {
          theme: 'outline',
          size: 'large',
          width: Math.min(buttonContainerRef.current.offsetWidth || 360, 384),
          text: mode === 'signup' ? 'continue_with' : 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
        });
      })
      .catch(() => {
        if (!cancelled) setScriptFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, isEnabled, mode, onError, onSuccess, setAuth]);

  if (configQuery.isLoading && !envClientId) {
    return (
      <div className="h-11 w-full rounded-xl border border-navy-200 bg-sand-50 flex items-center justify-center gap-2 text-xs text-navy-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading Google Sign-In...</span>
      </div>
    );
  }

  if (!isEnabled || scriptFailed) {
    return (
      <div className="w-full">
        <button
          type="button"
          disabled
          className="w-full h-11 px-4 rounded-xl border border-navy-200 bg-sand-50 text-navy-400 text-sm font-semibold flex items-center justify-center gap-2.5 cursor-not-allowed"
          title={
            scriptFailed
              ? 'Google Sign-In could not be loaded right now.'
              : 'Configure GOOGLE_CLIENT_ID on backend and VITE_GOOGLE_CLIENT_ID on frontend to enable Google Sign-In.'
          }
        >
          <GoogleLogo className="w-4 h-4 opacity-50" />
          <span>Continue with Google</span>
        </button>
        <p className="text-[11px] text-navy-400 text-center mt-1.5">
          {scriptFailed
            ? 'Google Sign-In script could not be loaded. Use email & password below.'
            : 'Google OAuth not configured yet — set GOOGLE_CLIENT_ID to enable.'}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full relative">
      {isAuthenticating && (
        <div className="absolute inset-0 z-10 rounded-xl bg-white/85 flex items-center justify-center gap-2 text-xs font-semibold text-navy-700">
          <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
          <span>Signing in with Google...</span>
        </div>
      )}
      <div ref={buttonContainerRef} className="w-full flex justify-center min-h-[44px]" />
    </div>
  );
};

const GoogleLogo = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);
