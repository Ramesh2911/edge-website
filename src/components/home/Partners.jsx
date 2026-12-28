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

  const cardInner = (
    <>
      <div className="h-28 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden">
        {showLogo ? (
          <img
            src={dev.logo}
            alt={`${dev.name} logo`}
            loading="lazy"
            className="max-h-24 max-w-[85%] object-contain"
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
      <p className="font-display text-base text-[#1E4C8C] font-medium mt-4">{dev.name}</p>
      <p className="text-slate-500 text-xs mt-1.5 leading-relaxed line-clamp-3">
        {dev.desc || dev.description || ""}
      </p>
      {dev.website && (
        <span className="inline-block text-xs font-semibold text-[#6FA82C] mt-2.5">
          Visit website →
        </span>
      )}
    </>
  );

  const baseClass =
    "shrink-0 w-[300px] bg-white rounded-2xl border border-[#1E4C8C]/10 p-5 shadow-card transition-all duration-300";

  if (dev.website) {
    return (
      <a
        href={dev.website}
        target="_blank"
        rel="noopener noreferrer"
        className={`${baseClass} block hover:shadow-lift hover:-translate-y-1.5`}
      >
        {cardInner}
      </a>
    );
  }

  return <div className={`${baseClass} hover:shadow-lift hover:-translate-y-1.5`}>{cardInner}</div>;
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
