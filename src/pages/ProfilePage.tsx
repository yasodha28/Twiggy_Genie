import React, { useState } from 'react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ALLOWED_DIETS, COMMON_ALLERGENS, DIET_LABELS, INDIAN_CITIES } from '../../shared/rules';
import type { DietType } from '../../shared/types';

export function ProfilePage() {
  const { user, updateUser, navigate, notify, setSession } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [diet, setDiet] = useState<DietType>(user?.diet || 'veg');
  const [allergens, setAllergens] = useState<string[]>(user?.allergens || []);
  const [city, setCity] = useState(user?.city || 'Coimbatore');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.deliveryAddress || '');
  const [budget, setBudget] = useState(user?.budget || 500);
  const [saving, setSaving] = useState(false);

  // Eval token generator state
  const [evalDiet, setEvalDiet] = useState<DietType>('veg');
  const [evalCity, setEvalCity] = useState('Coimbatore');
  const [evalBudget, setEvalBudget] = useState(500);
  const [evalAllergens, setEvalAllergens] = useState<string[]>([]);
  const [evalTokenOutput, setEvalTokenOutput] = useState<{ token: string; email: string } | null>(null);
  const [generatingToken, setGeneratingToken] = useState(false);

  const toggleAllergen = (a: string, list: string[], setter: (next: string[]) => void) => {
    setter(list.includes(a) ? list.filter((x) => x !== a) : [...list, a]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const res = await api.updateProfile({
        name,
        diet,
        allergens,
        city,
        deliveryAddress,
        budget,
      });
      updateUser(res.user);
      notify('Preferences saved and active on MCP server.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateEvalToken = async () => {
    setGeneratingToken(true);
    try {
      const res = await api.createEvalToken({
        diet: evalDiet,
        allergens: evalAllergens,
        city: evalCity,
        budget: evalBudget,
      });
      setEvalTokenOutput({ token: res.token, email: res.user.email });
      notify('Evaluation Bearer token generated via POST /api/eval/token.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to generate eval token.', 'error');
    } finally {
      setGeneratingToken(false);
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="border-b border-[#DCE2DD] pb-5">
        <p className="text-xs text-[#66736D]">Safety constraints & defaults</p>
        <h1 className="font-display text-3xl font-semibold text-[#141A18] mt-1">
          Profile & preferences
        </h1>
      </div>

      {!user ? (
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-8 text-center">
          <p className="text-sm text-[#4D5853]">Sign in to edit your personal dietary preferences, or generate an evaluation token below.</p>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] rounded-lg cursor-pointer"
          >
            Sign In
          </button>
        </div>
      ) : (
        <form onSubmit={handleSave} className="bg-white border border-[#DCE2DD] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pref-name" className="block text-xs font-medium text-[#141A18] mb-1">
                Full name
              </label>
              <input
                id="pref-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE2DD] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="pref-email" className="block text-xs font-medium text-[#141A18] mb-1">
                Account email
              </label>
              <input
                id="pref-email"
                type="email"
                disabled
                value={user.email}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE2DD] rounded-lg bg-[#EFF2EE] text-[#66736D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pref-diet" className="block text-xs font-medium text-[#141A18] mb-1">
                Dietary restriction
              </label>
              <select
                id="pref-diet"
                value={diet}
                onChange={(e) => setDiet(e.target.value as DietType)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE2DD] rounded-lg bg-white"
              >
                {ALLOWED_DIETS.map((d) => (
                  <option key={d} value={d}>
                    {DIET_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pref-city" className="block text-xs font-medium text-[#141A18] mb-1">
                Default city
              </label>
              <select
                id="pref-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE2DD] rounded-lg bg-white"
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pref-budget" className="block text-xs font-medium text-[#141A18] mb-1">
                Budget cap (₹)
              </label>
              <input
                id="pref-budget"
                type="number"
                min={100}
                max={25000}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE2DD] rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pref-address" className="block text-xs font-medium text-[#141A18] mb-1">
              Default delivery address
            </label>
            <input
              id="pref-address"
              type="text"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE2DD] rounded-lg"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#141A18] mb-2">Declared allergens</span>
            <div className="flex flex-wrap gap-2">
              {COMMON_ALLERGENS.map((a) => {
                const selected = allergens.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAllergen(a, allergens, setAllergens)}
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

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save preferences'}
          </button>
        </form>
      )}

      {/* Evaluation Token Endpoint Tester */}
      <section className="bg-white border border-[#DCE2DD] rounded-xl p-6 sm:p-8 space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#141A18]">
            Competition evaluation token (<code className="font-mono text-sm">POST /api/eval/token</code>)
          </h2>
          <p className="text-xs text-[#4D5853] mt-1">
            Mint an isolated Bearer token bound to specific dietary, allergen, city, and budget rules for external MCP clients or graders.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select
            aria-label="Eval token diet"
            value={evalDiet}
            onChange={(e) => setEvalDiet(e.target.value as DietType)}
            className="px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg bg-white"
          >
            {ALLOWED_DIETS.map((d) => (
              <option key={d} value={d}>
                {DIET_LABELS[d]} ({d})
              </option>
            ))}
          </select>
          <select
            aria-label="Eval token city"
            value={evalCity}
            onChange={(e) => setEvalCity(e.target.value)}
            className="px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg bg-white"
          >
            {INDIAN_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            aria-label="Eval token budget"
            value={evalBudget}
            onChange={(e) => setEvalBudget(Number(e.target.value))}
            className="px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg tabular-nums"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {COMMON_ALLERGENS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => toggleAllergen(a, evalAllergens, setEvalAllergens)}
              className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                evalAllergens.includes(a)
                  ? 'bg-[#141A18] text-white border-[#141A18]'
                  : 'bg-white text-[#4D5853] border-[#DCE2DD]'
              }`}
            >
              {a.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={generatingToken}
            onClick={() => void handleGenerateEvalToken()}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg cursor-pointer"
          >
            {generatingToken ? 'Generating...' : 'Generate eval token'}
          </button>
          {evalTokenOutput && (
            <button
              type="button"
              onClick={async () => {
                const res = await api.createEvalToken({
                  diet: evalDiet,
                  allergens: evalAllergens,
                  city: evalCity,
                  budget: evalBudget,
                });
                await setSession(res.user, res.token);
                notify('Switched active browser session to new eval profile.', 'success');
              }}
              className="px-4 py-2 text-xs font-medium bg-white border border-[#DCE2DD] rounded-lg cursor-pointer"
            >
              Switch to fresh eval session
            </button>
          )}
        </div>

        {evalTokenOutput && (
          <div className="bg-[#EFF2EE] rounded-lg p-4 text-xs font-mono break-all text-[#141A18]">
            <p className="font-sans text-[#4D5853] mb-1">Issued for {evalTokenOutput.email}:</p>
            <p>{evalTokenOutput.token}</p>
          </div>
        )}
      </section>
    </div>
  );
}
