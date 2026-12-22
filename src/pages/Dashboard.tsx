import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquareText,
  Sprout,
  FolderLock,
  Users,
  Landmark,
  TrendingUp,
  ArrowRight,
  AlertCircle,
  CloudSun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api, extractApiError } from '../services/api.ts';

interface DashboardSummary {
  stats: {
    documentsCount: number;
    chatSessionsCount: number;
    communityPostsCount: number;
    schemesCount: number;
    ragStats: {
      publicKnowledgeChunks: number;
      privateDocumentChunks: number;
    };
  };
  weather: {
    location: { name: string; region: string };
    current: {
      temperatureC: number;
      humidityPercent: number;
      precipitationMm: number;
      windSpeedKmh: number;
      condition: string;
      observedAt: string;
    };
    advisory: string;
  } | null;
  weatherError: string | null;
  latestCrop: {
    topCrop: string;
    suitabilityScore: number;
    inputs: { soilType: string; ph: number; rainfall: number };
    createdAt: string;
  } | null;
  recentPosts: Array<{
    id: string;
    title: string;
    category: string;
    authorName: string;
    authorDistrict: string;
    createdAt: string;
  }>;
  geminiConfigured: boolean;
  mandiApiConfigured: boolean;
}

const SHORTCUTS = [
  {
    to: '/chatbot',
    title: 'AI Farming Chatbot',
    description: 'Ask agricultural questions in English or Kannada grounded in RAG documents.',
    icon: MessageSquareText,
  },
  {
    to: '/crops',
    title: 'Crop Recommendation',
    description: 'Match N, P, K, pH, rainfall, temperature, and soil type to suitable crops.',
    icon: Sprout,
  },
  {
    to: '/documents',
    title: 'Document Vault',
    description: 'Upload soil reports or crop photos securely and query them inside the chatbot.',
    icon: FolderLock,
  },
  {
    to: '/community',
    title: 'Farmer Community',
    description: 'Discuss diseases, irrigation, organic farming, and market trends with peers.',
    icon: Users,
  },
  {
    to: '/schemes',
    title: 'Government Schemes',
    description: 'Browse verified PM-KISAN, PMFBY, FRUITS, and Raitha Mitra official portals.',
    icon: Landmark,
  },
  {
    to: '/mandi',
    title: 'Market Prices',
    description: 'Look up district-level Agmarknet mandi price records across Karnataka.',
    icon: TrendingUp,
  },
];

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroFailed, setHeroFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .get('/dashboard/summary')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load dashboard.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.split(' ')[0] || 'Farmer';

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative rounded-xl overflow-hidden bg-[#0f4628] border border-[#e2e8e3]">
        {!heroFailed ? (
          <img
            src="/src/assets/images/hero_smart_farming_1797959365223.jpg"
            alt="Terraced green paddy fields in Karnataka during morning sunrise"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f4628] to-[#156f3c]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b2e1a]/90 via-[#0b2e1a]/65 to-[#0b2e1a]/25" />

        <div className="relative z-10 px-6 py-8 sm:px-8 sm:py-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 text-white">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-white/80 mb-2">
              {user?.district} · {user?.state}
              {user?.farmSizeAcres ? ` · ${user.farmSizeAcres} acres` : ''}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight tracking-tight">
              Welcome back, {firstName}.
            </h2>
            <p className="mt-2 text-sm text-white/85 max-w-xl leading-relaxed">
              Review live district conditions, ask your multilingual agricultural assistant, or manage soil reports and crop plans for the current season.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/crops')}
              className="px-4 py-2.5 text-sm font-medium text-[#115831] bg-white rounded-lg hover:bg-[#effaf3] transition-colors whitespace-nowrap"
            >
              Run Crop Advisory
            </button>
            <button
              type="button"
              onClick={() => navigate('/chatbot')}
              className="px-4 py-2.5 text-sm font-medium text-white border border-white/40 bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              Open AI Chatbot
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Live Weather Strip */}
      <section aria-label="Live district weather">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-base font-semibold text-[#122017]">
            Live Weather — {data?.weather?.location.name || user?.district}
          </h3>
          <button
            type="button"
            onClick={() => navigate('/weather')}
            className="text-xs font-medium text-[#156f3c] hover:text-[#115831] flex items-center gap-1 whitespace-nowrap"
          >
            <span>Full Forecast</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-white border border-[#e2e8e3] rounded-xl animate-pulse" />
            ))}
          </div>
        ) : data?.weather ? (
          <div className="bg-white border border-[#e2e8e3] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8e3] grid grid-cols-2 lg:grid-cols-4">
            <div className="p-5">
              <div className="text-xs text-[#526358]">Temperature</div>
              <div className="mt-1.5 font-display text-2xl font-semibold text-[#122017] tabular-nums">
                {data.weather.current.temperatureC}°C
              </div>
              <div className="mt-1 text-xs text-[#526358]">{data.weather.current.condition}</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-[#526358]">Humidity</div>
              <div className="mt-1.5 font-display text-2xl font-semibold text-[#122017] tabular-nums">
                {data.weather.current.humidityPercent}%
              </div>
              <div className="mt-1 text-xs text-[#526358]">Relative air moisture</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-[#526358]">Rainfall</div>
              <div className="mt-1.5 font-display text-2xl font-semibold text-[#122017] tabular-nums">
                {data.weather.current.precipitationMm} mm
              </div>
              <div className="mt-1 text-xs text-[#526358]">Current observation</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-[#526358]">Wind Speed</div>
              <div className="mt-1.5 font-display text-2xl font-semibold text-[#122017] tabular-nums">
                {data.weather.current.windSpeedKmh} km/h
              </div>
              <div className="mt-1 text-xs text-[#526358]">Open-Meteo live data</div>
            </div>
          </div>
        ) : (
          <div className="p-5 bg-white border border-[#e2e8e3] rounded-xl text-sm text-[#526358] flex items-center gap-3">
            <CloudSun className="w-5 h-5 text-[#156f3c] shrink-0" />
            <span>{data?.weatherError || 'Live weather is temporarily unavailable for this district.'}</span>
          </div>
        )}
        {data?.weather?.advisory && (
          <p className="mt-2.5 text-xs text-[#526358] leading-relaxed">
            Field advisory: {data.weather.advisory}
          </p>
        )}
      </section>

      {/* Module Shortcuts */}
      <section aria-label="Smart farming modules">
        <h3 className="font-display text-base font-semibold text-[#122017] mb-3">
          Workspace Modules
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SHORTCUTS.map(({ to, title, description, icon: Icon }) => (
            <button
              key={to}
              type="button"
              onClick={() => navigate(to)}
              className="group text-left bg-white border border-[#e2e8e3] rounded-xl p-5 hover:border-[#156f3c]/50 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Icon className="w-5 h-5 text-[#156f3c]" strokeWidth={1.75} />
                  <ArrowRight className="w-4 h-4 text-[#9aa89e] group-hover:text-[#156f3c] transition-colors" />
                </div>
                <h4 className="font-display text-base font-semibold text-[#122017]">{title}</h4>
                <p className="mt-1.5 text-sm text-[#526358] leading-relaxed">{description}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Bottom Split: Account Activity & Recent Community */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#e2e8e3] rounded-xl p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-[#122017] mb-4">
            Your Farm Workspace
          </h3>
          <dl className="divide-y divide-[#eef2ef] text-sm">
            <div className="py-3 flex items-center justify-between">
              <dt className="text-[#526358]">Private documents indexed</dt>
              <dd className="font-mono font-semibold text-[#122017] tabular-nums">
                {data?.stats.documentsCount ?? '—'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-[#526358]">Saved chatbot conversations</dt>
              <dd className="font-mono font-semibold text-[#122017] tabular-nums">
                {data?.stats.chatSessionsCount ?? '—'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-[#526358]">Public knowledge chunks</dt>
              <dd className="font-mono font-semibold text-[#122017] tabular-nums">
                {data?.stats.ragStats.publicKnowledgeChunks ?? '—'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-[#526358]">Official schemes listed</dt>
              <dd className="font-mono font-semibold text-[#122017] tabular-nums">
                {data?.stats.schemesCount ?? '—'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between">
              <dt className="text-[#526358]">Latest crop advisory</dt>
              <dd className="font-medium text-[#122017] text-right">
                {data?.latestCrop
                  ? `${data.latestCrop.topCrop} (${data.latestCrop.suitabilityScore}%)`
                  : 'None saved yet'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#e2e8e3] rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-[#122017]">
              Recent Community Discussions
            </h3>
            <button
              type="button"
              onClick={() => navigate('/community')}
              className="text-xs font-medium text-[#156f3c] hover:text-[#115831] whitespace-nowrap"
            >
              View All
            </button>
          </div>

          {data?.recentPosts && data.recentPosts.length > 0 ? (
            <div className="divide-y divide-[#eef2ef]">
              {data.recentPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => navigate('/community')}
                  className="w-full text-left py-3.5 hover:bg-[#f8faf8] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="text-xs text-[#526358] mb-1">
                    {post.category} · {post.authorName}, {post.authorDistrict}
                  </div>
                  <div className="text-sm font-semibold text-[#122017]">{post.title}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-[#526358] mb-3">
                No community posts yet. Start the first discussion with fellow farmers.
              </p>
              <button
                type="button"
                onClick={() => navigate('/community')}
                className="px-4 py-2 text-xs font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831]"
              >
                Create Discussion
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
