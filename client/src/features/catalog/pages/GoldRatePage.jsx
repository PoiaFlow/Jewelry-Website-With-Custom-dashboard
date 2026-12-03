import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, LoaderCircle, RefreshCw } from 'lucide-react';
import { getPublicMetalRates } from '../../../lib/api.js';
import { useStoreBrand } from '../../../contexts/StoreBrandContext.jsx';

const priceFormatter = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const dateFormatter = new Intl.DateTimeFormat('en-PK', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Karachi',
});

function formatUpdatedAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Update time unavailable' : dateFormatter.format(date);
}

export default function GoldRatePage() {
  const { storeName } = useStoreBrand();
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRates = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getPublicMetalRates();
      setRates(result.items);
    } catch (failure) {
      setError(failure.message || 'Gold rates could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRates();
  }, [loadRates]);

  const goldRates = rates.filter((rate) => rate.metal === 'gold');

  return (
    <main className="px-5 py-12 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800">{storeName} · Pricing</p>
          <h1 className="mt-3 font-serif text-4xl text-stone-900 sm:text-5xl">Today’s gold rate</h1>
          <p className="mt-4 text-sm leading-7 text-stone-600">
            Current published gold prices from our store, shown per gram in Pakistani rupees.
          </p>
        </header>

        <section className="mt-10" aria-label="Current gold rates" aria-live="polite">
          {loading && <div className="flex items-center justify-center gap-2 rounded-3xl border border-stone-200 bg-white px-5 py-12 text-sm text-stone-500"><LoaderCircle className="h-4 w-4 animate-spin" />Loading current rates…</div>}

          {!loading && error && <div role="alert" className="rounded-3xl border border-red-200 bg-red-50 px-5 py-8 text-center text-sm text-red-800">
            <AlertTriangle className="mx-auto h-5 w-5" />
            <p className="mt-2">{error}</p>
            <button type="button" onClick={loadRates} className="mt-4 inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-2 text-xs font-semibold hover:bg-red-100"><RefreshCw className="h-3.5 w-3.5" />Try again</button>
          </div>}

          {!loading && !error && !goldRates.length && <div className="rounded-3xl border border-amber-200 bg-amber-50 px-5 py-10 text-center">
            <p className="font-serif text-2xl text-stone-900">No gold rates published yet</p>
            <p className="mt-2 text-sm text-stone-600">Please check back later or contact {storeName} for current pricing.</p>
          </div>}

          {!loading && !error && goldRates.length > 0 && <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {goldRates.map((rate) => <article key={`${rate.metal}-${rate.purity}`} className="rounded-3xl border border-amber-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(120,80,20,0.06)]">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-800">{rate.purity} gold</p>
                <p className="mt-4 text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">PKR {priceFormatter.format(Number(rate.rate))}</p>
                <p className="mt-1 text-sm text-stone-500">per gram</p>
                <p className="mt-5 border-t border-stone-100 pt-4 text-xs text-stone-500">Updated {formatUpdatedAt(rate.updatedAt)}</p>
              </article>)}
            </div>
            <p className="mt-6 text-center text-xs leading-6 text-stone-500">
              Rates may change during the day. Please confirm the current price with us before placing an order.
            </p>
          </>}
        </section>

        <div className="mt-8 text-center">
          <Link to="/shop" className="inline-flex rounded-full bg-stone-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-stone-700">Browse the collection</Link>
        </div>
      </div>
    </main>
  );
}
