import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { DietType, MenuItem } from '../../shared/types';
import { ALLOWED_DIETS, DIET_LABELS, formatINR, INDIAN_CITIES } from '../../shared/rules';

export function MenuPage() {
  const { user, navigate, addItemToCart } = useApp();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [diet, setDiet] = useState<DietType | 'all'>(user?.diet ?? 'all');
  const [maxPrice, setMaxPrice] = useState(1500);
  const [safeOnly, setSafeOnly] = useState(Boolean(user));

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .browseMenu({
        q: query.trim() || undefined,
        city: city !== 'all' ? city : undefined,
        diet: diet !== 'all' ? diet : undefined,
        maxPrice: maxPrice < 1500 ? maxPrice : undefined,
        respectProfile: safeOnly && user ? true : undefined,
      })
      .then((res) => {
        if (!cancelled) setItems(res.items);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, city, diet, maxPrice, safeOnly, user]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE2DD]">
        <div>
          <p className="text-xs text-[#66736D]">Cross-restaurant catalog · Synthetic data</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] mt-1">
            Food menu browser
          </h1>
          <p className="text-sm text-[#4D5853] mt-1.5">
            Compare dishes across all 24 kitchens with dietary classification and allergen disclosures.
          </p>
        </div>
        <p className="text-xs text-[#4D5853] tabular-nums">{items.length} dishes</p>
      </div>

      <div className="py-6 grid grid-cols-1 md:grid-cols-12 gap-3 border-b border-[#DCE2DD]">
        <div className="md:col-span-4 relative">
          <label htmlFor="all-menu-search" className="sr-only">
            Search all dishes
          </label>
          <Search className="w-4 h-4 text-[#66736D] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            id="all-menu-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dosa, biryani, khichdi, rasmalai..."
            className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
          />
        </div>
        <div className="md:col-span-2">
          <select
            aria-label="Filter menu by city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg"
          >
            <option value="all">All cities</option>
            {INDIAN_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            aria-label="Filter menu by diet"
            value={diet}
            onChange={(e) => setDiet(e.target.value as DietType | 'all')}
            className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg"
          >
            <option value="all">All diets</option>
            {ALLOWED_DIETS.map((d) => (
              <option key={d} value={d}>
                {DIET_LABELS[d]}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            aria-label="Filter menu by max price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg"
          >
            <option value={1500}>Any price</option>
            <option value={150}>Under ₹150</option>
            <option value={250}>Under ₹250</option>
            <option value={400}>Under ₹400</option>
          </select>
        </div>
        <div className="md:col-span-2 flex items-center">
          <label className="inline-flex items-center gap-2 text-xs text-[#4D5853] cursor-pointer">
            <input
              type="checkbox"
              checked={safeOnly}
              disabled={!user}
              onChange={(e) => setSafeOnly(e.target.checked)}
              className="accent-[#1B4D3E]"
            />
            My safe profile
          </label>
        </div>
      </div>

      {loading ? (
        <p className="py-12 text-sm text-[#4D5853]">Loading menu items...</p>
      ) : (
        <div className="pt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.slice(0, 60).map((item) => (
            <article key={item.id} className="bg-white border border-[#DCE2DD] rounded-xl p-5 flex flex-col">
              <p className="text-xs text-[#66736D]">
                {DIET_LABELS[item.diet]} · {item.restaurantCity}
                {item.restaurantOpen === false ? ' · Closed' : ''}
              </p>
              <h2 className="text-base font-semibold text-[#141A18] mt-1">{item.name}</h2>
              <button
                type="button"
                onClick={() => navigate(`/restaurants/${item.restaurantId}`)}
                className="text-left text-xs font-medium text-[#1B4D3E] hover:underline mt-0.5 cursor-pointer"
              >
                {item.restaurantName}
              </button>
              <p className="text-xs text-[#4D5853] mt-2 line-clamp-2 flex-1">{item.description}</p>
              <p className="text-[11px] text-[#66736D] mt-2">
                {item.allergens.length > 0
                  ? `Allergens: ${item.allergens.join(', ').replace(/_/g, ' ')}`
                  : 'No listed allergens'}
              </p>
              <div className="mt-4 pt-3 border-t border-[#ECEFEC] flex items-center justify-between">
                <span className="text-sm font-semibold text-[#141A18] tabular-nums">{formatINR(item.price)}</span>
                <button
                  type="button"
                  disabled={item.restaurantOpen === false}
                  onClick={() => void addItemToCart(item.id, 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] disabled:bg-[#C7CEC9] rounded-md cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
