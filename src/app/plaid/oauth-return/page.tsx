// src/app/plaid/oauth-return/page.tsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { usePlaidLink } from 'react-plaid-link';

export default function PlaidOAuthReturn() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);

  // Read the token we saved earlier
  useEffect(() => {
    try {
      const t = localStorage.getItem('plaid_link_token');
      if (t) setToken(t);
    } catch {}
  }, []);

  const onSuccess = useCallback(async (public_token: string) => {
    await fetch('/api/plaid/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ public_token }),
    });
    await fetch('/api/plaid/sync', { method: 'POST' });
    // Go back to the dashboard
    router.replace('/');
  }, [router]);

  const config = {
    token: token!,
    // CRITICAL: pass the URL you were redirected to
    receivedRedirectUri: typeof window !== 'undefined' ? window.location.href : undefined,
    onSuccess,
    onExit: (err: any, meta: any) => {
      console.error('Plaid OAuth onExit', err, meta);
      // Send the user home so they can try again
      router.replace('/');
    },
  } as const;

  const { open, ready } = usePlaidLink(config);

  // Open automatically once ready
  useEffect(() => {
    if (token && ready) open();
  }, [token, ready, open]);

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">Completing connection…</h1>
      <p>This should only take a moment.</p>
    </div>
  );
}
