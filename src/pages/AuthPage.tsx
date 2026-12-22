import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sprout, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/Toast.tsx';

const KARNATAKA_DISTRICTS = [
  'Bagalkot', 'Ballari', 'Belagavi', 'Bengaluru', 'Bengaluru Rural',
  'Bidar', 'Chamarajanagar', 'Chikkaballapur', 'Chikkamagaluru', 'Chitradurga',
  'Dakshina Kannada', 'Davanagere', 'Dharwad', 'Gadag', 'Hassan', 'Haveri',
  'Kalaburagi', 'Kodagu', 'Kolar', 'Koppal', 'Mandya', 'Mysuru', 'Raichur',
  'Ramanagara', 'Shivamogga', 'Tumakuru', 'Udupi', 'Uttara Kannada', 'Vijayapura', 'Yadgir',
];

export function AuthPage() {
  const { login, register } = useAuth();
  const { notifySuccess } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [district, setDistrict] = useState('Mysuru');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'kn'>('en');
  const [farmSize, setFarmSize] = useState('');

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(identifier.trim(), loginPassword);
      notifySuccess('Welcome back to KrishiMitra.');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: regPassword,
        district,
        state: 'Karnataka',
        preferredLanguage,
        farmSizeAcres: farmSize ? Number(farmSize) : undefined,
      });
      notifySuccess('Farmer account created successfully.');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white">
      {/* Editorial photography side */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#0f4628]">
        {!bannerFailed ? (
          <img
            src="/src/assets/images/farmer_auth_banner_1797959366170.jpg"
            alt="Green sugarcane and ragi agricultural fields in Karnataka during sunrise"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0f4628] via-[#156f3c] to-[#115831] flex items-center justify-center">
            <Sprout className="w-24 h-24 text-white/25" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#092817]/90 via-[#092817]/35 to-[#092817]/15" />

        <div className="relative z-10 flex flex-col justify-between p-10 text-white w-full">
          <div className="font-display text-xl font-bold tracking-tight">KrishiMitra</div>
          <div className="max-w-lg space-y-4">
            <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight">
              Smart agricultural guidance in English and Kannada.
            </h1>
            <p className="text-sm leading-relaxed text-white/85">
              Connect live weather forecasts, agronomic crop suitability analysis, multilingual RAG advisory, and private farm document storage inside one secure workspace built for Karnataka farmers.
            </p>
            <div className="pt-2 text-xs text-white/75 flex flex-wrap gap-2">
              <span>Live Open-Meteo Weather</span>
              <span aria-hidden="true">·</span>
              <span>Gemini RAG Advisory</span>
              <span aria-hidden="true">·</span>
              <span>Encrypted Document Vault</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form side */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-[#f8faf8]">
        <div className="w-full max-w-md bg-white border border-[#e2e8e3] rounded-xl p-6 sm:p-8">
          <div className="lg:hidden font-display text-lg font-bold text-[#115831] mb-6">
            KrishiMitra
          </div>

          <div className="mb-6">
            <h2 className="font-display text-2xl font-semibold text-[#122017]">
              {mode === 'login' ? 'Sign in to your farm account' : 'Create a farmer account'}
            </h2>
            <p className="mt-1.5 text-sm text-[#526358]">
              {mode === 'login'
                ? 'Access your saved chats, soil reports, and district weather.'
                : 'Your documents and chat history remain strictly isolated to your account.'}
            </p>
          </div>

          {/* Mode toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#f1f4f1] rounded-lg mb-6">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-[#122017] shadow-sm'
                  : 'text-[#526358] hover:text-[#122017]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-[#122017] shadow-sm'
                  : 'text-[#526358] hover:text-[#122017]'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 px-3.5 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-identifier" className="block text-xs font-medium text-[#122017] mb-1.5">
                  Email or 10-digit mobile number
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="farmer@example.com or 9876543210"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#d4ddd6] bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-[#122017] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg border border-[#d4ddd6] bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#526358] hover:text-[#122017]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Signing in…' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium text-[#122017] mb-1">
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ramesh Gowda"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#d4ddd6] bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-[#122017] mb-1">
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#d4ddd6] bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-medium text-[#122017] mb-1">
                    Mobile number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    pattern="[6-9][0-9]{9}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#d4ddd6] bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-district" className="block text-xs font-medium text-[#122017] mb-1">
                    District (Karnataka)
                  </label>
                  <select
                    id="reg-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#d4ddd6] bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                  >
                    {KARNATAKA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-lang" className="block text-xs font-medium text-[#122017] mb-1">
                    Preferred language
                  </label>
                  <select
                    id="reg-lang"
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'kn')}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#d4ddd6] bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                  >
                    <option value="en">English</option>
                    <option value="kn">ಕನ್ನಡ (Kannada)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-medium text-[#122017] mb-1">
                    Password (min 8 chars)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create strong password"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#d4ddd6] bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                  />
                </div>
                <div>
                  <label htmlFor="reg-acres" className="block text-xs font-medium text-[#122017] mb-1">
                    Farm size (acres, opt.)
                  </label>
                  <input
                    id="reg-acres"
                    type="number"
                    min="0.1"
                    max="1000"
                    step="0.1"
                    value={farmSize}
                    onChange={(e) => setFarmSize(e.target.value)}
                    placeholder="e.g. 3.5"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#d4ddd6] bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 py-2.5 px-4 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Creating account…' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
