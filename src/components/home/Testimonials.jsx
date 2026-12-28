import { useRef, useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Star, Quote } from "lucide-react";
import { testimonials } from "../../data/staticData";
import SectionHeading from "../common/SectionHeading";

const AUTO_MS = 5000;

export default function Testimonials() {
  const trackRef = useRef(null);
  const pausedRef = useRef(false);
  const [index, setIndex] = useState(0);

  const cardStep = useCallback(() => {
    const el = trackRef.current;
    const card = el?.querySelector(":scope > *");
    return card ? card.offsetWidth + 20 : 340;
  }, []);

  const scrollToIndex = (i) => {
    const el = trackRef.current;
    if (!el) return;
    const total = testimonials.length;
    const wrapped = ((i % total) + total) % total;
    el.scrollTo({ left: wrapped * cardStep(), behavior: "smooth" });
    setIndex(wrapped);
  };

  const scroll = (dir) => {
    pausedRef.current = true;
    scrollToIndex(index + dir);
    setTimeout(() => {
      pausedRef.current = false;
    }, 6000);
  };

  const onTrackScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    setIndex(Math.round(el.scrollLeft / cardStep()));
  };

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      const el = trackRef.current;
      if (!el) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 12;
      if (atEnd) {
        el.scrollTo({ left: 0, behavior: "smooth" });
        setIndex(0);
      } else {
        el.scrollTo({ left: el.scrollLeft + cardStep(), behavior: "smooth" });
        setIndex((i) => i + 1);
      }
    }, AUTO_MS);
    return () => clearInterval(id);
  }, [cardStep]);

  return (
    <section className="bg-white border-y border-[#1E4C8C]/5">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-10 sm:py-14">
        <SectionHeading
          eyebrow="Happy Customers"
          title="What Our Customers Say"
          subtitle="Real stories from families who found their home with us"
        />

        <div className="relative mt-8">
          <button
            onClick={() => scroll(-1)}
            aria-label="Previous testimonial"
            className="absolute -left-1 sm:-left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-[#1E4C8C]/10 text-[#1E4C8C] flex items-center justify-center shadow-card transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => scroll(1)}
            aria-label="Next testimonial"
            className="absolute -right-1 sm:-right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-[#1E4C8C]/10 text-[#1E4C8C] flex items-center justify-center shadow-card transition-colors"
          >
            <ChevronRight size={20} />
          </button>

          <div
            ref={trackRef}
            onScroll={onTrackScroll}
            onMouseEnter={() => {
              pausedRef.current = true;
            }}
            onMouseLeave={() => {
              pausedRef.current = false;
            }}
            className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 -mx-1 px-1"
          >
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="shrink-0 w-[280px] sm:w-[340px] snap-start bg-[#EAF1FB] rounded-2xl p-6 flex flex-col hover:shadow-lift hover:-translate-y-1 transition-all duration-300"
              >
                <Quote size={24} className="text-[#8BC53F]" />
                <div className="flex gap-0.5 mt-4">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} size={14} className="fill-[#7CB93D] text-[#7CB93D]" />
                  ))}
                </div>
                <p className="text-slate-600 text-sm mt-3 leading-relaxed flex-1">{t.quote}</p>
                <div className="flex items-center gap-3 mt-5 pt-4 border-t border-[#1E4C8C]/10">
                  <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1E4C8C] to-[#6FA82C] flex items-center justify-center font-display text-sm text-white font-semibold ring-2 ring-white shadow-sm">
                    {t.name.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#1E4C8C] leading-none">{t.name}</p>
                    <p className="text-xs text-slate-500 mt-1">{t.city}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dots */}
        <div className="flex justify-center gap-2 mt-5">
          {testimonials.map((t, i) => (
            <button
              key={t.id}
              onClick={() => {
                pausedRef.current = true;
                scrollToIndex(i);
                setTimeout(() => {
                  pausedRef.current = false;
                }, 6000);
              }}
              aria-label={`Go to testimonial ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? "w-6 bg-[#1E4C8C]" : "w-2 bg-[#1E4C8C]/25 hover:bg-[#1E4C8C]/50"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
