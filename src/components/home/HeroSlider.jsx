import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

const AUTO_DELAY = 5000;
const SWIPE_THRESHOLD = 40;

export default function HeroSlider({ slides }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);
  const total = slides.length;

  useEffect(() => {
    if (paused || total < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % total);
    }, AUTO_DELAY);
    return () => clearInterval(timer);
  }, [paused, current, total]);

  const go = (dir) => setCurrent((c) => (c + dir + total) % total);

  // Touch swipe (point 1 — mobile swipeable hero)
  const onTouchStart = (e) => {
    touchX.current = e.changedTouches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) >= SWIPE_THRESHOLD) go(dx < 0 ? 1 : -1);
  };

  const renderSlide = (slide, i) => {
    const img = (
      <img
        src={slide.image}
        alt={slide.title || ""}
        loading={i === 0 ? "eager" : "lazy"}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
          i === current ? "opacity-100" : "opacity-0"
        }`}
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    );
    if (slide.link) {
      return (
        <Link key={slide.id} to={slide.link} aria-label={slide.title || "Banner"} className="absolute inset-0">
          {img}
        </Link>
      );
    }
    return <div key={slide.id} className="absolute inset-0">{img}</div>;
  };

  return (
    <section
      className="relative overflow-hidden min-h-[300px] sm:h-[380px] lg:h-[440px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {slides.map(renderSlide)}

      {/* Side arrows — visible on all sizes (dots removed; card covers hero bottom) */}
      {total > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(-1)}
            className="flex absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/85 hover:bg-white border border-[#1E4C8C]/10 text-[#1E4C8C] items-center justify-center shadow-card transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(1)}
            className="flex absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/85 hover:bg-white border border-[#1E4C8C]/10 text-[#1E4C8C] items-center justify-center shadow-card transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}
    </section>
  );
}
