export class FloozProvider {
  constructor() {
    this.name = 'flooz';
    this.endpoint = 'https://api.flooz.tg/v1/collect';
  }

  async collect({ msisdn, amount, reference, callback_url }) {
    const payload = { msisdn, amount, reference, callback_url, currency: 'XOF' };
    console.log(`[FloozProvider] POST ${this.endpoint}`, payload);

    // Stub: in production this would do fetch(this.endpoint, ...).
    // For MVP, we return pending — callback would later confirm.
    return {
      status: 'pending',
      transaction_ref: `FLOOZ-${Date.now()}`,
      provider: this.name,
      raw: payload
    };
  }
}
