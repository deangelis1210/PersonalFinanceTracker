import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';

export const plaidClient = (() => {
  const config = new Configuration({
    basePath: PlaidEnvironments[process.env.PLAID_ENV as 'sandbox'|'development'|'production'],
    baseOptions: {
      headers: {
        'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID!,
        'PLAID-SECRET': process.env.PLAID_SECRET!,
      },
    },
  });
  return new PlaidApi(config);
})();

export const plaidProducts = (process.env.PLAID_PRODUCTS || 'transactions,investments').split(',');
export const plaidCountryCodes = (process.env.PLAID_COUNTRY_CODES || 'US').split(',');