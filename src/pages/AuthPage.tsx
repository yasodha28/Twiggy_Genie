import React, { useState } from 'react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ALLOWED_DIETS, COMMON_ALLERGENS, DIET_LABELS, INDIAN_CITIES } from '../../shared/rules';
import type { DietType } from '../../shared/types';

export function AuthPage() {
  const { setSession, navigate, notify } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Extra register fields
  const [name, setName] = useState('');
  const [diet, setDiet] = useState<DietType>('veg');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [city, setCity] = useState('Coimbatore');
  const [deliveryAddress, setDeliveryAddress] = useState('42 DB Road, RS Puram, Coimbatore');
  const [budget, setBudget] = useState(500);

  const toggleAllergen = (a: string) => {
    setAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login(email, password);
        await setSession(res.user, res.token);
        notify(`Welcome back, ${res.user.name}.`, 'success');
      } else {
        const res = await api.register({
          name,
          email,
          password,
          diet,
          allergens,
          city,
          deliveryAddress,
          budget,
        });
        await setSession(res.user, res.token);
        notify(`Account created for ${res.user.name}.`, 'success');
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const signInDemo = async (demoEmail: string, demoPass: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(demoEmail, demoPass);
      await setSession(res.user, res.token);
      notify(`Signed in to demo profile: ${res.user.name}.`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-5">
        <p className="text-xs font-medium text-[#4D5853] mb-2">Account & Preferences</p>
        <h1 className="font-display text-3xl font-semibold text-[#141A18]">
          {mode === 'login' ? 'Sign in to Twiggy Genie' : 'Create your dining profile'}
        </h1>
        <p className="text-sm leading-relaxed text-[#4D5853] mt-3">
          Sessions are authenticated via SHA-256 hashed Bearer tokens held only in memory. Your
          dietary and allergen restrictions follow every web order and MCP assistant tool call.
        </p>

        <div className="mt-8 border-t border-[#DCE2DD] pt-6 space-y-3">
          <p className="text-xs font-semibold text-[#141A18]">Quick competition demo accounts</p>
          <button
            type="button"
            disabled={loading}
            onClick={() => void signInDemo('demo@twiggygenie.local', 'TwiggyDemo#2026')}
            className="w-full text-left px-4 py-3 bg-white border border-[#DCE2DD] hover:border-[#1B4D3E] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            <p className="text-sm font-semibold text-[#141A18]">Priya Sundaram — Demo</p>
            <p className="text-xs text-[#4D5853] mt-0.5">Vegetarian · Coimbatore · Budget ₹500</p>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void signInDemo('jain.demo@twiggygenie.local', 'TwiggyJain#2026')}
            className="w-full text-left px-4 py-3 bg-white border border-[#DCE2DD] hover:border-[#1B4D3E] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            <p className="text-sm font-semibold text-[#141A18]">Aarav Mehta — Demo</p>
            <p className="text-xs text-[#4D5853] mt-0.5">Jain · Peanut Allergy · Coimbatore</p>
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white border border-[#DCE2DD] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-1 p-1 bg-[#EFF2EE] rounded-lg mb-6 w-fit">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              mode === 'login' ? 'bg-white text-[#141A18] shadow-xs' : 'text-[#4D5853] hover:text-[#141A18]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              mode === 'register' ? 'bg-white text-[#141A18] shadow-xs' : 'text-[#4D5853] hover:text-[#141A18]'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-4 px-4 py-3 rounded-lg bg-[#FBF0F0] border border-[#EBC7C7] text-xs text-[#9F2A2A]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#141A18] mb-1">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Karthik Raman"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#141A18] mb-1">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#141A18] mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          {mode === 'register' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label htmlFor="auth-diet" className="block text-xs font-medium text-[#141A18] mb-1">
                    Dietary preference
                  </label>
                  <select
                    id="auth-diet"
                    value={diet}
                    onChange={(e) => setDiet(e.target.value as DietType)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  >
                    {ALLOWED_DIETS.map((d) => (
                      <option key={d} value={d}>
                        {DIET_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="auth-city" className="block text-xs font-medium text-[#141A18] mb-1">
                    City
                  </label>
                  <select
                    id="auth-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  >
                    {INDIAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="auth-address" className="block text-xs font-medium text-[#141A18] mb-1">
                    Delivery address
                  </label>
                  <input
                    id="auth-address"
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
                <div>
                  <label htmlFor="auth-budget" className="block text-xs font-medium text-[#141A18] mb-1">
                    Budget (₹)
                  </label>
                  <input
                    id="auth-budget"
                    type="number"
                    min={100}
                    max={25000}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg tabular-nums focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#141A18] mb-2">
                  Declared allergens (strictly blocked)
                </span>
                <div className="flex flex-wrap gap-2">
                  {COMMON_ALLERGENS.map((a) => {
                    const selected = allergens.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleAllergen(a)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                            : 'bg-white text-[#4D5853] border-[#DCE2DD] hover:border-[#1B4D3E]'
                        }`}
                      >
                        {a.replace(/_/g, ' ')}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg transition-colors cursor-pointer disabled:opacity-60 mt-2"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
