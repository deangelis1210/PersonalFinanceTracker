import { NextResponse } from 'next/server';
import { plaidClient, plaidProducts, plaidCountryCodes } from '@/lib/plaid';

export async function POST() {
  const userId = '00000000-0000-0000-0000-000000000001'; // TODO: replace with real auth user id

  const resp = await plaidClient.linkTokenCreate({
    user: { client_user_id: userId },
    client_name: 'Personal Finance Tracker',
    products: plaidProducts as any,
    country_codes: plaidCountryCodes as any,
    language: 'en',
    redirect_uri: process.env.PLAID_REDIRECT_URI,
  });
  return NextResponse.json(resp.data);
}