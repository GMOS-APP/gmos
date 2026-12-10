import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useAuthProviders } from '@/lib/authProviders';
import { cn } from '@/lib/utils';

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

// Discord's logo (Clyde) in its brand blurple.
function DiscordIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#5865F2" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/>
    </svg>
  );
}

const PROVIDERS = [
  { key: 'google', label: 'Google', Icon: GoogleIcon },
  // soon: shown as a disabled "Coming soon" button until Supabase enables it.
  { key: 'discord', label: 'Discord', Icon: DiscordIcon, soon: true },
];

// Not switched on yet: dashed and muted, but kept fully opaque so the
// "Coming soon" label stays readable.
const SOON = 'disabled:opacity-100 border-dashed border-zinc-400 dark:border-zinc-600 text-zinc-500 dark:text-zinc-400';

const BUTTON = 'w-full h-12 rounded-none border-[1.5px] bg-white dark:bg-zinc-900 border-zinc-950 dark:border-zinc-400 text-zinc-950 dark:text-zinc-100 font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2';

// Sign-in card (OAuth only), used by the landing and /login pages. A provider
// works only once Supabase reports it enabled (Google is assumed on); until
// then a `soon` provider shows as a disabled "Coming soon" button and any other
// is hidden. Every provider returns to the site root (see postLogin.js).
export default function AuthPanel({ id }) {
  const { providers } = useAuthProviders();
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState('');

  const signIn = async (provider) => {
    setLoading(provider);
    setError('');
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + import.meta.env.BASE_URL },
    });
    if (err) {
      setError(err.message);
      setLoading(null);
    }
  };

  return (
    <div id={id} className="w-full max-w-sm border-[1.5px] border-zinc-950 dark:border-zinc-500 bg-white dark:bg-zinc-900 p-6 shadow-[5px_5px_0_0_rgba(22,21,18,0.85)] dark:shadow-[5px_5px_0_0_rgba(0,0,0,0.75)]">
      <p className="text-[26px] leading-none font-extrabold uppercase tracking-tight [font-stretch:72%] text-zinc-950 dark:text-zinc-100 mb-2">Sign in to GM/OS</p>
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-600 dark:text-zinc-400 mb-6">Free to start · no card required</p>

      <div className="flex flex-col gap-3">
        {PROVIDERS.filter((p) => providers[p.key] || p.soon).map(({ key, label, Icon }) => {
          const on = providers[key];
          return (
            <Button key={key} type="button" onClick={() => signIn(key)} disabled={!on || !!loading} variant="outline" className={cn(BUTTON, !on && SOON)}>
              {loading === key ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className={cn('flex', !on && 'opacity-50 grayscale')}><Icon /></span>}
              Continue with {label}
              {!on && <span className="font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-zinc-700 dark:text-zinc-300">· Coming soon</span>}
            </Button>
          );
        })}
      </div>

      <p className="mt-5 font-mono text-[11px] leading-relaxed tracking-[0.04em] text-zinc-600 dark:text-zinc-400">
        By continuing you agree to the{' '}
        <Link to="/Terms" className="underline underline-offset-2 hover:text-zinc-950 dark:hover:text-zinc-100">Terms</Link> and{' '}
        <Link to="/PrivacyPolicy" className="underline underline-offset-2 hover:text-zinc-950 dark:hover:text-zinc-100">Privacy Policy</Link>.
      </p>

      {error && <p className="mt-4 text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}
    </div>
  );
}
