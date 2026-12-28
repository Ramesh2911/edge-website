import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { localities } from "../../data/staticData";
import propertyService from "../../services/property.service";
import SectionHeading from "../common/SectionHeading";

// Decorative tile photos cycle through the static locality imagery; API
// cities rarely match the static names, so match first and fall back by index.
const imageForCity = (city, index) => {
  const exact = localities.find(
    (l) => String(l.city).toLowerCase() === String(city).toLowerCase()
  );
  if (exact?.image) return exact.image;
  return localities[index % localities.length]?.image || "";
};

export default function PopularLocalities() {
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    propertyService
      .getCities()
      .then((res) => {
        const data = res?.data?.data;
        if (alive && Array.isArray(data) && data.length) {
          setCities(
            data
              .filter((c) => c.city)
              .map((c, i) => ({ id: c.city || i, city: c.city, count: Number(c.count) || 0, image: imageForCity(c.city, i) }))
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!loading && cities.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-5 lg:px-8 pt-10 sm:pt-14 pb-8 sm:pb-10">
      <SectionHeading
        title="Explore Top Localities"
        subtitle="Discover prime locations with great connectivity and lifestyle"
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-8">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] rounded-2xl bg-slate-200 animate-pulse"
              />
            ))
          : cities.map((loc, i) => (
              <Link
                key={loc.id}
                to={`/properties?city=${encodeURIComponent(loc.city)}`}
                className="group relative aspect-[3/4] rounded-2xl overflow-hidden shadow-card hover:shadow-lift transition-all duration-300"
              >
                <img
                  src={loc.image}
                  alt={loc.city}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                  <span className="inline-flex items-center gap-1 text-white/90 text-[11px] font-semibold uppercase tracking-wide">
                    <MapPin size={12} className="text-[#8BC53F]" /> City
                  </span>
                  <h3 className="font-display text-lg sm:text-xl text-white font-medium leading-tight mt-0.5 truncate">
                    {loc.city}
                  </h3>
                  <p className="text-white/80 text-xs mt-1">
                    {loc.count > 0
                      ? `${loc.count} ${loc.count === 1 ? "Property" : "Properties"}`
                      : "View properties"}
                  </p>
                </div>
                <span className="absolute inset-0 border-2 border-transparent group-hover:border-[#7CB93D]/70 rounded-2xl transition-colors pointer-events-none" />
              </Link>
            ))}
      </div>
    </section>
  );
}
