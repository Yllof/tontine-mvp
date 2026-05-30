export class TMoneyProvider {
  constructor() {
    this.name = 'tmoney';
    this.endpoint = 'https://api.tmoney.tg/v1/payment';
  }

  async collect({ msisdn, amount, reference, callback_url }) {
    const payload = { msisdn, amount, reference, callback_url, currency: 'XOF' };
    console.log(`[TMoneyProvider] POST ${this.endpoint}`, payload);

    return {
      status: 'pending',
      transaction_ref: `TMONEY-${Date.now()}`,
      provider: this.name,
      raw: payload
    };
  }
}
