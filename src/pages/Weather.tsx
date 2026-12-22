import React, { useCallback, useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Search, AlertCircle, CloudSun, RefreshCw } from 'lucide-react';
import { api, extractApiError } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface WeatherData {
  location: {
    name: string;
    region: string;
    country: string;
    latitude: number;
    longitude: number;
  };
  current: {
    temperatureC: number;
    feelsLikeC: number;
    humidityPercent: number;
    precipitationMm: number;
    windSpeedKmh: number;
    condition: string;
    observedAt: string;
  };
  daily: Array<{
    date: string;
    tempMaxC: number;
    tempMinC: number;
    precipitationSumMm: number;
    precipitationProbPercent: number;
    condition: string;
  }>;
  hourly: Array<{
    time: string;
    temperatureC: number;
    humidityPercent: number;
    precipitationMm: number;
  }>;
  source: string;
  advisory: string;
}

const QUICK_DISTRICTS = ['Mysuru', 'Bengaluru', 'Mandya', 'Dharwad', 'Belagavi', 'Kalaburagi', 'Shivamogga', 'Hassan'];

export function Weather() {
  const { user } = useAuth();
  const [query, setQuery] = useState(user?.district || 'Mysuru');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = useCallback(async (location: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/weather', { params: { location } });
      setWeather(res.data.weather);
    } catch (err) {
      setWeather(null);
      setError(extractApiError(err, 'Unable to load live weather data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(user?.district || 'Mysuru');
  }, [loadWeather, user?.district]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) loadWeather(query.trim());
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <section className="bg-white border border-[#e2e8e3] rounded-xl p-5 space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#526358] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search district or city (e.g. Mysuru, Mandya, Hubballi)"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-[#d4ddd6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-60 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Check Weather</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_DISTRICTS.map((dist) => (
            <button
              key={dist}
              type="button"
              onClick={() => {
                setQuery(dist);
                loadWeather(dist);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                weather?.location.name.toLowerCase() === dist.toLowerCase()
                  ? 'bg-[#effaf3] border-[#b2e4c4] text-[#115831]'
                  : 'bg-[#f8faf8] border-[#e2e8e3] text-[#526358] hover:text-[#122017]'
              }`}
            >
              {dist}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loading && !weather && (
        <div className="space-y-4">
          <div className="h-32 bg-white border border-[#e2e8e3] rounded-xl animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="h-64 bg-white border border-[#e2e8e3] rounded-xl animate-pulse" />
            <div className="h-64 bg-white border border-[#e2e8e3] rounded-xl animate-pulse" />
          </div>
        </div>
      )}

      {weather && (
        <>
          {/* Current Conditions */}
          <section className="bg-white border border-[#e2e8e3] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#eef2ef] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CloudSun className="w-5 h-5 text-[#156f3c]" />
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#122017]">
                    {weather.location.name}
                    {weather.location.region ? `, ${weather.location.region}` : ''}
                  </h2>
                  <p className="text-xs text-[#526358] tabular-nums">
                    {weather.source} · Coordinates {weather.location.latitude.toFixed(2)},{' '}
                    {weather.location.longitude.toFixed(2)} · Observed{' '}
                    {weather.current.observedAt.replace('T', ' ')}
                  </p>
                </div>
              </div>
              <div className="text-sm font-medium text-[#115831]">{weather.current.condition}</div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#eef2ef]">
              <div className="p-5">
                <div className="text-xs text-[#526358]">Temperature</div>
                <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#122017]">
                  {weather.current.temperatureC}°C
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#526358]">Feels Like</div>
                <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#122017]">
                  {weather.current.feelsLikeC}°C
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#526358]">Humidity</div>
                <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#122017]">
                  {weather.current.humidityPercent}%
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#526358]">Rainfall</div>
                <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#122017]">
                  {weather.current.precipitationMm} mm
                </div>
              </div>
              <div className="p-5 col-span-2 lg:col-span-1">
                <div className="text-xs text-[#526358]">Wind Speed</div>
                <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#122017]">
                  {weather.current.windSpeedKmh} km/h
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-[#f8faf8] border-t border-[#eef2ef] text-xs text-[#526358]">
              <strong className="text-[#122017]">Field Advisory:</strong> {weather.advisory}
            </div>
          </section>

          {/* Charts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#e2e8e3] rounded-xl p-5">
              <h3 className="font-display text-sm font-semibold text-[#122017] mb-1">
                24-Hour Temperature Trend (°C)
              </h3>
              <p className="text-xs text-[#526358] mb-4">Hourly live forecast from Open-Meteo</p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weather.hourly}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2ef" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#526358' }} interval={3} />
                    <YAxis tick={{ fontSize: 11, fill: '#526358' }} unit="°" />
                    <Tooltip
                      contentStyle={{
                        borderColor: '#e2e8e3',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="temperatureC"
                      name="Temp (°C)"
                      stroke="#156f3c"
                      fill="#d8f2e1"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#e2e8e3] rounded-xl p-5">
              <h3 className="font-display text-sm font-semibold text-[#122017] mb-1">
                24-Hour Rainfall Forecast (mm)
              </h3>
              <p className="text-xs text-[#526358] mb-4">Expected hourly precipitation volume</p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weather.hourly}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2ef" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#526358' }} interval={3} />
                    <YAxis tick={{ fontSize: 11, fill: '#526358' }} />
                    <Tooltip
                      contentStyle={{
                        borderColor: '#e2e8e3',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="precipitationMm"
                      name="Rainfall (mm)"
                      fill="#1b8a4b"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* 7-Day Forecast Table */}
          <section className="bg-white border border-[#e2e8e3] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e2e8e3]">
              <h3 className="font-display text-base font-semibold text-[#122017]">
                7-Day Forecast
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f8faf8] text-xs text-[#526358] border-b border-[#e2e8e3]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Condition</th>
                    <th className="px-5 py-3 font-medium text-right">Min / Max</th>
                    <th className="px-5 py-3 font-medium text-right">Rain Prob.</th>
                    <th className="px-5 py-3 font-medium text-right">Rainfall</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2ef]">
                  {weather.daily.map((day) => (
                    <tr key={day.date} className="hover:bg-[#f8faf8]">
                      <td className="px-5 py-3 font-medium text-[#122017] tabular-nums whitespace-nowrap">
                        {new Date(`${day.date}T00:00:00`).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                        })}
                      </td>
                      <td className="px-5 py-3 text-[#526358]">{day.condition}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#122017]">
                        {day.tempMinC}° / {day.tempMaxC}°C
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#526358]">
                        {day.precipitationProbPercent}%
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#115831]">
                        {day.precipitationSumMm} mm
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
