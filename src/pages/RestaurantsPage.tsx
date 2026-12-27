import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { DietType, Restaurant } from '../../shared/types';
import { ALLOWED_DIETS, DIET_LABELS, formatINR, INDIAN_CITIES } from '../../shared/rules';
import { FoodImage } from '../components/FoodImage';

const CUISINES = ['all', 'South Indian', 'North Indian', 'Biryani', 'Jain', 'Healthy', 'Desserts', 'Kerala'];

export function RestaurantsPage() {
  const { user, navigate } = useApp();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [cuisine, setCuisine] = useState('all');
  const [diet, setDiet] = useState<DietType | 'all'>(user?.diet ?? 'all');
  const [maxBudget, setMaxBudget] = useState<number>(1500);
  const [minRating, setMinRating] = useState<number>(0);
  const [maxDeliveryMin, setMaxDeliveryMin] = useState<number>(60);
  const [openOnly, setOpenOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getRestaurants({
        q: query.trim() || undefined,
        city: city !== 'all' ? city : undefined,
        cuisine: cuisine !== 'all' ? cuisine : undefined,
        diet: diet !== 'all' ? diet : undefined,
        maxBudget: maxBudget < 1500 ? maxBudget : undefined,
        minRating: minRating > 0 ? minRating : undefined,
        maxDeliveryMin: maxDeliveryMin < 60 ? maxDeliveryMin : undefined,
        openOnly: openOnly || undefined,
      })
      .then((res) => {
        if (cancelled) return;
        const list = res.restaurants;
        const buckets = new Map<string, Restaurant[]>();
        for (const r of list) {
          const arr = buckets.get(r.imageUrl) || [];
          arr.push(r);
          buckets.set(r.imageUrl, arr);
        }
        const interleaved: Restaurant[] = [];
        const groups = Array.from(buckets.values());
        let added = true;
        while (added) {
          added = false;
          for (const g of groups) {
            const next = g.shift();
            if (next) {
              interleaved.push(next);
              added = true;
            }
          }
        }
        setRestaurants(interleaved);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load restaurants.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, city, cuisine, diet, maxBudget, minRating, maxDeliveryMin, openOnly]);

  const resetFilters = () => {
    setQuery('');
    setCity('all');
    setCuisine('all');
    setDiet('all');
    setMaxBudget(1500);
    setMinRating(0);
    setMaxDeliveryMin(60);
    setOpenOnly(false);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE2DD]">
        <div>
          <p className="text-xs text-[#66736D]">Synthetic demonstration catalog</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] mt-1">
            Discover restaurants
          </h1>
          <p className="text-sm text-[#4D5853] mt-1.5">
            Search and filter across 9 Indian cities by cuisine, diet, budget, rating, and delivery estimate.
          </p>
        </div>
        <p className="text-xs text-[#4D5853] tabular-nums">
          Showing {restaurants.length} kitchen{restaurants.length === 1 ? '' : 's'}
        </p>
      </div>

      {/* Filters bar */}
      <div className="py-6 space-y-4 border-b border-[#DCE2DD]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <label htmlFor="rest-search" className="sr-only">
              Search restaurants
            </label>
            <Search className="w-4 h-4 text-[#66736D] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="rest-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search kitchens, dishes, neighborhoods..."
              className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="rest-city" className="sr-only">
              City
            </label>
            <select
              id="rest-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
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
            <label htmlFor="rest-budget" className="sr-only">
              Maximum budget for two
            </label>
            <select
              id="rest-budget"
              value={maxBudget}
              onChange={(e) => setMaxBudget(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            >
              <option value={1500}>Any budget</option>
              <option value={350}>Under ₹350</option>
              <option value={500}>Under ₹500</option>
              <option value={700}>Under ₹700</option>
              <option value={1000}>Under ₹1,000</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="rest-rating" className="sr-only">
              Minimum rating
            </label>
            <select
              id="rest-rating"
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            >
              <option value={0}>Any rating</option>
              <option value={4.3}>4.3+ rating</option>
              <option value={4.5}>4.5+ rating</option>
              <option value={4.7}>4.7+ rating</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="rest-eta" className="sr-only">
              Maximum delivery estimate
            </label>
            <select
              id="rest-eta"
              value={maxDeliveryMin}
              onChange={(e) => setMaxDeliveryMin(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            >
              <option value={60}>Any ETA</option>
              <option value={25}>Under 25 min</option>
              <option value={30}>Under 30 min</option>
              <option value={35}>Under 35 min</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {CUISINES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCuisine(c)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                  cuisine === c
                    ? 'bg-[#1B4D3E] text-white'
                    : 'bg-white border border-[#DCE2DD] text-[#4D5853] hover:text-[#141A18]'
                }`}
              >
                {c === 'all' ? 'All cuisines' : c}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Dietary filter"
              value={diet}
              onChange={(e) => setDiet(e.target.value as DietType | 'all')}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-[#DCE2DD] rounded-md"
            >
              <option value="all">All diets</option>
              {ALLOWED_DIETS.map((d) => (
                <option key={d} value={d}>
                  {DIET_LABELS[d]}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-xs text-[#4D5853] cursor-pointer">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="accent-[#1B4D3E]"
              />
              Open now only
            </label>

            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#1B4D3E] hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Results grid */}
      <div className="pt-8">
        {error && (
          <div role="alert" className="mb-6 p-4 rounded-lg bg-[#FBF0F0] border border-[#EBC7C7] text-sm text-[#9F2A2A]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="space-y-3 animate-pulse">
                <div className="aspect-[4/3] bg-[#E6ECE7] rounded-lg" />
                <div className="h-3 w-1/3 bg-[#E6ECE7] rounded" />
                <div className="h-4 w-2/3 bg-[#E6ECE7] rounded" />
              </div>
            ))}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#DCE2DD] rounded-xl">
            <h2 className="font-display text-xl font-semibold text-[#141A18]">No matching kitchens</h2>
            <p className="text-sm text-[#4D5853] mt-1">Try adjusting your city, budget, or dietary filter.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#1B4D3E] rounded-lg cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
            {restaurants.map((rest) => (
              <article key={rest.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => navigate(`/restaurants/${rest.id}`)}
                  className="text-left flex flex-col h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] rounded-lg"
                >
                  <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#E6ECE7] mb-3.5">
                    <FoodImage
                      src={rest.imageUrl}
                      alt={`${rest.name} — ${rest.featuredDish}`}
                      title={rest.name}
                      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                        rest.isOpen ? '' : 'grayscale opacity-75'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-[#66736D]">
                    {rest.cuisine} · {rest.city} · {rest.neighborhood}
                  </p>
                  <h2 className="text-base font-semibold text-[#141A18] mt-1 group-hover:text-[#1B4D3E] transition-colors">
                    {rest.name}
                  </h2>
                  <p className="text-xs text-[#4D5853] mt-1.5 line-clamp-2 leading-relaxed">
                    {rest.description}
                  </p>
                  <div className="mt-auto pt-3 flex items-center justify-between text-xs border-t border-[#ECEFEC]">
                    <span className="text-[#141A18] tabular-nums font-medium">
                      {rest.rating.toFixed(1)} · {rest.deliveryTimeMin} min · {formatINR(rest.avgPriceForTwo)} for 2
                    </span>
                    <span className={rest.isOpen ? 'text-[#1B4D3E] font-medium' : 'text-[#9F2A2A] font-medium'}>
                      {rest.isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
