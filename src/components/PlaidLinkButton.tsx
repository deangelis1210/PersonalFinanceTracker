'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { usePlaidLink } from 'react-plaid-link';

export default function PlaidLinkButton() {
  const router = useRouter();
  const [linkToken, setLinkToken] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/plaid/link-token', { method: 'POST' })
      .then((r) => r.json())
      .then((data) => setLinkToken(data.link_token))
      .catch(console.error);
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
    onExit: (err, meta) => { if (err) console.error(err, meta); },
  });

  if (!linkToken) return <button className="px-4 py-2 rounded bg-gray-200">Loading…</button>;
  return (
    <button disabled={!ready} onClick={() => open()} className="px-4 py-2 rounded bg-black text-white">
      Link accounts
    </button>
  );
}
