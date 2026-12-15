// Picks the real backend (Supabase) when configured, otherwise the offline demo.
// Adding ?demo to the address forces the demo (handy for testing changes).
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export async function createStore() {
  const forceDemo = new URLSearchParams(location.search).has('demo');
  if (SUPABASE_URL && SUPABASE_KEY && !forceDemo) {
    const { createLiveStore } = await import('./store-live.js');
    return createLiveStore();
  }
  const { createDemoStore } = await import('./store-demo.js');
  return createDemoStore();
}
