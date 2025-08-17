import { NextRequest, NextResponse } from 'next/server';
import { plaidClient } from '@/lib/plaid';
import { pool } from '@/lib/db';

export async function POST(req: NextRequest) {
  const userId = '00000000-0000-0000-0000-000000000001'; // TODO auth
  const { rows: conns } = await pool.query(`select * from connections where user_id=$1 and aggregator='plaid'`, [userId]);

  for (const c of conns) {
    const access_token: string = c.access_token;

    // Transactions (last 12 months)
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 12);
    const endDate = new Date();

    const tx = await plaidClient.transactionsGet({
      access_token,
      start_date: startDate.toISOString().slice(0,10),
      end_date: endDate.toISOString().slice(0,10),
      options: { count: 500, offset: 0 },
    });

    for (const t of tx.data.transactions) {
      const { rows: acc } = await pool.query(`select id from accounts where user_id=$1 and external_account_id=$2`, [userId, t.account_id]);
      if (!acc[0]) continue;
      await pool.query(
        `insert into transactions(account_id, external_tx_id, posted_date, authorized_date, amount, merchant_name, name, categories, pending, raw)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         on conflict (account_id, external_tx_id) do update
         set posted_date=$3, authorized_date=$4, amount=$5, merchant_name=$6, name=$7, categories=$8, pending=$9, raw=$10`,
        [acc[0].id, t.transaction_id, t.date, t.authorized_date || null, t.amount, t.merchant_name || null, t.name, t.category || [], t.pending || false, t as any]
      );
    }

    // Investments: holdings & securities
    try {
      const invHold = await plaidClient.investmentsHoldingsGet({ access_token });
      for (const s of invHold.data.securities) {
        await pool.query(
          `insert into securities(external_security_id, ticker, name, type, iso_currency_code, cusip, isin, raw)
           values ($1,$2,$3,$4,$5,$6,$7,$8)
           on conflict (external_security_id) do update
           set ticker=$2, name=$3, type=$4, iso_currency_code=$5, cusip=$6, isin=$7, raw=$8`,
          [s.security_id, s.ticker_symbol || null, s.name || null, s.type || null, s.iso_currency_code || null, s.cusip || null, s.isin || null, s as any]
        );
      }
      const asOf = new Date().toISOString().slice(0,10);
      for (const h of invHold.data.holdings) {
            const { rows: acc } = await pool.query(
                `select id from accounts where user_id=$1 and external_account_id=$2`,
                [userId, h.account_id]
            );
            const { rows: sec } = await pool.query(
                `select id from securities where external_security_id=$1`,
                [h.security_id]
            );
            if (!acc[0] || !sec[0]) continue;

            await pool.query(
                `insert into holdings(account_id, security_id, quantity, cost_basis, price, value, as_of)
                values ($1,$2,$3,$4,$5,$6,$7)
                on conflict (account_id, security_id, as_of) do update
                set quantity=$3, cost_basis=$4, price=$5, value=$6`,
                [
                acc[0].id,
                sec[0].id,
                h.quantity ?? null,
                h.cost_basis ?? null,
                // map Plaid field -> our 'price' column
                h.institution_price ?? null,
                // prefer Plaid's computed value; otherwise compute
                h.institution_value ?? (h.quantity && h.institution_price ? h.quantity * h.institution_price : null),
                asOf,
                ]
            );
        }
    } catch (e) {
      // Not all connections have investments – ignore
    }
  }

  return NextResponse.json({ ok: true });
}