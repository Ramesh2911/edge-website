import { useNavigate } from "react-router-dom";
import { Heart, BedDouble, Ruler, CalendarCheck, BadgeCheck } from "lucide-react";
import { useWishlist } from "../../context/WishlistContext";
import { formatPrice } from "../../utils/formatPrice";

const DUMMY_IMAGE = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=600&q=80";

const resolvePropertyImage = (p) => {
  const apiImage =
    p?.image_url ||
    p?.cover_image ||
    (Array.isArray(p?.images) && p.images[0]) ||
    "";
  return apiImage || DUMMY_IMAGE;
};

export default function PropertyCard({ p, className = "" }) {
  const { isWishlisted, toggle } = useWishlist();
  const navigate = useNavigate();

  const title = p.property_title || p.title || "Untitled Property";
  const location = p.city ? `${p.city}, ${p.state || ""}` : p.address || "Location N/A";
  const formattedPrice = formatPrice(parseFloat(p.price || 0));
  const imageSrc = resolvePropertyImage(p);
  const badgeLabel = p.construction_status || p.property_for || "For Sale";
  const bedsLabel = p.bedroom ? `${p.bedroom} BHK` : "N/A";
  const areaLabel = p.area ? `${p.area} sq.ft.` : "N/A";
  const possessionLabel = p.construction_status || "Ready to Move";
  const detailsPath = `/properties/details/${p.id}`;

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => navigate(detailsPath)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          navigate(detailsPath);
        }
      }}
      className={`group bg-white rounded-2xl border border-[#1E4C8C]/10 overflow-hidden shadow-card hover:shadow-lift hover:-translate-y-1.5 transition-all duration-300 cursor-pointer ${className}`}
    >
      <div className="relative h-40 sm:h-44 bg-slate-100 overflow-hidden">
        <img
          src={imageSrc}
          alt={title}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          onError={(e) => {
            if (e.currentTarget.src !== DUMMY_IMAGE) {
              e.currentTarget.src = DUMMY_IMAGE;
            }
          }}
        />
        <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-[#1E4C8C] text-white">
          {badgeLabel}
        </span>
        {Number(p.is_verified) === 1 && (
          <span className="absolute top-11 left-3 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-[#7CB93D] text-white shadow-sm">
            <BadgeCheck size={11} /> Verified
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggle(p.id);
          }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm scale-90 opacity-90 group-hover:scale-100 group-hover:opacity-100 transition-all"
          aria-label={isWishlisted(p.id) ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={isWishlisted(p.id)}
        >
          <Heart
            size={15}
            className={isWishlisted(p.id) ? "fill-[#E76F51] text-[#E76F51]" : "text-slate-600"}
          />
        </button>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-base text-[#1E4C8C] font-medium truncate" title={title}>
              {title}
            </h3>
            <p className="text-slate-500 text-[11px] mt-0.5 truncate">{location}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-lg text-[#6FA82C] font-semibold leading-tight">
              {formattedPrice}
            </p>
            <p className="flex items-center justify-end gap-1.5 text-[11px] text-slate-600 mt-1">
              <BedDouble size={12} /> {bedsLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 border-t border-[#1E4C8C]/10 pt-1.5">
          <span className="flex items-center gap-1.5">
            <Ruler size={12} /> {areaLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarCheck size={12} /> {possessionLabel}
          </span>
        </div>

        <span
          onClick={(e) => {
            e.stopPropagation();
            navigate(detailsPath);
          }}
          className="block text-center w-full mt-3 border border-[#7CB93D] text-[#6FA82C] hover:bg-[#7CB93D] hover:text-white transition-colors font-semibold text-sm rounded-xl py-2"
        >
          View Details
        </span>
      </div>
    </div>
  );
}
