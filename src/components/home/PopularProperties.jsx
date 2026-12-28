import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { ImageOff, RefreshCw } from "lucide-react";
import propertyService from "../../services/property.service";
import SectionHeading from "../common/SectionHeading";
import PropertyCard from "../common/PropertyCard";

const GRID_LIMIT = 6;

export default function PopularProperties() {
  const [categories, setCategories] = useState(["All Properties"]);
  const [categoryMap, setCategoryMap] = useState({});
  const [filter, setFilter] = useState("All Properties");
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reload, setReload] = useState(0);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, propRes] = await Promise.all([
        propertyService.getCategories().catch(() => null),
        propertyService.popularList().catch(() => null)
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
      console.error("Failed to load popular properties data:", err);
      setError("Failed to load popular properties.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, reload]);

  const filtered =
    filter === "All Properties"
      ? properties
      : properties.filter((p) => {
          const mappedName = categoryMap[p.category_id] || p.category_name || p.property_type || "";
          return mappedName.toLowerCase() === filter.toLowerCase();
        });

  const list = filtered.slice(0, GRID_LIMIT);

  const skeletonCard = (
    <div className="rounded-2xl overflow-hidden border border-[#1E4C8C]/10 bg-white animate-pulse">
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
    <section className="bg-white border-y border-[#1E4C8C]/5">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-10 sm:py-14">
        <SectionHeading
          title="Popular Properties"
          subtitle="Most viewed listings — what buyers are checking out right now"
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

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-7">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i}>{skeletonCard}</div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12 mt-7 bg-[#FBF7EF] rounded-2xl border border-[#1E4C8C]/10">
            <p className="text-red-500 font-medium text-sm">{error}</p>
            <button
              onClick={() => setReload((r) => r + 1)}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E4C8C] text-white text-sm font-semibold hover:bg-[#153964] transition-colors"
            >
              <RefreshCw size={15} /> Try Again
            </button>
          </div>
        ) : list.length === 0 ? (
          <div className="text-center py-12 mt-7 bg-[#FBF7EF] rounded-2xl border border-[#1E4C8C]/10 text-slate-500">
            <ImageOff size={28} className="mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-medium">No properties found in this category yet.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-7">
              {list.map((p) => (
                <PropertyCard key={p.id} p={p} />
              ))}
            </div>
            {filtered.length > GRID_LIMIT && (
              <div className="text-center mt-8">
                <Link
                  to="/properties"
                  className="inline-block px-7 py-3 rounded-xl border border-[#1E4C8C] text-[#1E4C8C] hover:bg-[#1E4C8C] hover:text-white transition-colors font-semibold text-sm"
                >
                  View All {filtered.length} Properties →
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
