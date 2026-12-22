import React, { useEffect, useState } from 'react';
import { ExternalLink, Search, AlertCircle } from 'lucide-react';
import { api, extractApiError } from '../services/api.ts';

interface SchemeItem {
  id: string;
  name: string;
  authority: string;
  category: string;
  description: string;
  eligibility: string;
  benefits: string;
  applicationProcess: string;
  officialUrl: string;
  verificationStatus: string;
}

const AUTHORITIES = ['All', 'Government of India', 'Government of Karnataka'];
const CATEGORIES = [
  'All',
  'Income Support',
  'Crop Insurance',
  'Soil & Inputs',
  'Irrigation',
  'Market Access',
  'Credit & Machinery',
];

export function GovernmentSchemes() {
  const [schemes, setSchemes] = useState<SchemeItem[]>([]);
  const [note, setNote] = useState('');
  const [authority, setAuthority] = useState('All');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .get('/schemes', {
        params: {
          authority: authority !== 'All' ? authority : undefined,
          category: category !== 'All' ? category : undefined,
          q: search.trim() || undefined,
        },
      })
      .then((res) => {
        if (!active) return;
        setSchemes(res.data.schemes || []);
        setNote(res.data.sourcesVerifiedNote || '');
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load schemes.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authority, category, search]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#e2e8e3] rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#526358] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search schemes by name or keyword…"
              className="w-full pl-10 pr-4 py-2 text-sm border border-[#d4ddd6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
              aria-label="Filter by government authority"
              className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white"
            >
              {AUTHORITIES.map((a) => (
                <option key={a} value={a}>
                  {a === 'All' ? 'All Authorities' : a}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by scheme category"
              className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>
        </div>
        {note && <p className="text-xs text-[#526358] leading-relaxed">{note}</p>}
      </section>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 bg-white border border-[#e2e8e3] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : schemes.length === 0 ? (
        <div className="p-10 bg-white border border-[#e2e8e3] rounded-xl text-center text-sm text-[#526358]">
          No government schemes matched your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {schemes.map((s) => (
            <article
              key={s.id}
              className="bg-white border border-[#e2e8e3] rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div>
                  <div className="text-xs text-[#526358]">
                    {s.authority} · {s.category} · {s.verificationStatus}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#122017] mt-1">
                    {s.name}
                  </h3>
                </div>
                <p className="text-sm text-[#526358] leading-relaxed">{s.description}</p>
                <dl className="space-y-2.5 pt-3 border-t border-[#eef2ef] text-xs leading-relaxed">
                  <div>
                    <dt className="font-semibold text-[#122017]">Eligibility</dt>
                    <dd className="text-[#526358] mt-0.5">{s.eligibility}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#122017]">Benefits</dt>
                    <dd className="text-[#526358] mt-0.5">{s.benefits}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#122017]">Application Process</dt>
                    <dd className="text-[#526358] mt-0.5">{s.applicationProcess}</dd>
                  </div>
                </dl>
              </div>

              <div className="pt-3 border-t border-[#eef2ef]">
                <a
                  href={s.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#156f3c] hover:text-[#115831]"
                >
                  <span>Visit Official Government Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
