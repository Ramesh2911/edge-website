import { useState } from "react";
import {
    MapPin,
    Search,
    SlidersHorizontal,
    RotateCcw,
    ChevronDown,
    Home,
    BedDouble,
} from "lucide-react";
import useDebouncedInput from "../../hooks/useDebouncedInput";

// ============================================================
// PropertyFilter — premium controlled filter sidebar
// ============================================================
//
// Fully controlled: the parent owns the filter state (kept in sync with the
// URL) and receives every change through `onChange`, so filtering is live and
// bookmarkable / shareable.
//
// Props:
//   filters : {
//     location, listingType, propertyTypes[], bedrooms[],
//     minPrice, maxPrice, minArea, maxArea
//   }
//   onChange     : (nextFilters) => void — fired on every control change
//   onReset      : () => void             — clear all filters
//   onApply      : () => void             — optional; closes the mobile drawer
//   typeOptions  : string[]               — property type chips (from /categories)
//   resultsCount : number                 — live count for the apply button
//
// NOTE: sort is intentionally NOT here — it lives in the results toolbar.

const BEDROOM_OPTIONS = ["1", "2", "3", "4+"];
// Point 9 — Buy / Sell / Rent / Resale. Sell & Resale map to property_for=Sale
// (no separate resale flag exists yet in the data model).
const LISTING_OPTIONS = [
    { value: "", label: "Any" },
    { value: "Sale", label: "Buy" },
    { value: "Sale", label: "Sell" },
    { value: "Rent", label: "Rent" },
    { value: "Sale", label: "Resale" },
];
const DEFAULT_TYPES = [
    "Apartment",
    "Villa",
    "House",
    "Commercial",
    "Office",
    "Shop",
    "Plot",
    "Land",
];

/** Count of active (non-default) filter facets. */
export function countActiveFilters(f = {}) {
    return (
        (f.location ? 1 : 0) +
        (f.listingType ? 1 : 0) +
        (f.propertyTypes?.length || 0) +
        (f.bedrooms?.length || 0) +
        (f.minPrice || f.maxPrice ? 1 : 0) +
        (f.minArea || f.maxArea ? 1 : 0)
    );
}

function SectionLabel({ icon: Icon, children }) {
    return (
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500 mb-3">
            {Icon && <Icon size={13} className="text-[#6FA82C]" />}
            {children}
        </p>
    );
}

