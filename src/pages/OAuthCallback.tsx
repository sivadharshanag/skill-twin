import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const getHashParams = (hash: string) => {
  const trimmed = hash.startsWith('#') ? hash.slice(1) : hash;
  return new URLSearchParams(trimmed);
};

export default function OAuthCallback() {
  const location = useLocation();
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();

  useEffect(() => {
    const run = async () => {
      const hashParams = getHashParams(location.hash);
      const token = hashParams.get('token') || '';
      const redirectPath = hashParams.get('redirect') || '/';

      if (!token) {
        navigate('/login?oauth_error=missing_token', { replace: true });
        return;
      }

      try {
        await loginWithToken(token);
        navigate(redirectPath, { replace: true });
      } catch {
        navigate('/login?oauth_error=invalid_token', { replace: true });
      }
    };

    run();
  }, [location.hash, loginWithToken, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
        <h2 className="mt-4 text-xl font-semibold">Signing you in…</h2>
        <p className="mt-2 text-muted-foreground">Please wait while we complete authentication.</p>
      </div>
    </div>
  );
}
