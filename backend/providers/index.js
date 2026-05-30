import { MockProvider } from './MockProvider.js';
import { FloozProvider } from './FloozProvider.js';
import { TMoneyProvider } from './TMoneyProvider.js';
import { FedaPayProvider } from './FedaPayProvider.js';

const providers = {
  mock: new MockProvider(),
  flooz: new FloozProvider(),
  tmoney: new TMoneyProvider(),
  fedapay: new FedaPayProvider()
};

export function getProvider(name) {
  const p = providers[name];
  if (!p) throw new Error(`Unknown payment provider: ${name}`);
  return p;
}

export function listProviders() {
  return Object.keys(providers);
}