function Chip({ active, onClick, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold border transition-all ${
                active
                    ? "bg-[#7CB93D] text-white border-[#7CB93D] shadow-[0_4px_12px_-4px_rgba(124,185,61,0.6)]"
                    : "bg-[#F7FAFC] text-slate-600 border-[#1E4C8C]/10 hover:border-[#7CB93D]/60 hover:bg-[#EAF6DE]/60 hover:text-[#5F9424]"
            }`}
        >
            {children}
        </button>
    );
}

const inputCls =
    "w-full border border-[#1E4C8C]/12 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 bg-[#F7FAFC] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#7CB93D] focus:ring-2 focus:ring-[#7CB93D]/25 transition-all";

export default function PropertyFilter({
    filters = {},
    onChange,
    onReset,
    onApply,
    typeOptions = DEFAULT_TYPES,
    resultsCount,
}) {
    const [typesExpanded, setTypesExpanded] = useState(false);

    const {
        location = "",
        listingType = "",
        listingLabel = "",
        intent = "",
        propertyTypes = [],
        bedrooms = [],
        minPrice = "",
        maxPrice = "",
        minArea = "",
        maxArea = "",
    } = filters || {};

    const activeListingLabel =
        intent ||
        listingLabel ||
        (listingType === "Sale" ? "Buy" : listingType === "Rent" ? "Rent" : "Any");

    const activeCount = countActiveFilters(filters);

    const patch = (partial) => onChange?.({ ...filters, ...partial });

    // Text/number fields commit to the parent (URL → fetch) after a short
    // pause — typing stays instant and no API call fires per keystroke.
    const [locDraft, setLocDraft] = useDebouncedInput(location, (v) =>
        patch({ location: v })
    );
    const [minPriceDraft, setMinPriceDraft] = useDebouncedInput(minPrice, (v) =>
        patch({ minPrice: v })
    );
    const [maxPriceDraft, setMaxPriceDraft] = useDebouncedInput(maxPrice, (v) =>
        patch({ maxPrice: v })
    );
    const [minAreaDraft, setMinAreaDraft] = useDebouncedInput(minArea, (v) =>
        patch({ minArea: v })
    );
    const [maxAreaDraft, setMaxAreaDraft] = useDebouncedInput(maxArea, (v) =>
        patch({ maxArea: v })
    );

    const toggleIn = (arr, value) =>
        arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

    const visibleTypes = typesExpanded ? typeOptions : typeOptions.slice(0, 6);

    return (
        <div className="bg-white rounded-3xl border border-[#1E4C8C]/[0.07] shadow-[0_4px_24px_-8px_rgba(21,57,100,0.10)] overflow-hidden">
            {/* ---------- Header ---------- */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E4C8C]/10 bg-gradient-to-r from-[#EAF6DE]/70 to-transparent">
                <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-[#7CB93D]/15 flex items-center justify-center">
                        <SlidersHorizontal size={15} className="text-[#6FA82C]" />
                    </span>
                    <h3 className="font-display text-lg text-[#153964] font-medium">
                        Filters
                    </h3>
                    {activeCount > 0 && (
                        <span className="w-5 h-5 rounded-full bg-[#7CB93D] text-white text-[11px] font-bold flex items-center justify-center shadow-[0_2px_8px_rgba(124,185,61,0.5)]">
                            {activeCount}
                        </span>
                    )}
                </div>
                {activeCount > 0 && (
                    <button
                        type="button"
                        onClick={onReset}
                        className="flex items-center gap-1 text-xs font-semibold text-[#6FA82C] hover:text-[#153964] transition-colors"
                    >
                        <RotateCcw size={12} />
                        Clear All
                    </button>
                )}
            </div>

            <div className="p-5 space-y-6 max-h-none lg:max-h-[calc(100vh-16rem)] lg:overflow-y-auto">
                {/* ---------- Location ---------- */}
                <div>
                    <SectionLabel icon={MapPin}>Location</SectionLabel>
                    <div className="relative">
                        <Search
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6FA82C]"
                        />
                        <input
                            type="text"
                            value={locDraft}
                            onChange={(e) => setLocDraft(e.target.value)}
                            placeholder="City, locality or project"
                            className={`${inputCls} pl-9`}
                        />
                    </div>
                </div>

                {/* ---------- Listing type ---------- */}
                <div>
                    <SectionLabel icon={Home}>Looking to</SectionLabel>
                    <div className="flex bg-[#F7FAFC] rounded-xl p-1 gap-1">
                        {LISTING_OPTIONS.map((opt) => (
                            <button
                                key={opt.label}
                                type="button"
                                onClick={() =>
                                    patch({
                                        listingType: opt.value,
                                        listingLabel: opt.label,
                                        intent: opt.label === "Any" ? "" : opt.label,
                                    })
                                }
                                className={`flex-1 text-sm font-semibold rounded-lg py-2 transition-all ${
                                    activeListingLabel === opt.label
                                        ? "bg-white text-[#153964] shadow-sm"
                                        : "text-slate-500 hover:text-[#1E4C8C]"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ---------- Property type ---------- */}
                {typeOptions.length > 0 && (
                    <div>
                        <SectionLabel icon={Home}>Property Type</SectionLabel>
                        <div className="flex flex-wrap gap-2">
                            {visibleTypes.map((t) => (
                                <Chip
                                    key={t}
                                    active={propertyTypes.includes(t)}
                                    onClick={() =>
                                        patch({ propertyTypes: toggleIn(propertyTypes, t) })
                                    }
                                >
                                    {t}
                                </Chip>
                            ))}
                            {typeOptions.length > 6 && (
                                <button
                                    type="button"
                                    onClick={() => setTypesExpanded((v) => !v)}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-semibold text-[#6FA82C] hover:bg-[#EAF6DE] transition-colors"
                                >
                                    {typesExpanded ? "Less" : `+${typeOptions.length - 6} more`}
                                    <ChevronDown
                                        size={13}
                                        className={`transition-transform ${typesExpanded ? "rotate-180" : ""}`}
                                    />
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* ---------- Bedrooms ---------- */}
                <div>
                    <SectionLabel icon={BedDouble}>Bedrooms</SectionLabel>
                    <div className="flex flex-wrap gap-2">
                        {BEDROOM_OPTIONS.map((b) => (
                            <Chip
                                key={b}
                                active={bedrooms.includes(b)}
                                onClick={() => patch({ bedrooms: toggleIn(bedrooms, b) })}
                            >
                                {b === "4+" ? "4+ Beds" : `${b} Bed`}
                            </Chip>
                        ))}
                    </div>
                </div>

                {/* ---------- Price range ---------- */}
                <div>
                    <SectionLabel>Price Range (₹)</SectionLabel>
                    <div className="grid grid-cols-2 gap-2.5">
                        <input
                            type="number"
                            min="0"
                            value={minPriceDraft}
                            onChange={(e) => setMinPriceDraft(e.target.value)}
                            placeholder="Min"
                            className={inputCls}
                        />
                        <input
                            type="number"
                            min="0"
                            value={maxPriceDraft}
                            onChange={(e) => setMaxPriceDraft(e.target.value)}
                            placeholder="Max"
                            className={inputCls}
                        />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 px-0.5">
                        <span>No min</span>
                        <span>No max</span>
                    </div>
                </div>

                {/* ---------- Area range ---------- */}
                <div>
                    <SectionLabel>Built-up Area (sq.ft)</SectionLabel>
                    <div className="grid grid-cols-2 gap-2.5">
                        <input
                            type="number"
                            min="0"
                            value={minAreaDraft}
                            onChange={(e) => setMinAreaDraft(e.target.value)}
                            placeholder="Min"
                            className={inputCls}
                        />
                        <input
                            type="number"
                            min="0"
                            value={maxAreaDraft}
                            onChange={(e) => setMaxAreaDraft(e.target.value)}
                            placeholder="Max"
                            className={inputCls}
                        />
                    </div>
                </div>
            </div>

            {/* ---------- Footer (mobile apply) ---------- */}
            {onApply && (
                <div className="px-5 py-4 border-t border-[#1E4C8C]/10 bg-[#F7FAFC]">
                    <button
                        type="button"
                        onClick={onApply}
                        className="w-full bg-gradient-to-r from-[#153964] to-[#1E4C8C] hover:from-[#0F2D52] hover:to-[#153964] text-white text-sm font-bold rounded-xl py-3 transition-all shadow-[0_6px_18px_-6px_rgba(21,57,100,0.4)] active:scale-[0.98]"
                    >
                        Show {resultsCount ?? 0} Results
                    </button>
                </div>
            )}
        </div>
    );
}
