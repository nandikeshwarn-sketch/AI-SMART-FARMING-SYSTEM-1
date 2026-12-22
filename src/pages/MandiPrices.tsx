import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ExternalLink, AlertCircle } from 'lucide-react';
import { api, extractApiError } from '../services/api.ts';

interface MandiMeta {
  defaultState: string;
  states: string[];
  karnatakaDistricts: string[];
  commodities: string[];
  apiConfigured: boolean;
  officialPortals: Array<{ name: string; url: string }>;
}

interface MandiRecord {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
}

export function MandiPrices() {
  const [meta, setMeta] = useState<MandiMeta | null>(null);
  const [state, setState] = useState('Karnataka');
  const [district, setDistrict] = useState('');
  const [market, setMarket] = useState('');
  const [commodity, setCommodity] = useState('');

  const [records, setRecords] = useState<MandiRecord[]>([]);
  const [configured, setConfigured] = useState<boolean>(true);
  const [source, setSource] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPrices = useCallback(
    async (params: { state: string; district: string; market: string; commodity: string }) => {
      setLoading(true);
      setError(null);
      setApiNotice(null);
      try {
        const res = await api.get('/mandi/prices', {
          params: {
            state: params.state,
            district: params.district || undefined,
            market: params.market.trim() || undefined,
            commodity: params.commodity || undefined,
          },
        });
        setConfigured(Boolean(res.data.configured));
        setRecords(res.data.records || []);
        setSource(res.data.source || '');
        setUpdatedAt(res.data.updatedAt || '');
        if (!res.data.configured && res.data.error) {
          setApiNotice(res.data.error);
        }
      } catch (err) {
        setRecords([]);
        setError(extractApiError(err, 'Unable to fetch mandi price records.'));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    api
      .get('/mandi/meta')
      .then((res) => {
        setMeta(res.data);
        setConfigured(Boolean(res.data.apiConfigured));
      })
      .catch(() => {
        // handled below
      });
    fetchPrices({ state: 'Karnataka', district: '', market: '', commodity: '' });
  }, [fetchPrices]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPrices({ state, district, market, commodity });
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#e2e8e3] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label htmlFor="mandi-state" className="block text-xs font-medium text-[#122017] mb-1">
            State
          </label>
          <select
            id="mandi-state"
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setDistrict('');
            }}
            className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white"
          >
            {(meta?.states || ['Karnataka']).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mandi-district" className="block text-xs font-medium text-[#122017] mb-1">
            District
          </label>
          {state === 'Karnataka' ? (
            <select
              id="mandi-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white"
            >
              <option value="">All Districts</option>
              {(meta?.karnatakaDistricts || []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="mandi-district"
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Optional district"
              className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg"
            />
          )}
        </div>

        <div>
          <label htmlFor="mandi-market" className="block text-xs font-medium text-[#122017] mb-1">
            Market (APMC)
          </label>
          <input
            id="mandi-market"
            type="text"
            value={market}
            onChange={(e) => setMarket(e.target.value)}
            placeholder="Optional market"
            className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="mandi-comm" className="block text-xs font-medium text-[#122017] mb-1">
            Commodity
          </label>
          <select
            id="mandi-comm"
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white"
          >
            <option value="">All Commodities</option>
            {(meta?.commodities || []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-60 flex items-center justify-center gap-2 whitespace-nowrap h-[38px]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Fetch Prices</span>
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Table or Honest Configuration Notice */}
      {!configured && apiNotice ? (
        <section className="bg-white border border-[#e2e8e3] rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#122017]">
                Live Agmarknet Feed Pending Server Configuration
              </h2>
              <p className="mt-1 text-sm text-[#526358] leading-relaxed">{apiNotice}</p>
              <p className="mt-2 text-xs text-[#526358] leading-relaxed">
                To display live daily APMC rates directly inside this table, register for a free Open Government Data key at{' '}
                <a
                  href="https://data.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#156f3c] underline"
                >
                  data.gov.in
                </a>{' '}
                and set <code className="font-mono text-[#122017]">DATA_GOV_API_KEY</code> in your server environment secrets.
              </p>
            </div>
          </div>

          {meta?.officialPortals && (
            <div className="pt-4 border-t border-[#eef2ef]">
              <h3 className="text-xs font-semibold text-[#122017] mb-2.5">
                Official Government Market Portals (Live Prices)
              </h3>
              <div className="flex flex-wrap gap-4">
                {meta.officialPortals.map((p) => (
                  <a
                    key={p.url}
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#156f3c] hover:text-[#115831]"
                  >
                    <span>{p.name}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white border border-[#e2e8e3] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e2e8e3] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#122017]">
                Mandi Prices — {state}
                {district ? ` / ${district}` : ''}
              </h2>
              <p className="text-xs text-[#526358]">
                {source}
                {updatedAt ? ` · Updated ${updatedAt}` : ''}
              </p>
            </div>
            <span className="text-xs text-[#526358] tabular-nums">
              {records.length} {records.length === 1 ? 'record' : 'records'} (₹ / quintal)
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-sm text-[#526358]">Fetching live Agmarknet records…</div>
          ) : records.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#526358]">
              No live mandi records matched these filters. Try broadening the district or commodity selection.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f8faf8] text-xs text-[#526358] border-b border-[#e2e8e3]">
                  <tr>
                    <th className="px-5 py-3 font-medium">District / Market</th>
                    <th className="px-5 py-3 font-medium">Commodity (Variety)</th>
                    <th className="px-5 py-3 font-medium text-right">Min Price</th>
                    <th className="px-5 py-3 font-medium text-right">Max Price</th>
                    <th className="px-5 py-3 font-medium text-right">Modal Price</th>
                    <th className="px-5 py-3 font-medium text-right">Arrival Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2ef]">
                  {records.map((rec, i) => (
                    <tr key={`${rec.market}-${rec.commodity}-${i}`} className="hover:bg-[#f8faf8]">
                      <td className="px-5 py-3">
                        <div className="font-medium text-[#122017]">{rec.market}</div>
                        <div className="text-xs text-[#526358]">{rec.district}</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-[#122017]">{rec.commodity}</div>
                        <div className="text-xs text-[#526358]">
                          {rec.variety} {rec.grade ? `· ${rec.grade}` : ''}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#526358]">
                        {rec.minPrice != null ? `₹${rec.minPrice}` : '—'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#526358]">
                        {rec.maxPrice != null ? `₹${rec.maxPrice}` : '—'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-[#115831]">
                        {rec.modalPrice != null ? `₹${rec.modalPrice}` : '—'}
                      </td>
                      <td className="px-5 py-3 text-right text-xs text-[#526358] tabular-nums">
                        {rec.arrivalDate || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
