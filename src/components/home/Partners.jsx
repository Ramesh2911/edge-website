import { useEffect, useState } from "react";
import { partnerDevelopers } from "../../data/staticData";
import partnerService from "../../services/partner.service";
import { resolveImageUrl } from "../../utils/imageUrl";

const COLORS = [
  "bg-[#EAF1FB] text-[#1E4C8C]",
  "bg-[#F4E9CC] text-[#8A6A1B]",
  "bg-[#EAF6DE] text-[#4E7A1F]",
  "bg-[#FDE8E4] text-[#B4472F]",
];

function initialsOf(name) {
  return String(name || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function DeveloperCard({ dev, index = 0 }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showLogo = dev.logo && !imgFailed;
  const desc = dev.desc || dev.description || "";

  return (
    <div
      className={`shrink-0 w-[300px] h-[286px] bg-white rounded-2xl border border-[#1E4C8C]/10 p-5 shadow-card transition-all duration-300 hover:shadow-lift hover:-translate-y-1.5 flex flex-col ${
        dev.website ? "cursor-pointer" : ""
      }`}
      onClick={
        dev.website
          ? () => window.open(dev.website, "_blank", "noopener,noreferrer")
          : undefined
      }
    >
      {/* Logo tile */}
      <div className="h-28 shrink-0 rounded-xl bg-gradient-to-br from-[#F8FAFD] to-[#EAF1FB] border border-[#1E4C8C]/5 flex items-center justify-center overflow-hidden">
        {showLogo ? (
          <img
            src={dev.logo}
            alt={`${dev.name} logo`}
            loading="lazy"
            className="max-h-20 max-w-[80%] object-contain"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span
            className={`font-display text-2xl font-semibold px-6 py-3 rounded-xl ${
              dev.color || COLORS[index % COLORS.length]
            }`}
          >
            {dev.initials || initialsOf(dev.name)}
          </span>
        )}
      </div>

      <p
        className="font-display text-base text-[#1E4C8C] font-medium mt-4 truncate"
        title={dev.name}
      >
        {dev.name}
      </p>

      <p
        className={`text-slate-500 text-xs mt-1.5 leading-relaxed line-clamp-3 flex-1 ${
          desc ? "" : "opacity-0"
        }`}
      >
        {desc || "Placeholder description for consistent card height."}
      </p>

      <span className="mt-auto pt-2 text-xs font-semibold text-[#6FA82C] flex items-center gap-1">
        {dev.website ? (
          <>
            Visit website <span aria-hidden="true">→</span>
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[#1E4C8C]/70">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7CB93D]" /> Trusted Developer
          </span>
        )}
      </span>
    </div>
  );
}

export default function Partners() {
  const [partners, setPartners] = useState([]);

  // Point 21 — load active developers from the API; fall back to static data.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await partnerService.getActive();
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
            ? res.data
            : [];
        if (alive && list.length > 0) {
          setPartners(
            list.map((p, i) => ({
              name: p.name,
              logo: resolveImageUrl(p.logo),
              description: p.description || "",
              website: p.website || "",
              color: COLORS[i % COLORS.length],
              initials: initialsOf(p.name),
            }))
          );
        }
      } catch {
        /* keep static fallback */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const items = partners.length > 0 ? partners : partnerDevelopers;
  const doubled = [...items, ...items];

  return (
    <section className="max-w-7xl mx-auto px-5 lg:px-8 pt-6 sm:pt-8 pb-10 sm:pb-14">
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-xs font-semibold tracking-[0.2em] text-[#6FA82C] uppercase">
          Our Partners
        </span>
        <h2 className="font-display text-3xl sm:text-4xl text-[#1E4C8C] mt-3 font-medium">
          Our Partner Developers
        </h2>
        <p className="text-slate-500 mt-3 text-[15px]">
          We deal only in properties created by leading, renowned, and trusted developers.
        </p>
      </div>

      <div className="mt-8 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <div className="partner-marquee flex w-max py-2">
          {doubled.map((dev, i) => (
            <div key={`${dev.name}-${i}`} className="mr-5" aria-hidden={i >= items.length}>
              <DeveloperCard dev={dev} index={i} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
