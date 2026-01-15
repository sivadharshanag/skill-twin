import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { integrationApi } from '../lib/api';
import { Loader2 } from 'lucide-react';

export function GitHubCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code');
      const state = searchParams.get('state');

      if (!code || !state) {
        console.error('Missing code or state parameter');
        navigate('/?error=github_auth_failed');
        return;
      }

      try {
        await integrationApi.connectGitHub(code, state);
        navigate('/?github_connected=true');
      } catch (error) {
        console.error('Error connecting GitHub:', error);
        navigate('/?error=github_connection_failed');
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
        <h2 className="mt-4 text-xl font-semibold">Connecting GitHub...</h2>
        <p className="mt-2 text-muted-foreground">Please wait while we complete the connection.</p>
      </div>
    </div>
  );
}
