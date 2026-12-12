import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, X, Home } from "lucide-react";

// ============================================================
// ImageLightbox — shared full-screen image viewer
// (extracted from PropertyGallery; reused by floor plans)
// ============================================================
//
// Props:
//   images       : string[]   — image URLs
//   index        : number     — currently active index
//   onIndexChange: (i) => void
//   onClose      : () => void
//   alt          : string     — base alt text
//
// Render only while open: {open && <ImageLightbox ... />}
// Handles body scroll lock + Escape / ArrowLeft / ArrowRight.

const FALLBACK =
    "https://placehold.co/1400x900/EFE9DD/A38F71?text=No+Photo";

/** Image with graceful fallback (broken URL → placeholder). */
export function Img({ src, alt, className }) {
    const [failed, setFailed] = useState(false);
    if (!src || failed) {
        return (
            <div
                className={`${className} bg-gradient-to-br from-cream-deep via-gold-light/30 to-cream flex flex-col items-center justify-center gap-2`}
            >
                <Home size={28} className="text-gold/50" />
                <span className="text-[11px] font-semibold text-gold-dark/70 tracking-wide">
                    No photo available
                </span>
            </div>
        );
    }
    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className={className}
        />
    );
}

export default function ImageLightbox({
    images = [],
    index = 0,
    onIndexChange,
    onClose,
    alt = "Image",
}) {
    const list = images.length ? images : [FALLBACK];
    const multi = list.length > 1;
    const active =
        ((index % list.length) + list.length) % list.length;

    const goTo = useCallback(
        (i) => onIndexChange?.((i + list.length) % list.length),
        [list.length, onIndexChange]
    );
    const next = useCallback(() => goTo(active + 1), [active, goTo]);
    const prev = useCallback(() => goTo(active - 1), [active, goTo]);

    // Lock body scroll while mounted (open).
    useEffect(() => {
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, []);

    // Keyboard navigation while mounted (open).
    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === "Escape") onClose?.();
            if (e.key === "ArrowRight") next();
            if (e.key === "ArrowLeft") prev();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [next, prev, onClose]);

    return (
        <div
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex flex-col"
            onClick={() => onClose?.()}
            role="dialog"
            aria-modal="true"
            aria-label={alt}
        >
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 shrink-0">
                <span className="text-cream/70 text-sm font-medium">
                    {active + 1} / {list.length}
                </span>
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onClose?.();
                    }}
                    aria-label="Close gallery"
                    className="w-12 h-12 rounded-full bg-white/20 hover:bg-white/35 flex items-center justify-center transition-colors shadow-lg"
                >
                    <X size={22} className="text-white" />
                </button>
            </div>

            <div
                className="flex-1 flex items-center justify-center relative px-4 sm:px-16 min-h-0"
                onClick={(e) => e.stopPropagation()}
            >
                {multi && (
                    <button
                        type="button"
                        onClick={prev}
                        aria-label="Previous photo"
                        className="absolute left-2 sm:left-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
                    >
                        <ChevronLeft size={22} className="text-cream" />
                    </button>
                )}

                <Img
                    src={list[active]}
                    alt={`${alt} — ${active + 1}`}
                    className="max-h-[75vh] max-w-full object-contain rounded-xl"
                />

                {multi && (
                    <button
                        type="button"
                        onClick={next}
                        aria-label="Next photo"
                        className="absolute right-2 sm:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
                    >
                        <ChevronRight size={22} className="text-cream" />
                    </button>
                )}
            </div>

            {/* Thumbnail strip */}
            <div
                className="flex gap-2 overflow-x-auto px-4 sm:px-6 py-4 shrink-0"
                onClick={(e) => e.stopPropagation()}
            >
                {list.map((src, i) => (
                    <button
                        key={src + i}
                        type="button"
                        onClick={() => goTo(i)}
                        className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                            active === i
                                ? "border-gold opacity-100"
                                : "border-transparent opacity-55 hover:opacity-100"
                        }`}
                    >
                        <Img src={src} alt="" className="w-full h-full object-cover" />
                    </button>
                ))}
            </div>
        </div>
    );
}
