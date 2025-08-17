import PlaidLinkButton from '@/components/PlaidLinkButton';
import { pool } from '@/lib/db';
import styles from './page.module.css';

async function getSummary() {
  const client = await pool.connect();
  try {
    const userId = '00000000-0000-0000-0000-000000000001';

    const net = await client.query('select * from v_net_worth where user_id=$1', [userId]);
    const cash = await client.query(
      `select name, type, subtype, balance_current
       from accounts where user_id=$1
       order by balance_current desc limit 10`,
      [userId]
    );

    const holdingsRes = await client.query(
      `select a.name as account, s.ticker, s.name as security, h.quantity, h.price, h.value, h.as_of
       from holdings h
       join accounts a on a.id=h.account_id
       join securities s on s.id=h.security_id
       where a.user_id=$1 and h.as_of = (select max(as_of) from holdings)
       order by value desc
       limit 25`,
      [userId]
    );

    const holdings = holdingsRes.rows.map((r:any) => ({
      ...r,
      as_of: r.as_of ? new Date(r.as_of).toISOString().slice(0, 10) : null,
    }));

    return { net: net.rows[0]?.net_worth ?? 0, cash: cash.rows, holdings };
  } finally { client.release(); }
}

export default async function Home() {
  const data = await getSummary();

  return (
    <div className={styles.pageBg}>
      <main className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>Personal Finance Tracker</h1>
          <PlaidLinkButton />
        </header>

        {/* KPI + Accounts */}
        <section className={styles.sectionGrid}>
          {/* Net Worth */}
          <div className={styles.card}>
            <div className={styles.cardBody}>
              <div className={styles.cardTitle}>Net Worth</div>
              <div className={`${styles.kpi} ${styles.currency}`}>
                {Number(data.net ?? 0).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Top Accounts */}
          <div className={styles.tableCard}>
            <div className={`${styles.cardBody} ${styles.tableBody}`}>
              <div className={`${styles.cardTitle} ${styles.mb2}`}>Top Accounts</div>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead className={styles.thead}>
                    <tr className={styles.theadTr}>
                      <th className={styles.th}>Account</th>
                      <th className={styles.th}>Type</th>
                      <th className={`${styles.th} ${styles.num}`}>Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.cash.map((a:any, i:number) => (
                      <tr key={i} className={`${styles.row} ${styles.rowHover}`}>
                        <td className={styles.td}>{a.name}</td>
                        <td className={styles.td}>
                          <span className={styles.badge}>
                            {a.type}{a.subtype ? ` • ${a.subtype}` : ''}
                          </span>
                        </td>
                        <td className={`${styles.td} ${styles.num}`}>
                          <span className={styles.currency}>
                            {Number(a.balance_current ?? 0).toLocaleString()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Holdings */}
        <section className={styles.card}>
          <div className={styles.cardBody}>
            <div className={`${styles.cardTitle} ${styles.mb2}`}>Holdings (latest)</div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead className={styles.thead}>
                  <tr className={styles.theadTr}>
                    <th className={styles.th}>Account</th>
                    <th className={styles.th}>Ticker</th>
                    <th className={styles.th}>Name</th>
                    <th className={`${styles.th} ${styles.num}`}>Qty</th>
                    <th className={`${styles.th} ${styles.num}`}>Price</th>
                    <th className={`${styles.th} ${styles.num}`}>Value</th>
                    <th className={styles.th}>As of</th>
                  </tr>
                </thead>
                <tbody>
                  {data.holdings.map((h:any, i:number) => (
                    <tr key={i} className={`${styles.row} ${styles.rowHover}`}>
                      <td className={styles.td}>{h.account}</td>
                      <td className={`${styles.td} ${styles.ticker}`}>{h.ticker ?? '-'}</td>
                      <td className={styles.td}>{h.security}</td>
                      <td className={`${styles.td} ${styles.num}`}>
                        {Number(h.quantity ?? 0).toLocaleString()}
                      </td>
                      <td className={`${styles.td} ${styles.num}`}>
                        <span className={styles.currency}>
                          {Number(h.price ?? 0).toLocaleString()}
                        </span>
                      </td>
                      <td className={`${styles.td} ${styles.num}`}>
                        <span className={styles.currency}>
                          {Number(h.value ?? 0).toLocaleString()}
                        </span>
                      </td>
                      <td className={styles.td}>{h.as_of}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}