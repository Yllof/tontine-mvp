export class MockProvider {
  constructor() {
    this.name = 'mock';
  }

  async collect({ msisdn, amount, reference, callback_url }) {
    console.log(`[MockProvider] Simulated collect: ${msisdn} → ${amount} XOF (ref: ${reference})`);
    return {
      status: 'confirmed',
      transaction_ref: `MOCK-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      provider: this.name,
      raw: { msisdn, amount, reference, callback_url, simulated: true }
    };
  }
}
