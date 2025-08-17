import { NextRequest, NextResponse } from 'next/server';
import { plaidClient } from '@/lib/plaid';
import { pool } from '@/lib/db';

export async function POST(req: NextRequest) {
  const { public_token } = await req.json();
  const userId = '00000000-0000-0000-0000-000000000001'; // TODO auth

  const exchange = await plaidClient.itemPublicTokenExchange({ public_token });
  const access_token = exchange.data.access_token;
  const item_id = exchange.data.item_id;

  await pool.query(
    `insert into connections(user_id, aggregator, access_token, item_id)
     values ($1,'plaid',$2,$3)
     on conflict (user_id, aggregator, item_id) do update set access_token = excluded.access_token`,
    [userId, access_token, item_id]
  );

  const acc = await plaidClient.accountsGet({ access_token });
  for (const a of acc.data.accounts) {
    await pool.query(
      `insert into accounts(user_id, institution_id, external_account_id, mask, name, type, subtype, currency, balance_available, balance_current, raw)
       values ($1, null, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       on conflict (user_id, external_account_id) do update
       set mask=$3, name=$4, type=$5, subtype=$6, currency=$7, balance_available=$8, balance_current=$9, raw=$10`,
      [
        userId,
        a.account_id,
        a.mask || null,
        a.name || a.official_name || 'Account',
        a.type,
        a.subtype || null,
        a.balances.iso_currency_code || 'USD',
        a.balances.available ?? null,
        a.balances.current ?? null,
        a as any,
      ]
    );
  }

  return NextResponse.json({ ok: true });
}
