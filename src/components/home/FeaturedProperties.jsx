import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, ImageOff, RefreshCw } from "lucide-react";
import propertyService from "../../services/property.service";
import SectionHeading from "../common/SectionHeading";
import PropertyCard from "../common/PropertyCard";

export default function FeaturedProperties() {
  const [categories, setCategories] = useState(["All Properties"]);
  const [categoryMap, setCategoryMap] = useState({});
  const [filter, setFilter] = useState("All Properties");
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reload, setReload] = useState(0);
  const trackRef = useRef(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, propRes] = await Promise.all([
        propertyService.getCategories().catch(() => null),
        propertyService.getFeaturedProperties().catch(() => null)
      ]);

      const catData = catRes?.data?.data || catRes?.data || catRes || [];
      if (Array.isArray(catData) && catData.length > 0) {
        const map = {};
        const categoryNames = catData.map((c) => {
          map[c.id] = c.category_name;
          return c.category_name;
        });
        setCategoryMap(map);
        setCategories(["All Properties", ...categoryNames]);
      }

      const propData = propRes?.data?.data || propRes?.data || propRes || [];
      if (!Array.isArray(propData)) throw new Error("bad payload");
      setProperties(propData);
    } catch (err) {
      console.error("Failed to load featured properties data:", err);
      setError("Failed to load featured properties.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, reload]);

  const list =
    filter === "All Properties"
      ? properties
      : properties.filter((p) => {
          const mappedName = categoryMap[p.category_id] || p.category_name || p.property_type || "";
          return mappedName.toLowerCase() === filter.toLowerCase();
        });

  const scroll = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector(":scope > *");
    const step = (card ? card.offsetWidth : 300) + 20;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const skeletonCard = (
    <div className="shrink-0 w-[280px] sm:w-[300px] snap-start rounded-2xl overflow-hidden border border-[#1E4C8C]/10 bg-white animate-pulse">
      <div className="h-44 bg-slate-200" />
      <div className="p-4 space-y-2.5">
        <div className="h-4 w-3/4 rounded bg-slate-200" />
        <div className="h-3 w-1/2 rounded bg-slate-100" />
        <div className="h-3 w-full rounded bg-slate-100 mt-3" />
        <div className="h-8 w-full rounded-xl bg-slate-100 mt-2" />
      </div>
    </div>
  );

  return (
    <section className="max-w-7xl mx-auto px-5 lg:px-8 pt-6 sm:pt-8 pb-6 sm:pb-8">
      <SectionHeading
        title="Featured Properties"
        viewAll="/properties"
        viewAllLabel="View All Properties"
        align="row"
      />

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mt-6">
        {categories.map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
              filter === tab
                ? "bg-[#1E4C8C] text-[#8BC53F] border-[#1E4C8C]"
                : "border-[#1E4C8C]/15 text-slate-600 hover:border-[#7CB93D]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Scroll-snap carousel */}
      <div className="relative mt-6">
        {!loading && !error && list.length > 1 && (
          <>
            <button
              onClick={() => scroll(-1)}
              aria-label="Scroll left"
              className="hidden sm:flex absolute -left-3 top-[40%] z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-[#1E4C8C]/10 text-[#1E4C8C] items-center justify-center shadow-card transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => scroll(1)}
              aria-label="Scroll right"
              className="absolute -right-1 sm:-right-3 top-[40%] z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-[#1E4C8C]/10 text-[#1E4C8C] flex items-center justify-center shadow-card transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {loading ? (
          <div className="flex gap-5 overflow-hidden pb-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="contents">
                {skeletonCard}
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-[#1E4C8C]/10">
            <p className="text-red-500 font-medium text-sm">{error}</p>
            <button
              onClick={() => setReload((r) => r + 1)}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4C8C] text-white text-sm font-semibold hover:bg-[#153964] transition-colors"
            >
              <RefreshCw size={15} /> Try Again
            </button>
          </div>
        ) : list.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-[#1E4C8C]/10 text-slate-500">
            <ImageOff size={28} className="mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-medium">No featured properties yet. Check back soon.</p>
          </div>
        ) : (
          <div
            ref={trackRef}
            className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4 -mx-1 px-1"
          >
            {list.map((p) => (
              <PropertyCard
                key={p.id}
                p={p}
                className="shrink-0 w-[280px] sm:w-[300px] snap-start"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
