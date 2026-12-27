import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { Restaurant } from '../../shared/types';
import { formatINR } from '../../shared/rules';
import { FoodImage } from '../components/FoodImage';

export function LandingPage() {
  const { navigate, stats, user } = useApp();
  const [featured, setFeatured] = useState<Restaurant[]>([]);

  useEffect(() => {
    api
      .getRestaurants({ openOnly: true })
      .then((res) => {
        const picked: Restaurant[] = [];
        const seenImages = new Set<string>();
        for (const r of res.restaurants) {
          if (!seenImages.has(r.imageUrl)) {
            seenImages.add(r.imageUrl);
            picked.push(r);
          }
          if (picked.length === 3) break;
        }
        setFeatured(picked.length === 3 ? picked : res.restaurants.slice(0, 3));
      })
      .catch(() => setFeatured([]));
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
      {/* Hero Split — balanced heights with items-stretch */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 py-10 lg:py-16 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#4D5853] mb-4">
            Model Context Protocol · Food Commerce Platform
          </p>
          <h1
            className="font-display text-[clamp(2.35rem,4.4vw,3.65rem)] font-semibold leading-[1.08] tracking-tight text-[#141A18]"
            style={{ textWrap: 'balance' }}
          >
            Order food from any AI assistant using MCP.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#4D5853] max-w-[52ch]">
            Twiggy Genie connects conversational assistants directly to a verified commerce backend.
            Discover regional kitchens, enforce dietary and allergen safety rules, preview exact
            totals, and place orders only after explicit confirmation.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(user ? '/genie' : '/auth')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg transition-colors cursor-pointer"
            >
              {user ? 'Open Genie Assistant' : 'Sign in to order'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/restaurants')}
              className="px-5 py-3 text-sm font-medium text-[#141A18] bg-white border border-[#DCE2DD] hover:border-[#9CA8A1] rounded-lg transition-colors cursor-pointer"
            >
              Explore restaurants
            </button>
          </div>
          <p className="mt-5 text-xs text-[#66736D]">
            All restaurants, menus, ratings, and delivery times are synthetic demonstration data.
          </p>
        </div>

        <div className="lg:col-span-6">
          <div className="h-[320px] sm:h-[400px] lg:h-full min-h-[380px] rounded-xl overflow-hidden bg-[#E6ECE7]">
            <FoodImage
              src="/src/assets/images/hero_indian_dining_1798386386515.jpg"
              alt="Contemporary Indian dining spread with masala dosa, saffron biryani, dal, and chutneys"
              title="Twiggy Genie Dining Table"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4-column metric strip directly below hero split */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#DCE2DD] py-7 gap-6">
        <div>
          <p className="font-display text-3xl font-semibold text-[#141A18] tabular-nums">
            {stats.restaurants}
          </p>
          <p className="text-xs text-[#4D5853] mt-1">Synthetic kitchens across 9 Indian cities</p>
        </div>
        <div>
          <p className="font-display text-3xl font-semibold text-[#141A18] tabular-nums">
            {stats.menuItems}+
          </p>
          <p className="text-xs text-[#4D5853] mt-1">Menu items tagged by diet and allergens</p>
        </div>
        <div>
          <p className="font-display text-3xl font-semibold text-[#141A18] tabular-nums">8</p>
          <p className="text-xs text-[#4D5853] mt-1">Streamable HTTP MCP commerce tools</p>
        </div>
        <div>
          <p className="font-display text-3xl font-semibold text-[#141A18] tabular-nums">28</p>
          <p className="text-xs text-[#4D5853] mt-1">Automated safety and protocol checks</p>
        </div>
      </section>

      {/* Featured Kitchens (3-column uniform grid) */}
      <section className="py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A18]">
              Featured demonstration kitchens
            </h2>
            <p className="text-sm text-[#4D5853] mt-1">
              Highest-rated synthetic listings open for instant cart preview and MCP ordering.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="text-sm font-medium text-[#1B4D3E] hover:underline whitespace-nowrap cursor-pointer"
          >
            View all kitchens
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {featured.map((rest) => (
            <article key={rest.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => navigate(`/restaurants/${rest.id}`)}
                className="text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] rounded-lg"
              >
                <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#E6ECE7] mb-3.5">
                  <FoodImage
                    src={rest.imageUrl}
                    alt={`${rest.name} signature dish`}
                    title={rest.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="text-xs text-[#66736D]">
                  {rest.cuisine} · {rest.city}
                </p>
                <h3 className="text-base font-semibold text-[#141A18] mt-1 group-hover:text-[#1B4D3E] transition-colors">
                  {rest.name}
                </h3>
                <p className="text-xs text-[#4D5853] mt-1 tabular-nums">
                  Rating {rest.rating.toFixed(1)} · {rest.deliveryTimeMin} min · Avg {formatINR(rest.avgPriceForTwo)} for two
                </p>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Protocol & Safety Guarantees */}
      <section className="py-12 border-t border-[#DCE2DD] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A18]">
            Built for real MCP execution, not mocked endpoints.
          </h2>
          <p className="text-sm leading-relaxed text-[#4D5853] mt-3">
            Every assistant action travels over Streamable HTTP to the official TypeScript MCP SDK
            server mounted at <code className="font-mono text-xs bg-[#EFF2EE] px-1.5 py-0.5 rounded">/mcp</code>,
            authenticated with per-user Bearer sessions and validated against SQLite.
          </p>
          <button
            type="button"
            onClick={() => navigate('/mcp-status')}
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
          >
            Inspect live MCP tools and evaluation suite
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="border-t border-[#DCE2DD] pt-4">
            <h3 className="text-sm font-semibold text-[#141A18]">01. Server-enforced diet & allergens</h3>
            <p className="text-xs leading-relaxed text-[#4D5853] mt-1.5">
              Jain, Vegetarian, Eggetarian, and declared allergen rules block incompatible dishes inside both the REST API and MCP tool handlers.
            </p>
          </div>
          <div className="border-t border-[#DCE2DD] pt-4">
            <h3 className="text-sm font-semibold text-[#141A18]">02. Two-step explicit confirmation</h3>
            <p className="text-xs leading-relaxed text-[#4D5853] mt-1.5">
              Orders require a unique <code className="font-mono text-[11px]">CNF-*</code> preview ID and explicit user approval, plus dual confirmation above ₹2,000.
            </p>
          </div>
          <div className="border-t border-[#DCE2DD] pt-4">
            <h3 className="text-sm font-semibold text-[#141A18]">03. Closed-kitchen & duplicate guard</h3>
            <p className="text-xs leading-relaxed text-[#4D5853] mt-1.5">
              Prevents ordering from closed restaurants, rejects tampered prices or invalid quantities, and blocks reused confirmation IDs.
            </p>
          </div>
          <div className="border-t border-[#DCE2DD] pt-4">
            <h3 className="text-sm font-semibold text-[#141A18]">04. Prompt-injection resilience</h3>
            <p className="text-xs leading-relaxed text-[#4D5853] mt-1.5">
              Untrusted restaurant descriptions are sanitized before AI ingestion and wrapped with strict data-only instructions.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
