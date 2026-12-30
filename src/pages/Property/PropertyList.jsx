import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    Grid,
    List,
    SlidersHorizontal,
    Search,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    X,
    SearchX,
    GitCompare,
    Mic,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import SEO from '../../components/Contact/SEO';
import PropertyFilter, {
    countActiveFilters,
} from '../../components/property/PropertyFilter';
import PropertyCard from '../../components/property/PropertyCard';
import API from '../../services/api';
import propertyService from '../../services/property.service';
import { useWishlist } from '../../context/WishlistContext';
import { resolveImageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/formatPrice';

// ============================================================
// Helpers
// ============================================================

const PLACEHOLDER =
    'https://placehold.co/640x480/EFE9DD/A38F71?text=No+Image';

// Guard against dirty area-unit values stored in the DB (e.g. a stray number).
const isValidAreaUnit = (u) =>
    /^(sq\.?\s?ft|sq\.?\s?m|sq\.?\s?yard|acres?|hectare|marla|guntha|cent|katha|bigha)/i.test(
        String(u || '').trim()
    );

const fmtArea = (a) => {
    if (a == null || a === '') return null;
    const s = String(a).trim();
    const n = Number(s);
    return Number.isFinite(n) && s !== '' && !/[^\d.]/.test(s)
        ? n.toLocaleString('en-IN')
        : s;
};

// Raw DB row → camelCase shape expected by PropertyCard.
const toCard = (r) => ({
    id: r.id,
    images: (Array.isArray(r.images) && r.images.length ? r.images : [PLACEHOLDER]).map(
        resolveImageUrl
    ),
    title: r.property_title,
    propertyType: r.property_type,
    listingType: (r.property_for || 'Sale') === 'Rent' ? 'Rent' : 'Sale',
    price: r.price,
    priceUnit: 'mo',
    address:
        [r.address, r.city].filter(Boolean).join(', ') ||
        [r.city, r.state].filter(Boolean).join(', '),
    area: fmtArea(r.area),
    areaUnit: isValidAreaUnit(r.area_unit) ? r.area_unit : 'sq.ft',
    bedrooms: r.bedroom ?? null,
    bathrooms: r.bathroom ?? null,
    parking: r.parking ?? null,
    featured: r.featured === 1 || r.featured === true,
    verified: r.is_verified === 1 || r.is_verified === true,
    postedBy: { role: r.poster_type || 'Owner', name: r.poster_name || '' },
});

// URL searchParams → filter object (source of truth = URL).
// Aliases (city/purpose/type/search) are honoured so external nav links work.
const filtersFromParams = (sp) => ({
    keyword: sp.get('keyword') || sp.get('search') || '',
    location: sp.get('location') || sp.get('city') || '',
    listingType: sp.get('listingType') || sp.get('purpose') || '',
    // UI-only purpose label (All / Buy / Sell / Rent / Resale) — maps onto listingType
    intent: sp.get('intent') || '',
    propertyTypes: (sp.get('propertyTypes') || sp.get('type') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    bedrooms: (sp.get('bedrooms') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    minPrice: sp.get('minPrice') || '',
    maxPrice: sp.get('maxPrice') || '',
    minArea: sp.get('minArea') || '',
    maxArea: sp.get('maxArea') || '',
    sort: sp.get('sort') || 'relevance',
});

// Filter object → URL searchParams (only non-defaults are written).
const paramsFromFilters = (f, page = 1) => {
    const p = new URLSearchParams();
    if (f.keyword) p.set('keyword', f.keyword);
    if (f.location) p.set('location', f.location);
    if (f.listingType) p.set('listingType', f.listingType);
    if (f.intent) p.set('intent', f.intent);
    if (f.propertyTypes?.length) p.set('propertyTypes', f.propertyTypes.join(','));
    if (f.bedrooms?.length) p.set('bedrooms', f.bedrooms.join(','));
    if (f.minPrice) p.set('minPrice', f.minPrice);
    if (f.maxPrice) p.set('maxPrice', f.maxPrice);
    if (f.minArea) p.set('minArea', f.minArea);
    if (f.maxArea) p.set('maxArea', f.maxArea);
    if (f.sort && f.sort !== 'relevance') p.set('sort', f.sort);
    if (page > 1) p.set('page', String(page));
    return p;
};

// Hero purpose toggle — All / Buy / Sell / Rent / Resale (mirrors app point 10).
// Rent → listingType=Rent; Buy/Sell/Resale → listingType=Sale (no resale flag yet).
const HERO_PURPOSE_OPTIONS = [
    { value: '', label: 'All' },
    { value: 'Buy', label: 'Buy' },
    { value: 'Sell', label: 'Sell' },
    { value: 'Rent', label: 'Rent' },
    { value: 'Resale', label: 'Resale' },
];

const SORT_OPTIONS = [
    { value: 'relevance', label: 'Relevance' },
    { value: 'newest', label: 'Newest First' },
    { value: 'price_low', label: 'Price: Low to High' },
    { value: 'price_high', label: 'Price: High to Low' },
    { value: 'area_high', label: 'Area: Largest First' },
];

// Hero background — ultra-luxury property (same asset family used in staticData).
const HERO_IMAGE =
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=80';

// Rows rendered in the compare modal (side-by-side columns).
const COMPARE_ROWS = [
    {
        label: 'Price',
        get: (p) =>
            formatPrice(p.price) +
            (p.listingType === 'Rent' && p.priceUnit ? `/${p.priceUnit}` : ''),
    },
    { label: 'Type', get: (p) => p.propertyType || '—' },
    {
        label: 'Listing',
        get: (p) => (p.listingType === 'Rent' ? 'For Rent' : 'For Sale'),
    },
    { label: 'Bedrooms', get: (p) => p.bedrooms ?? '—' },
    { label: 'Bathrooms', get: (p) => p.bathrooms ?? '—' },
    { label: 'Parking', get: (p) => p.parking ?? '—' },
    {
        label: 'Area',
        get: (p) => (p.area != null ? `${p.area} ${p.areaUnit || 'sq.ft'}` : '—'),
    },
    { label: 'Posted by', get: (p) => p.postedBy?.role || '—' },
];

// ============================================================
// Pagination
// ============================================================

function Pagination({ page, totalPages, onChange }) {
    if (totalPages <= 1) return null;

    const pages = [];
    const push = (n) => pages.push(n);
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) push(i);
    } else {
        push(1);
        if (page > 3) push('…');
        for (
            let i = Math.max(2, page - 1);
            i <= Math.min(totalPages - 1, page + 1);
            i++
        )
            push(i);
        if (page < totalPages - 2) push('…');
        push(totalPages);
    }

    return (
        <div className="flex items-center justify-center gap-1.5 pt-10 flex-wrap">
            <button
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
                className="group flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#1E4C8C]/10 bg-white text-sm font-semibold text-[#1E4C8C] hover:border-[#7CB93D] hover:text-[#6FA82C] hover:shadow-[0_4px_16px_-4px_rgba(124,185,61,0.35)] disabled:opacity-35 disabled:hover:border-[#1E4C8C]/10 disabled:hover:text-[#1E4C8C] disabled:hover:shadow-none transition-all"
            >
                <ChevronLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
                Prev
            </button>

            {pages.map((p, i) =>
                p === '…' ? (
                    <span key={`e${i}`} className="px-2 text-stone">
                        …
                    </span>
                ) : (
                    <button
                        key={p}
                        onClick={() => onChange(p)}
                        className={`min-w-[42px] h-11 rounded-xl text-sm font-bold transition-all ${
                            p === page
                                ? 'bg-gradient-to-br from-[#153964] to-[#1E4C8C] text-white shadow-[0_8px_20px_-6px_rgba(21,57,100,0.45)] scale-105'
                                : 'border border-[#1E4C8C]/10 bg-white text-[#1E4C8C]/75 hover:border-[#7CB93D] hover:text-[#6FA82C] hover:shadow-[0_4px_14px_-4px_rgba(124,185,61,0.3)]'
                        }`}
                    >
                        {p}
                    </button>
                )
            )}

            <button
                disabled={page >= totalPages}
                onClick={() => onChange(page + 1)}
                className="group flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#1E4C8C]/10 bg-white text-sm font-semibold text-[#1E4C8C] hover:border-[#7CB93D] hover:text-[#6FA82C] hover:shadow-[0_4px_16px_-4px_rgba(124,185,61,0.35)] disabled:opacity-35 disabled:hover:border-[#1E4C8C]/10 disabled:hover:text-[#1E4C8C] disabled:hover:shadow-none transition-all"
            >
                Next
                <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
        </div>
    );
}

// ============================================================
// PropertyList
// ============================================================

export default function PropertyList() {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const { isWishlisted, toggle: toggleWishlist } = useWishlist();

    const [properties, setProperties] = useState([]);
    const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1, limit: 9 });
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState('grid');
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
    const [typeOptions, setTypeOptions] = useState([]);
    const [compareList, setCompareList] = useState([]);
    const [compareMap, setCompareMap] = useState({}); // id → card object (survives pagination)
    const [compareOpen, setCompareOpen] = useState(false);
    const [keywordDraft, setKeywordDraft] = useState('');
    const [isListening, setIsListening] = useState(false);

    // Filters are DERIVED from the URL, so they stay in sync with the address
    // bar, browser back/forward, and externally shared links.
    const filters = useMemo(() => filtersFromParams(searchParams), [searchParams]);
    const activeCount = countActiveFilters(filters) + (filters.sort !== 'relevance' ? 1 : 0);

    // Keep the keyword input in sync with the URL.
    useEffect(() => {
        setKeywordDraft(searchParams.get('keyword') || searchParams.get('search') || '');
    }, [searchParams]);

    // Load property-type chips once.
    useEffect(() => {
        let alive = true;
        propertyService
            .getCategories()
            .then((res) => {
                if (!alive) return;
                const rows = res?.data?.data || [];
                setTypeOptions(rows.map((c) => c.category_name).filter(Boolean));
            })
            .catch(() => {});
        return () => {
            alive = false;
        };
    }, []);

    // Fetch listings whenever the URL changes.
    useEffect(() => {
        let alive = true;
        const fetchProperties = async () => {
            setLoading(true);
            try {
                const qs = searchParams.toString();
                const { data } = await API.get(`/properties${qs ? `?${qs}` : ''}`);
                if (!alive) return;
                setProperties((data.listings || []).map(toCard));
                setMeta({
                    total: data.total ?? 0,
                    page: data.page ?? 1,
                    totalPages: data.totalPages ?? 1,
                    limit: data.limit ?? 9,
                });
            } catch (error) {
                console.error('Failed to load properties:', error);
                if (!alive) return;
                setProperties([]);
                setMeta({ total: 0, page: 1, totalPages: 1, limit: 9 });
            } finally {
                if (alive) setLoading(false);
            }
        };
        fetchProperties();
        return () => {
            alive = false;
        };
    }, [searchParams]);

    // ---- URL writers (filters change → reset to page 1) ----
    const applyFilters = useCallback(
        (next) => {
            setSearchParams(paramsFromFilters(next, 1));
        },
        [setSearchParams]
    );

    const handleFilterChange = useCallback(
        (nextFilters) => applyFilters({ ...nextFilters, keyword: keywordDraft }),
        [applyFilters, keywordDraft]
    );

    const handleReset = useCallback(() => {
        setSearchParams(new URLSearchParams());
    }, [setSearchParams]);

    const handleSortChange = (value) =>
        applyFilters({ ...filters, keyword: keywordDraft, sort: value });

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters({ ...filters, keyword: keywordDraft });
    };

    // Hero type dropdown — single category mirrors the sidebar chips
    // (picking one replaces any multi-select from the sidebar).
    const handleTypeChange = (e) => {
        const v = e.target.value;
        applyFilters({
            ...filters,
            keyword: keywordDraft,
            propertyTypes: v ? [v] : [],
        });
    };

    // Voice search — same behaviour as the home page Hero search.
    const handleVoiceSearch = () => {
        if (
            !('webkitSpeechRecognition' in window) &&
            !('SpeechRecognition' in window)
        ) {
            toast.error('Voice search is not supported in your browser');
            return;
        }

        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-IN';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onerror = () => setIsListening(false);

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setKeywordDraft(transcript);
            applyFilters({ ...filters, keyword: transcript });
        };

        recognition.start();
    };

    const handlePageChange = (newPage) => {
        const p = paramsFromFilters({ ...filters, keyword: keywordDraft }, newPage);
        setSearchParams(p);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // ---- Card action handlers ----
    const handleViewDetails = (id) => navigate(`/properties/details/${id}`);

    const handleToggleCompare = (id, property) => {
        setCompareList((prev) => {
            if (prev.includes(id)) return prev.filter((x) => x !== id);
            if (prev.length >= 3) {
                toast.error('You can compare up to 3 properties');
                return prev;
            }
            return [...prev, id];
        });
        // Keep the full card object so the tray/modal can still render it
        // after the user navigates to another results page.
        if (property) setCompareMap((m) => ({ ...m, [id]: property }));
    };

    const handleShare = (property) => {
        const url = `${window.location.origin}/properties/details/${property.id}`;
        navigator.clipboard?.writeText(url);
        toast.success('Link copied to clipboard');
    };

    const handleContactOwner = (property) => navigate(`/properties/details/${property.id}`);

    const compareItems = compareList.map((id) => compareMap[id]).filter(Boolean);

    // Compare modal — Esc closes, background scroll locked while open.
    useEffect(() => {
        if (!compareOpen) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') setCompareOpen(false);
        };
        window.addEventListener('keydown', onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [compareOpen]);

    // ---- Derived display values ----
    const startIdx = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
    const endIdx = Math.min(meta.page * meta.limit, meta.total);

    // Active purpose for hero toggle + chips (intent wins; legacy listingType falls back).
    const activePurpose =
        filters.intent ||
        (filters.listingType === 'Rent'
            ? 'Rent'
            : filters.listingType === 'Sale'
              ? 'Buy'
              : '');

    const handlePurposeChange = (intent) => {
        const listingType = intent === 'Rent' ? 'Rent' : intent === '' ? '' : 'Sale';
        applyFilters({ ...filters, keyword: keywordDraft, intent, listingType });
    };

    // Active filter chips for the removable summary row.
    const chips = [];
    if (filters.keyword || searchParams.get('keyword') || searchParams.get('search'))
        chips.push({
            key: 'keyword',
            label: `“${keywordDraft}”`,
            onRemove: () => applyFilters({ ...filters, keyword: '' }),
        });
    if (filters.location)
        chips.push({
            key: 'location',
            label: filters.location,
            onRemove: () => applyFilters({ ...filters, location: '' }),
        });
    if (filters.listingType || filters.intent)
        chips.push({
            key: 'listingType',
            label: activePurpose === 'Rent' ? 'For Rent' : activePurpose ? `For ${activePurpose}` : 'For Buy',
            onRemove: () => applyFilters({ ...filters, listingType: '', intent: '' }),
        });
    filters.propertyTypes.forEach((t) =>
        chips.push({
            key: `pt-${t}`,
            label: t,
            onRemove: () =>
                applyFilters({
                    ...filters,
                    propertyTypes: filters.propertyTypes.filter((x) => x !== t),
                }),
        })
    );
    filters.bedrooms.forEach((b) =>
        chips.push({
            key: `bd-${b}`,
            label: b === '4+' ? '4+ Beds' : `${b} Bed`,
            onRemove: () =>
                applyFilters({ ...filters, bedrooms: filters.bedrooms.filter((x) => x !== b) }),
        })
    );
    if (filters.minPrice || filters.maxPrice)
        chips.push({
            key: 'price',
            label: `₹${filters.minPrice || '0'} – ₹${filters.maxPrice || 'any'}`,
            onRemove: () => applyFilters({ ...filters, minPrice: '', maxPrice: '' }),
        });
    if (filters.minArea || filters.maxArea)
        chips.push({
            key: 'area',
            label: `${filters.minArea || '0'} – ${filters.maxArea || 'any'} sq.ft`,
            onRemove: () => applyFilters({ ...filters, minArea: '', maxArea: '' }),
        });

    const filterPanel = (isMobile) => (
        <PropertyFilter
            filters={filters}
            onChange={handleFilterChange}
            onReset={handleReset}
            onApply={isMobile ? () => setIsMobileFilterOpen(false) : undefined}
            typeOptions={typeOptions}
            resultsCount={meta.total}
        />
    );

    return (
        <>
            <SEO
                title="Browse Premium Properties | Edge Mile Realty"
                description="Explore verified residential and commercial properties. Filter by location, price, bedrooms and more."
            />
            <Toaster position="top-right" />

            <div className="min-h-screen bg-[#F7FAFC] pb-24">
                <style>{`
                    @keyframes plFadeUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
                    .pl-fade { animation: plFadeUp 0.55s cubic-bezier(.22,1,.36,1) both; }
                    .pl-delay-1 { animation-delay: 80ms; }
                    .pl-delay-2 { animation-delay: 160ms; }
                    .pl-delay-3 { animation-delay: 240ms; }
                    @keyframes plShimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }
                    .pl-skel { background: linear-gradient(90deg,#EAF1FB 25%,#F4F8FE 50%,#EAF1FB 75%); background-size: 800px 100%; animation: plShimmer 1.3s ease-in-out infinite; }
                `}</style>

                {/* ================= Hero ================= */}
                <section className="relative overflow-hidden bg-gradient-to-br from-[#0F2D52] via-[#153964] via-45% to-[#1E4C8C] text-white">
                    {/* Background photo + darkening wash (kenburns) */}
                    <img
                        src={HERO_IMAGE}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover kenburns-active"
                    />
                    <div
                        className="absolute inset-0 bg-gradient-to-br from-[#0F2D52]/95 via-[#153964]/90 to-[#1E4C8C]/82"
                        aria-hidden
                    />
                    {/* Decorative orbs */}
                    <div className="absolute -top-32 -right-20 w-[420px] h-[420px] rounded-full bg-[#7CB93D]/25 blur-[100px]" aria-hidden />
                    <div className="absolute -bottom-40 -left-24 w-[460px] h-[460px] rounded-full bg-[#33425C]/60 blur-[110px]" aria-hidden />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-white/[0.04] blur-2xl" aria-hidden />
                    {/* Dot grid */}
                    <div
                        className="absolute inset-0 opacity-[0.07]"
                        style={{
                            backgroundImage:
                                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.9) 1px, transparent 0)',
                            backgroundSize: '28px 28px',
                        }}
                        aria-hidden
                    />
                    {/* Gold hairline */}
                    <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#7CB93D]/60 to-transparent" aria-hidden />

                    <div className="relative max-w-7xl mx-auto px-5 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24 text-center">
                        <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] uppercase text-[#B8F07A] bg-white/[0.08] border border-white/15 backdrop-blur-md px-4 py-1.5 rounded-full pl-fade">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#7CB93D] animate-pulse" />
                            Verified Listings
                            <span className="w-px h-3 bg-white/20" />
                            <span className="text-white/70">{meta.total > 0 ? `${meta.total}+` : 'Live'} Properties</span>
                        </span>

                        <h1 className="font-display text-[2rem] sm:text-5xl lg:text-[3.4rem] font-medium mt-6 leading-[1.12] tracking-tight pl-fade pl-delay-1">
                            Find Your{' '}
                            <span className="relative inline-block">
                                <span className="relative z-10 bg-gradient-to-r from-[#B8F07A] via-[#7CB93D] to-[#9FD65F] bg-clip-text text-transparent font-semibold">
                                    Perfect Property
                                </span>
                            </span>
                        </h1>
                        <p className="text-white/65 mt-4 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed pl-fade pl-delay-1">
                            Handpicked homes, plots & commercial spaces — filtered exactly
                            the way you like, verified end to end.
                        </p>

                        {/* Search bar */}
                        <form
                            onSubmit={handleSearchSubmit}
                            className="mt-10 max-w-3xl mx-auto bg-white/[0.07] backdrop-blur-xl border border-white/20 rounded-[20px] p-2 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.45)] flex flex-col sm:flex-row gap-2 pl-fade pl-delay-2 hover:bg-white/[0.1] transition-colors"
                        >
                            <div className="relative sm:w-48 shrink-0">
                                <select
                                    value={
                                        filters.propertyTypes.length === 1
                                            ? filters.propertyTypes[0]
                                            : ''
                                    }
                                    onChange={handleTypeChange}
                                    aria-label="Property type"
                                    className="w-full appearance-none bg-white/[0.06] border border-white/15 rounded-xl pl-4 pr-9 py-3.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#7CB93D] cursor-pointer"
                                >
                                    <option value="" className="text-slate-800 bg-white">
                                        All Types
                                    </option>
                                    {typeOptions.map((t) => (
                                        <option
                                            key={t}
                                            value={t}
                                            className="text-slate-800 bg-white"
                                        >
                                            {t}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown
                                    size={16}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 pointer-events-none"
                                />
                            </div>
                            <div className="hidden sm:block w-px bg-white/15 my-2" />
                            <div className="relative flex-1">
                                <Search
                                    size={17}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7CB93D]"
                                />
                                <input
                                    type="text"
                                    value={keywordDraft}
                                    onChange={(e) => setKeywordDraft(e.target.value)}
                                    placeholder='Search "Farm house in Kolkata below 1 cr"'
                                    className="w-full bg-transparent border-none rounded-xl pl-11 pr-11 py-3.5 text-sm text-white placeholder:text-white/45 focus:outline-none"
                                />
                                <button
                                    type="button"
                                    aria-label="Voice search"
                                    onClick={handleVoiceSearch}
                                    className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
                                        isListening
                                            ? 'text-red-400 animate-pulse'
                                            : 'text-white/55 hover:text-[#7CB93D]'
                                    }`}
                                >
                                    <Mic size={17} />
                                </button>
                            </div>
                            <button
                                type="submit"
                                className="bg-gradient-to-r from-[#7CB93D] to-[#6FA82C] hover:from-[#6FA82C] hover:to-[#5F9424] text-white font-bold text-sm rounded-xl px-8 py-3.5 transition-all shadow-[0_8px_24px_-6px_rgba(124,185,61,0.55)] shrink-0 active:scale-[0.98]"
                            >
                                Search
                            </button>
                        </form>

                        {/* Purpose toggle inside hero — All / Buy / Sell / Rent / Resale */}
                        <div className="mt-7 flex justify-center pl-fade pl-delay-2">
                            <div
                                role="tablist"
                                aria-label="Listing purpose"
                                className="inline-flex bg-white/[0.08] backdrop-blur-xl border border-white/20 rounded-2xl p-1.5 gap-1 shadow-[0_16px_48px_-16px_rgba(0,0,0,0.4)]"
                            >
                                {HERO_PURPOSE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value || 'all'}
                                        type="button"
                                        role="tab"
                                        aria-selected={activePurpose === opt.value}
                                        onClick={() => handlePurposeChange(opt.value)}
                                        className={`px-4 sm:px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                                            activePurpose === opt.value
                                                ? 'bg-gradient-to-r from-[#7CB93D] to-[#6FA82C] text-white shadow-[0_8px_24px_-8px_rgba(124,185,61,0.75)] scale-105'
                                                : 'text-white/60 hover:text-white hover:bg-white/10'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Trust strip */}
                        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-[12px] font-semibold text-white/55 pl-fade pl-delay-3">
                            {[
                                { icon: '✓', label: '100% Verified' },
                                { icon: '⚡', label: 'Zero Brokerage' },
                                { icon: '★', label: 'Premium Support' },
                                { icon: '⌂', label: 'All Property Types' },
                            ].map((t) => (
                                <span key={t.label} className="flex items-center gap-1.5">
                                    <span className="w-5 h-5 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-[#B8F07A] text-[10px]">
                                        {t.icon}
                                    </span>
                                    {t.label}
                                </span>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ================= Body ================= */}
                <div className="max-w-7xl mx-auto px-5 lg:px-8 -mt-7">
                    <div className="lg:grid lg:grid-cols-[300px_1fr] lg:gap-8 items-start">
                        {/* Sidebar (desktop) */}
                        <aside className="hidden lg:block lg:sticky lg:top-24 pl-fade pl-delay-1">
                            {filterPanel(false)}
                        </aside>

                        {/* Main */}
                        <main className="pt-8 lg:pt-0 space-y-5">
                            {/* Toolbar */}
                            <div className="flex flex-wrap items-center justify-between gap-3 bg-white/90 backdrop-blur rounded-2xl border border-[#1E4C8C]/[0.07] shadow-[0_4px_24px_-8px_rgba(21,57,100,0.1)] px-4 sm:px-5 py-3.5 pl-fade pl-delay-1">
                                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                    <button
                                        onClick={() => setIsMobileFilterOpen(true)}
                                        className="lg:hidden flex items-center gap-2 px-4 py-2.5 border border-[#1E4C8C]/12 rounded-xl text-sm font-semibold text-[#1E4C8C] hover:border-[#7CB93D] hover:text-[#6FA82C] hover:shadow-[0_4px_14px_-4px_rgba(124,185,61,0.3)] transition-all"
                                    >
                                        <SlidersHorizontal className="w-4 h-4" />
                                        Filters
                                        {activeCount > 0 && (
                                            <span className="w-5 h-5 rounded-full bg-[#7CB93D] text-white text-[11px] font-bold flex items-center justify-center shadow-[0_2px_8px_rgba(124,185,61,0.5)]">
                                                {activeCount}
                                            </span>
                                        )}
                                    </button>

                                    <p className="text-sm text-stone">
                                        {loading ? (
                                            <span className="inline-flex items-center gap-2">
                                                <span className="w-3.5 h-3.5 rounded-full border-2 border-[#7CB93D] border-t-transparent animate-spin" />
                                                Loading listings…
                                            </span>
                                        ) : (
                                            <>
                                                Showing{' '}
                                                <span className="font-bold text-[#153964]">
                                                    {startIdx}–{endIdx}
                                                </span>{' '}
                                                of{' '}
                                                <span className="font-bold text-[#153964]">
                                                    {meta.total}
                                                </span>{' '}
                                                properties
                                            </>
                                        )}
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    {/* Sort */}
                                    <div className="relative group">
                                        <select
                                            value={filters.sort}
                                            onChange={(e) => handleSortChange(e.target.value)}
                                            aria-label="Sort properties"
                                            className="appearance-none bg-white border border-[#1E4C8C]/12 rounded-xl pl-3.5 pr-9 py-2.5 text-[13px] font-semibold text-[#1E4C8C] hover:border-[#7CB93D] focus:outline-none focus:border-[#7CB93D] focus:ring-2 focus:ring-[#7CB93D]/20 transition-all cursor-pointer shadow-sm"
                                        >
                                            {SORT_OPTIONS.map((o) => (
                                                <option key={o.value} value={o.value}>
                                                    {o.label}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronRight
                                            size={14}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-[#1E4C8C]/50 group-hover:text-[#6FA82C] pointer-events-none transition-colors"
                                        />
                                    </div>

                                    {/* View toggle */}
                                    <div className="flex items-center gap-0.5 bg-white border border-[#1E4C8C]/12 p-1 rounded-xl shadow-sm">
                                        <button
                                            onClick={() => setViewMode('grid')}
                                            aria-label="Grid view"
                                            aria-pressed={viewMode === 'grid'}
                                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
                                                viewMode === 'grid'
                                                    ? 'bg-[#153964] text-white shadow-[0_3px_10px_-3px_rgba(21,57,100,0.5)]'
                                                    : 'text-[#1E4C8C]/45 hover:text-[#1E4C8C] hover:bg-[#F7FAFC]'
                                            }`}
                                        >
                                            <Grid className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => setViewMode('list')}
                                            aria-label="List view"
                                            aria-pressed={viewMode === 'list'}
                                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
                                                viewMode === 'list'
                                                    ? 'bg-[#153964] text-white shadow-[0_3px_10px_-3px_rgba(21,57,100,0.5)]'
                                                    : 'text-[#1E4C8C]/45 hover:text-[#1E4C8C] hover:bg-[#F7FAFC]'
                                            }`}
                                        >
                                            <List className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Active filter chips */}
                            {chips.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 pl-fade">
                                    {chips.map((chip) => (
                                        <button
                                            key={chip.key}
                                            onClick={chip.onRemove}
                                            className="group flex items-center gap-1.5 bg-white border border-[#1E4C8C]/10 hover:border-[#A1463F]/50 hover:bg-[#A1463F]/5 text-[#1E4C8C] text-[13px] font-semibold rounded-full pl-3.5 pr-2.5 py-1.5 shadow-sm transition-all"
                                        >
                                            {chip.label}
                                            <X size={13} className="text-stone group-hover:text-[#A1463F]" />
                                        </button>
                                    ))}
                                    <button
                                        onClick={handleReset}
                                        className="text-[13px] font-bold text-[#6FA82C] hover:text-[#153964] transition-colors"
                                    >
                                        Clear all
                                    </button>
                                </div>
                            )}

                            {/* Results */}
                            {loading ? (
                                <div
                                    className={
                                        viewMode === 'grid'
                                            ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6'
                                            : 'grid grid-cols-1 gap-5 sm:gap-6'
                                    }
                                >
                                    {Array.from({ length: 6 }).map((_, i) => (
                                        <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-[0_4px_24px_-6px_rgba(21,57,100,0.08)] border border-[#1E4C8C]/[0.06] animate-pulse">
                                            <div className="aspect-[4/3] pl-skel" />
                                            <div className="p-5 space-y-3">
                                                <div className="h-4 w-24 pl-skel rounded-full" />
                                                <div className="h-5 w-3/4 pl-skel rounded-full" />
                                                <div className="h-4 w-1/2 pl-skel rounded-full" />
                                                <div className="h-9 w-full pl-skel rounded-xl mt-4" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : properties.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-center py-24 bg-white rounded-3xl border border-dashed border-[#1E4C8C]/15 shadow-[0_4px_24px_-8px_rgba(21,57,100,0.06)] pl-fade">
                                    <span className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#EAF1FB] to-[#EAF6DE] flex items-center justify-center mb-6 shadow-inner">
                                        <SearchX size={32} className="text-[#1E4C8C]" />
                                    </span>
                                    <p className="font-display text-2xl text-[#153964] font-medium">
                                        No properties match your filters
                                    </p>
                                    <p className="text-sm text-stone mt-2.5 max-w-md leading-relaxed">
                                        Try broadening your search or clearing some filters to
                                        see more listings.
                                    </p>
                                    <button
                                        onClick={handleReset}
                                        className="mt-7 bg-gradient-to-r from-[#153964] to-[#1E4C8C] hover:from-[#0F2D52] hover:to-[#153964] text-white text-sm font-bold rounded-xl px-7 py-3.5 shadow-[0_8px_24px_-6px_rgba(21,57,100,0.4)] transition-all active:scale-[0.98]"
                                    >
                                        Clear All Filters
                                    </button>
                                </div>
                            ) : (
                                <div
                                    className={
                                        viewMode === 'grid'
                                            ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6'
                                            : 'grid grid-cols-1 gap-5 sm:gap-6'
                                    }
                                >
                                    {properties.map((property, idx) => (
                                        <div
                                            key={property.id}
                                            className="pl-fade"
                                            style={{ animationDelay: `${Math.min(idx, 8) * 55}ms` }}
                                        >
                                            <PropertyCard
                                                property={property}
                                                variant={viewMode === 'list' ? 'row' : 'grid'}
                                                isWishlisted={isWishlisted(property.id)}
                                                isCompared={compareList.includes(property.id)}
                                                onToggleWishlist={toggleWishlist}
                                                onToggleCompare={handleToggleCompare}
                                                onViewDetails={handleViewDetails}
                                                onContactOwner={handleContactOwner}
                                                onShare={handleShare}
                                                className={
                                                    viewMode === 'list'
                                                        ? 'hover:border-[#7CB93D]/40'
                                                        : 'h-full hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-16px_rgba(21,57,100,0.22)] hover:border-[#7CB93D]/40'
                                                }
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Pagination */}
                            {!loading && properties.length > 0 && (
                                <Pagination
                                    page={meta.page}
                                    totalPages={meta.totalPages}
                                    onChange={handlePageChange}
                                />
                            )}
                        </main>
                    </div>
                </div>
            </div>

            {/* ================= Compare tray ================= */}
            {compareList.length > 0 && (
                <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
                    <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 bg-white/95 backdrop-blur-xl border border-[#1E4C8C]/15 rounded-2xl shadow-[0_24px_60px_-16px_rgba(21,57,100,0.4)] pl-3 pr-3 py-2.5 max-w-full">
                        <span className="hidden sm:flex items-center gap-1.5 text-[13px] font-bold text-[#153964] pr-2.5 mr-0.5 border-r border-[#1E4C8C]/10 shrink-0">
                            <GitCompare size={16} className="text-[#6FA82C]" />
                            {compareList.length}/3
                        </span>
                        {compareItems.map((p) => (
                            <span key={p.id} className="relative shrink-0">
                                <img
                                    src={p.images?.[0] || PLACEHOLDER}
                                    alt=""
                                    className="w-11 h-11 rounded-lg object-cover border border-[#1E4C8C]/10"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleToggleCompare(p.id)}
                                    aria-label="Remove from compare"
                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#153964] text-white flex items-center justify-center hover:bg-[#A1463F] transition-colors shadow-sm"
                                >
                                    <X size={11} />
                                </button>
                            </span>
                        ))}
                        <button
                            type="button"
                            onClick={() => setCompareOpen(true)}
                            disabled={compareItems.length < 2}
                            className="bg-gradient-to-r from-[#7CB93D] to-[#6FA82C] hover:from-[#6FA82C] hover:to-[#5F9424] text-white text-sm font-bold rounded-xl px-4 sm:px-5 py-2.5 transition-all shadow-[0_8px_22px_-6px_rgba(124,185,61,0.6)] disabled:opacity-45 disabled:shadow-none active:scale-[0.97] shrink-0"
                        >
                            Compare
                        </button>
                        <button
                            type="button"
                            onClick={() => setCompareList([])}
                            className="text-[13px] font-semibold text-slate-500 hover:text-[#A1463F] transition-colors shrink-0 px-1"
                        >
                            Clear
                        </button>
                    </div>
                </div>
            )}

            {/* ================= Compare modal ================= */}
            {compareOpen && compareItems.length >= 2 && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Compare properties"
                >
                    <div
                        className="absolute inset-0 bg-[#0F2D52]/70 backdrop-blur-sm"
                        onClick={() => setCompareOpen(false)}
                    />
                    <div className="relative bg-white rounded-3xl w-full max-w-4xl max-h-[86vh] overflow-y-auto shadow-[0_40px_100px_-24px_rgba(15,45,82,0.5)]">
                        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#1E4C8C]/10 px-5 sm:px-6 py-4 flex items-center justify-between gap-3 rounded-t-3xl">
                            <div className="min-w-0">
                                <h3 className="font-display text-lg sm:text-xl text-[#153964] font-medium">
                                    Compare Properties
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Side-by-side view of {compareItems.length} shortlisted
                                    properties
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCompareOpen(false)}
                                aria-label="Close compare"
                                className="w-9 h-9 shrink-0 rounded-full bg-[#F7FAFC] hover:bg-[#EAF1FB] border border-[#1E4C8C]/10 flex items-center justify-center text-[#1E4C8C] transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-4 sm:p-6 overflow-x-auto">
                            <div
                                className="min-w-[540px]"
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: `130px repeat(${compareItems.length}, minmax(170px, 1fr))`,
                                }}
                            >
                                {/* Header: images + titles */}
                                <div className="p-3" />
                                {compareItems.map((p) => (
                                    <div key={`h-${p.id}`} className="p-3">
                                        <div className="relative rounded-2xl overflow-hidden aspect-[4/3] mb-2.5 bg-[#EAF1FB]">
                                            <img
                                                src={p.images?.[0] || PLACEHOLDER}
                                                alt={p.title}
                                                className="w-full h-full object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleToggleCompare(p.id)}
                                                aria-label="Remove from compare"
                                                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 hover:bg-white text-[#153964] flex items-center justify-center shadow-sm transition-colors"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                        <p
                                            className="text-sm font-semibold text-[#153964] leading-snug line-clamp-2"
                                            title={p.title}
                                        >
                                            {p.title}
                                        </p>
                                    </div>
                                ))}

                                {/* Data rows */}
                                {COMPARE_ROWS.map((row, i) => (
                                    <React.Fragment key={row.label}>
                                        <div
                                            className={`px-3 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 ${i % 2 ? 'bg-[#F7FAFC]' : ''}`}
                                        >
                                            {row.label}
                                        </div>
                                        {compareItems.map((p) => (
                                            <div
                                                key={`${row.label}-${p.id}`}
                                                className={`px-3 py-3 text-sm font-medium text-slate-700 ${i % 2 ? 'bg-[#F7FAFC]' : ''}`}
                                            >
                                                {row.get(p)}
                                            </div>
                                        ))}
                                    </React.Fragment>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ================= Mobile filter drawer ================= */}
            {isMobileFilterOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="flex-1 bg-[#0F2D52]/60 backdrop-blur-sm"
                        onClick={() => setIsMobileFilterOpen(false)}
                    />
                    <div className="relative ml-auto w-full max-w-sm h-full bg-[#F7FAFC] shadow-2xl overflow-y-auto">
                        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E4C8C]/10 bg-white sticky top-0 z-10">
                            <h2 className="font-display text-lg text-[#153964] font-medium">
                                Refine Search
                            </h2>
                            <button
                                onClick={() => setIsMobileFilterOpen(false)}
                                aria-label="Close filters"
                                className="w-9 h-9 rounded-full bg-[#F7FAFC] border border-[#1E4C8C]/10 flex items-center justify-center text-slate-500 hover:bg-[#EAF1FB] hover:text-[#1E4C8C] transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-4">{filterPanel(true)}</div>
                    </div>
                </div>
            )}
        </>
    );
}
