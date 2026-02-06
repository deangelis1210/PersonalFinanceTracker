import { NextResponse } from 'next/server';
import { plaidClient, plaidProducts, plaidCountryCodes } from '@/lib/plaid';

export async function POST() {
  const userId = '00000000-0000-0000-0000-000000000002';

  try {
    const resp = await plaidClient.linkTokenCreate({
      user: { client_user_id: userId },
      client_name: 'Personal Finance Tracker',
      products: plaidProducts as any,
      country_codes: plaidCountryCodes as any,
      language: 'en',
      redirect_uri: process.env.PLAID_REDIRECT_URI,
      link_customization_name: process.env.PLAID_LINK_CUSTOMIZATION,
    });
    return NextResponse.json(resp.data);
  } catch (e: any) {
    console.error('Plaid link_token error:', e?.response?.data || e);
    return NextResponse.json({ error: e?.response?.data || 'link_token failed' }, { status: 400 });
  }
}
