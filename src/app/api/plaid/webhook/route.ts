import { NextRequest, NextResponse } from 'next/server';


export async function POST(req: NextRequest) {
  const body = await req.json();
  console.log('Plaid webhook', body.webhook_type, body.webhook_code);
  // In prod, verify signature + trigger a background sync
  return NextResponse.json({ received: true });
}