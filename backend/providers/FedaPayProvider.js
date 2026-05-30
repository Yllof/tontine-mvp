const SANDBOX_BASE = 'https://sandbox-api.fedapay.com/v1';
const PROD_BASE = 'https://api.fedapay.com/v1';

const CHECKOUT_BASE = process.env.FEDAPAY_ENV === 'production'
  ? 'https://checkout.fedapay.com'
  : 'https://sandbox-checkout.fedapay.com';

export class FedaPayProvider {
  constructor() {
    this.name = 'fedapay';
    this.apiKey = process.env.FEDAPAY_SECRET_KEY || '';
    this.base = process.env.FEDAPAY_ENV === 'production' ? PROD_BASE : SANDBOX_BASE;
  }

  get headers() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json'
    };
  }

  async collect({ msisdn, amount, reference, callback_url, member }) {
    if (!this.apiKey) throw new Error('FEDAPAY_SECRET_KEY not configured');

    const digits = msisdn.replace(/\D/g, '');
    const local = digits.startsWith('228') && digits.length === 11 ? digits.slice(3) : digits;
    const parts = (member?.full_name || 'Membre Tontine').trim().split(/\s+/);
    const firstname = parts[0];
    const lastname = parts.slice(1).join(' ') || 'Tontine';

    const txRes = await fetch(`${this.base}/transactions`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({
        description: `Cotisation Tontine — Réf: ${reference}`,
        amount,
        currency: { iso: 'XOF' },
        callback_url,
        customer: {
          firstname,
          lastname,
          phone_number: { number: local, country: 'tg' }
        }
      })
    });

    if (!txRes.ok) {
      const text = await txRes.text();
      throw new Error(`FedaPay API error ${txRes.status}: ${text}`);
    }

    const txData = await txRes.json();
    const tx = txData['v1/transaction'];

    // Generate a payment token → checkout URL
    let checkoutUrl = null;
    try {
      const tokenRes = await fetch(`${this.base}/transactions/${tx.id}/token`, {
        method: 'POST',
        headers: this.headers
      });
      if (tokenRes.ok) {
        const tokenData = await tokenRes.json();
        if (tokenData.token) checkoutUrl = `${CHECKOUT_BASE}/${tokenData.token}`;
      }
    } catch { /* non-fatal */ }

    console.log(`[FedaPayProvider] Transaction #${tx.id} created. Checkout: ${checkoutUrl || 'N/A'}`);

    return {
      status: 'pending',
      transaction_ref: String(tx.id),
      provider: this.name,
      checkout_url: checkoutUrl,
      raw: { ...tx, checkout_url: checkoutUrl }
    };
  }

  async getStatus(transactionRef) {
    if (!this.apiKey) throw new Error('FEDAPAY_SECRET_KEY not configured');

    const res = await fetch(`${this.base}/transactions/${transactionRef}`, {
      headers: this.headers
    });
    if (!res.ok) throw new Error(`FedaPay status error: ${res.status}`);

    const data = await res.json();
    const tx = data['v1/transaction'];

    const statusMap = {
      approved: 'confirmed',
      canceled: 'failed',
      declined: 'failed',
      refunded: 'failed',
      pending: 'pending',
      'pending-payee': 'pending'
    };

    return {
      status: statusMap[tx.status] || 'pending',
      raw: tx
    };
  }
}
