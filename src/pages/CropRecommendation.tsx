import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { AlertCircle, Sprout } from 'lucide-react';
import { api, extractApiError } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/Toast.tsx';

const SOIL_TYPES = [
  'Red Loam',
  'Black Cotton',
  'Alluvial',
  'Clay Loam',
  'Sandy Loam',
  'Laterite',
] as const;

interface CropRec {
  crop: string;
  kannadaName: string;
  season: string;
  suitabilityPercent: number;
  factorScores: {
    soilTypeMatch: boolean;
    nitrogenScore: number;
    phosphorusScore: number;
    potassiumScore: number;
    phScore: number;
    rainfallScore: number;
    temperatureScore: number;
  };
  explanation: string;
  cultivation: string;
  irrigation: string;
  fertilizer: string;
  sourceNote: string;
}

interface CropResponse {
  methodology: string;
  disclaimer: string;
  recommendations: CropRec[];
  aiFieldNotes: string | null;
  aiEnhanced: boolean;
}

interface HistoryRow {
  id: string;
  topCrop: string;
  suitabilityScore: number;
  inputs: {
    soilType: string;
    ph: number;
    rainfall: number;
    temperature: number;
  };
  createdAt: string;
}

export function CropRecommendation() {
  const { user } = useAuth();
  const { notifyError } = useToast();

  const [nitrogen, setNitrogen] = useState('70');
  const [phosphorus, setPhosphorus] = useState('45');
  const [potassium, setPotassium] = useState('40');
  const [ph, setPh] = useState('6.4');
  const [rainfall, setRainfall] = useState('750');
  const [temperature, setTemperature] = useState('26');
  const [soilType, setSoilType] = useState<(typeof SOIL_TYPES)[number]>('Red Loam');
  const [language, setLanguage] = useState<'en' | 'kn'>(user?.preferredLanguage || 'en');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CropResponse | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [imgFailed, setImgFailed] = useState(false);

  const loadHistory = async () => {
    try {
      const res = await api.get('/crops/history');
      setHistory(res.data.history || []);
    } catch {
      // non-blocking
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post('/crops/recommend', {
        nitrogen: Number(nitrogen),
        phosphorus: Number(phosphorus),
        potassium: Number(potassium),
        ph: Number(ph),
        rainfall: Number(rainfall),
        temperature: Number(temperature),
        soilType,
        language,
      });
      setResult(res.data);
      loadHistory();
    } catch (err) {
      const msg = extractApiError(err, 'Could not calculate crop recommendation.');
      setError(msg);
      notifyError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const topRec = result?.recommendations[0];
  const chartData = topRec
    ? [
        { factor: 'Nitrogen', score: topRec.factorScores.nitrogenScore },
        { factor: 'Phosphorus', score: topRec.factorScores.phosphorusScore },
        { factor: 'Potassium', score: topRec.factorScores.potassiumScore },
        { factor: 'Soil pH', score: topRec.factorScores.phScore },
        { factor: 'Rainfall', score: topRec.factorScores.rainfallScore },
        { factor: 'Temp', score: topRec.factorScores.temperatureScore },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#e2e8e3] rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="font-display text-lg font-semibold text-[#122017]">
              Soil & Climate Parameters
            </h2>
            <p className="mt-1 text-xs text-[#526358]">
              Enter values from your Soil Health Card and local rainfall/temperature averages.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="crop-n" className="block text-xs font-medium text-[#122017] mb-1">
                Nitrogen N (kg/ha)
              </label>
              <input
                id="crop-n"
                type="number"
                required
                min="0"
                max="500"
                step="1"
                value={nitrogen}
                onChange={(e) => setNitrogen(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
              />
            </div>
            <div>
              <label htmlFor="crop-p" className="block text-xs font-medium text-[#122017] mb-1">
                Phosphorus P (kg/ha)
              </label>
              <input
                id="crop-p"
                type="number"
                required
                min="0"
                max="300"
                step="1"
                value={phosphorus}
                onChange={(e) => setPhosphorus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
              />
            </div>
            <div>
              <label htmlFor="crop-k" className="block text-xs font-medium text-[#122017] mb-1">
                Potassium K (kg/ha)
              </label>
              <input
                id="crop-k"
                type="number"
                required
                min="0"
                max="400"
                step="1"
                value={potassium}
                onChange={(e) => setPotassium(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="crop-ph" className="block text-xs font-medium text-[#122017] mb-1">
                Soil pH (3.5 – 10.0)
              </label>
              <input
                id="crop-ph"
                type="number"
                required
                min="3.5"
                max="10"
                step="0.1"
                value={ph}
                onChange={(e) => setPh(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
              />
            </div>
            <div>
              <label htmlFor="crop-rain" className="block text-xs font-medium text-[#122017] mb-1">
                Rainfall (mm)
              </label>
              <input
                id="crop-rain"
                type="number"
                required
                min="50"
                max="5000"
                step="10"
                value={rainfall}
                onChange={(e) => setRainfall(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
              />
            </div>
            <div>
              <label htmlFor="crop-temp" className="block text-xs font-medium text-[#122017] mb-1">
                Temperature (°C)
              </label>
              <input
                id="crop-temp"
                type="number"
                required
                min="5"
                max="50"
                step="0.5"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="crop-soil" className="block text-xs font-medium text-[#122017] mb-1">
                Soil Type
              </label>
              <select
                id="crop-soil"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value as (typeof SOIL_TYPES)[number])}
                className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="crop-lang" className="block text-xs font-medium text-[#122017] mb-1">
                Field Notes Language
              </label>
              <select
                id="crop-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'kn')}
                className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
              >
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Evaluating suitability…' : 'Recommend Suitable Crops'}
          </button>
        </form>

        {/* Visual Methodology Card */}
        <div className="lg:col-span-5 bg-white border border-[#e2e8e3] rounded-xl overflow-hidden flex flex-col">
          <div className="h-48 sm:h-52 relative bg-[#115831]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/crop_soil_analysis_1797959366183.jpg"
                alt="Farmer holding fertile dark soil with young green seedling"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Sprout className="w-12 h-12 text-white/40" />
              </div>
            )}
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#122017]">
                Transparent Agronomic Rule Engine
              </h3>
              <p className="mt-1.5 text-xs text-[#526358] leading-relaxed">
                This tool scores 14 major Karnataka and Indian crops using weighted agronomic interval matching across ICAR and UAS Bengaluru reference ranges for soil type (22%), pH (16%), rainfall (16%), temperature (14%), and N-P-K (32%).
              </p>
            </div>
            <p className="text-xs text-[#526358] pt-3 border-t border-[#eef2ef]">
              Optional AI field notes refine guidance for your inputs in English or Kannada when Gemini is configured. Always verify final doses with your Soil Health Card.
            </p>
          </div>
        </div>
      </div>

      {/* Results */}
      {result && topRec && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Top recommendation details */}
            <div className="lg:col-span-7 bg-white border border-[#e2e8e3] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#eef2ef]">
                <div>
                  <div className="text-xs text-[#526358]">Top Recommended Crop · {topRec.season}</div>
                  <h3 className="font-display text-2xl font-semibold text-[#122017] mt-0.5">
                    {topRec.crop}{' '}
                    <span className="font-normal text-[#526358] text-lg">({topRec.kannadaName})</span>
                  </h3>
                </div>
                <div className="text-right">
                  <div className="font-mono text-2xl font-semibold text-[#156f3c] tabular-nums">
                    {topRec.suitabilityPercent}%
                  </div>
                  <div className="text-xs text-[#526358]">Suitability match</div>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <h4 className="font-semibold text-[#122017] text-xs mb-1">Why this crop fits</h4>
                  <p className="text-[#526358] leading-relaxed">{topRec.explanation}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-[#122017] text-xs mb-1">Cultivation guidance</h4>
                  <p className="text-[#526358] leading-relaxed">{topRec.cultivation}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-[#122017] text-xs mb-1">Irrigation guidance</h4>
                  <p className="text-[#526358] leading-relaxed">{topRec.irrigation}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-[#122017] text-xs mb-1">Fertilizer suggestions</h4>
                  <p className="text-[#526358] leading-relaxed">{topRec.fertilizer}</p>
                </div>
              </div>

              {result.aiFieldNotes && (
                <div className="pt-4 border-t border-[#eef2ef]">
                  <h4 className="font-semibold text-[#122017] text-xs mb-1">
                    {result.aiEnhanced ? 'Additional AI Field Notes' : 'Field Summary'}
                  </h4>
                  <p className="text-sm text-[#526358] whitespace-pre-wrap leading-relaxed">
                    {result.aiFieldNotes}
                  </p>
                </div>
              )}

              <p className="text-xs text-[#526358] pt-2 border-t border-[#eef2ef]">
                Reference: {topRec.sourceNote} {result.disclaimer}
              </p>
            </div>

            {/* Factor Alignment Chart */}
            <div className="lg:col-span-5 bg-white border border-[#e2e8e3] rounded-xl p-5 sm:p-6 flex flex-col">
              <h3 className="font-display text-base font-semibold text-[#122017] mb-1">
                Parameter Alignment Breakdown
              </h3>
              <p className="text-xs text-[#526358] mb-4">
                How closely each input matches {topRec.crop} reference ranges (soil match:{' '}
                {topRec.factorScores.soilTypeMatch ? 'Matched' : 'Partial'}).
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eef2ef" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#526358' }} />
                    <YAxis
                      type="category"
                      dataKey="factor"
                      width={80}
                      tick={{ fontSize: 12, fill: '#122017' }}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [`${val}%`, 'Match']}
                      contentStyle={{
                        borderColor: '#e2e8e3',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="score" fill="#156f3c" radius={[0, 4, 4, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Alternative crops table */}
          <div className="bg-white border border-[#e2e8e3] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e2e8e3]">
              <h3 className="font-display text-base font-semibold text-[#122017]">
                Alternative Suitable Crops
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f8faf8] text-xs text-[#526358] border-b border-[#e2e8e3]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Crop</th>
                    <th className="px-5 py-3 font-medium">Season</th>
                    <th className="px-5 py-3 font-medium">Soil Match</th>
                    <th className="px-5 py-3 font-medium text-right">Suitability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2ef]">
                  {result.recommendations.slice(1).map((rec) => (
                    <tr key={rec.crop} className="hover:bg-[#f8faf8]">
                      <td className="px-5 py-3.5 font-medium text-[#122017]">
                        {rec.crop}{' '}
                        <span className="font-normal text-[#526358]">({rec.kannadaName})</span>
                      </td>
                      <td className="px-5 py-3.5 text-[#526358]">{rec.season}</td>
                      <td className="px-5 py-3.5 text-[#526358]">
                        {rec.factorScores.soilTypeMatch ? 'Matched' : 'Alternative soil'}
                      </td>
                      <td className="px-5 py-3.5 font-mono font-semibold text-[#115831] text-right tabular-nums">
                        {rec.suitabilityPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* History */}
      {history.length > 0 && (
        <section className="bg-white border border-[#e2e8e3] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e2e8e3]">
            <h3 className="font-display text-base font-semibold text-[#122017]">
              Recent Saved Assessments
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f8faf8] text-xs text-[#526358] border-b border-[#e2e8e3]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Date</th>
                  <th className="px-5 py-2.5 font-medium">Soil Type</th>
                  <th className="px-5 py-2.5 font-medium text-right">pH</th>
                  <th className="px-5 py-2.5 font-medium text-right">Rainfall</th>
                  <th className="px-5 py-2.5 font-medium">Top Crop</th>
                  <th className="px-5 py-2.5 font-medium text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2ef]">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="px-5 py-3 text-xs text-[#526358] tabular-nums">
                      {new Date(h.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-5 py-3 text-[#122017]">{h.inputs.soilType}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{h.inputs.ph}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {h.inputs.rainfall} mm
                    </td>
                    <td className="px-5 py-3 font-medium text-[#122017]">{h.topCrop}</td>
                    <td className="px-5 py-3 text-right font-mono text-[#115831] tabular-nums">
                      {h.suitabilityScore}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
