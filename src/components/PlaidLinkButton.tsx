// src/components/PlaidLinkButton.tsx
'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { usePlaidLink } from 'react-plaid-link';

export default function PlaidLinkButton() {
  const router = useRouter();
  const [linkToken, setLinkToken] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const r = await fetch('/api/plaid/link-token', { method: 'POST' });
      const data = await r.json();
      setLinkToken(data.link_token);
      try {
        localStorage.setItem('plaid_link_token', data.link_token);
      } catch {}
    })().catch(console.error);
  }, []);

  const onSuccess = useCallback(async (public_token: string) => {
    await fetch('/api/plaid/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ public_token }),
    });
    await fetch('/api/plaid/sync', { method: 'POST' });
    router.refresh();
  }, [router]);

  const { open, ready } = usePlaidLink({
    token: linkToken!,
    onSuccess,
    onExit: (err, meta) => {
      console.error('Plaid Link onExit', err, meta); // keep this for debugging
    },
  });

  return (
    <button disabled={!ready} onClick={() => open()} className="px-4 py-2 rounded bg-black text-white">
      Link accounts
    </button>
  );
}