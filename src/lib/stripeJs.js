// Loads Stripe.js from Stripe's CDN on demand (Stripe requires it to be served
// from js.stripe.com; there's no npm build of the script itself). Cached, and
// retried after a failed load. Used by the embedded checkout modal.
let loading = null;
/** @type {any} */
const win = typeof window === 'undefined' ? {} : window;

export function loadStripeJs() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (win.Stripe) return Promise.resolve(win.Stripe);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://js.stripe.com/v3/';
      s.async = true;
      s.onload = () => (win.Stripe ? resolve(win.Stripe) : reject(new Error('Stripe failed to load')));
      s.onerror = () => { loading = null; reject(new Error('Could not load Stripe')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

/** "$3.99" from an amount in cents. */
export const formatMoney = (cents, currency = 'usd') =>
  cents == null ? '' : new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);

/** "Dec 31, 2026" from a Unix timestamp (seconds) or ISO string. */
export const formatBillingDate = (t) => {
  if (!t) return '';
  const d = typeof t === 'number' ? new Date(t * 1000) : new Date(t);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
