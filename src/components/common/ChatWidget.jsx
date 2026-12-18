import { useState, useRef, useEffect, useMemo } from "react";
import {
  MessageCircle,
  X,
  Send,
  Mic,
  MapPin,
  Building2,
  Loader2,
} from "lucide-react";
import propertyService from "../../services/property.service";
import chatService from "../../services/chat.service";
import { resolveImageUrl } from "../../utils/imageUrl";
import { formatPrice } from "../../utils/formatPrice";

// ------------------------------------------------------------
// Offline fallback knowledge (used only if /chat/knowledge fails)
// ------------------------------------------------------------
const DEFAULT_KB = [
  {
    id: "greeting",
    keys: ["hi", "hello", "hey", "hii", "helo", "namaste", "good morning", "good evening", "good afternoon", "yo"],
    text: "Hello! 👋 Welcome to EDGE MILE REALTY. How can I help you today?",
  },
  {
    id: "capabilities",
    keys: ["what can you", "help me", "how to use", "options", "commands", "features"],
    text: "I can help you with:\n• Searching properties (try: \"3 BHK in Kolkata\", \"Villa\", \"Ready to move\")\n• Property details (price, area, bedrooms, amenities — ask after a search)\n• Budget searches (try: \"flat under 50 lakh\")\n• EMI, loan, legal & registration info\n• Listing your property & contact details\n\nWhat would you like to know?",
  },
  {
    id: "contact",
    keys: ["contact", "contact us", "phone", "email", "call", "support", "number", "whatsapp"],
    text: "You can reach us at support@edgemilerealty.com or call us at +91-XXXXX-XXXXX. You can also use the Contact page on this site for a quick callback.",
    url: "/contact",
    urlLabel: "Open Contact page",
  },
  {
    id: "about",
    keys: ["about", "about us", "about edge", "about company"],
    text: "EDGE MILE REALTY is a premium real estate platform for verified residential and commercial properties.",
    url: "/about",
    urlLabel: "Open About page",
  },
  {
    id: "farewell",
    keys: ["bye", "goodbye", "see you", "take care", "good night", "gtg"],
    text: "Goodbye! 👋 Have a great day. Feel free to come back anytime if you need help with properties.",
  },
  {
    id: "thanks",
    keys: ["thank", "thanks", "thank you", "thx", "appreciate"],
    text: "You're welcome! 😊 Is there anything else I can help you with — property search, listing, or contact details?",
  },
];

const GREETING =
  "Hello! Welcome to EDGE MILE REALTY. Ask me anything about properties, or tap a category below to explore.";

const NO_MATCH =
  "I couldn't find any properties matching that search 🤔\n\nTry different words — like \"3 BHK\", \"Villa\", \"Plot\", \"under 50 lakh\", or a city name. You can also tap a category below.";

const FALLBACK_HELP =
  "Hmm, I didn't quite catch that 🤔\n\nYou can ask me things like:\n• \"2 BHK in Kolkata\"\n• \"flat under 50 lakh\"\n• \"EMI koto hobe?\"\n• \"Contact support\"";

const NEED_CONTEXT =
  "I can answer that for a property shown in this chat.\n\nSearch first — try \"3 BHK in Kolkata\" or tap a category — then ask me things like \"price\", \"area\", \"bedrooms\", \"amenities\" or \"floor plan\".";

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

const fmt = (n) => Number(n || 0).toLocaleString("en-IN");

const getPrice = (p) => formatPrice(p?.price);

const getLocation = (p) => {
  if (p?.city) return `${p.city}${p.state ? `, ${p.state}` : ""}`;
  return p?.address || "Location N/A";
};

const unwrap = (res) => {
  const data = res?.data?.data ?? res?.data ?? [];
  return Array.isArray(data) ? data : [];
};

const escapeReg = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Knowledge base match: exact-key (word boundary for short keys) > substring
const matchKnowledge = (input, kb) => {
  const lower = input.toLowerCase().trim();
  for (const entry of kb) {
    const hit = (entry.keys || []).some((k) => {
      const key = String(k).toLowerCase();
      if (key.length <= 3) {
        return new RegExp(`(^|[^a-z])${escapeReg(key)}([^a-z]|$)`).test(lower);
      }
      return lower.includes(key);
    });
    if (hit) return entry;
  }
  return null;
};

// Details-of-current-property questions (English + Bengali)
const DETAILS_KINDS = [
  { kind: "floorplan", re: /\bfloor[\s-]?plans?\b|ফ্লোর[\s-]?প্ল্যান/ },
  { kind: "amenities", re: /\bamenities\b|\bamenity\b|\bfacilities\b|সুবিধা/ },
  { kind: "bedroom", re: /\bbedrooms?\b|\bbeds?\b|\bbhk\b|বেডরুম/ },
  { kind: "price", re: /\bprice\b|\bcost\b|\brate\b|\bhow much\b|দাম|কত টাকা/ },
  { kind: "location", re: /\blocation\b|\baddress\b|কোথায়|অবস্থান/ },
  { kind: "area", re: /\bsq\.?\s?ft\b|\bsqft\b|square\s?feet|\barea\b|\bsize\b|বর্গ/ },
];

// Kinds that never make sense without a property in chat context
const STRONG_KINDS = new Set(["price", "bedroom", "amenities", "floorplan"]);

const matchDetailsKind = (text) => {
  const hit = DETAILS_KINDS.find((d) => d.re.test(text));
  return hit ? hit.kind : null;
};

// Structured facets: bhk, budget, ready-to-move, type, property_for
const parseFacets = (raw) => {
  const ascii = String(raw || "")
    .toLowerCase()
    .replace(/[^\x20-\x7E]+/g, " ");
  const f = {};

  const bhk = ascii.match(/(\d+)\s*bhk/);
  if (bhk) f.bedroom = Number(bhk[1]);

  const toAmt = (n, u) => {
    const x = parseFloat(n);
    if (u.startsWith("crore") || u === "cr") return Math.round(x * 10000000);
    if (u.startsWith("lakh") || u === "lac") return Math.round(x * 100000);
    if (u === "k" || u.startsWith("thousand")) return Math.round(x * 1000);
    return Math.round(x);
  };

  const range = ascii.match(
    /(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(crore|cr|lakhs|lakh|lac|k|thousand)\b/
  );
  if (range) {
    const a = toAmt(range[1], range[2]);
    const b = toAmt(range[2], range[2]);
    f.minPrice = Math.min(a, b);
    f.maxPrice = Math.max(a, b);
  } else {
    const single = ascii.match(
      /(\d+(?:\.\d+)?)\s*(crore|cr|lakhs|lakh|lac|k|thousand)\b/
    );
    if (single) {
      const amt = toAmt(single[1], single[2]);
      if (/(above|over|minimum|at least|min\b)/.test(ascii)) f.minPrice = amt;
      else f.maxPrice = amt;
    } else {
      const rawAmt = ascii.match(
        /(?:budget|under|below|within|price)\D{0,20}?(\d{6,9})\b/
      );
      if (rawAmt) {
        const amt = Number(rawAmt[1]);
        if (/(under|below|within|budget)/.test(ascii)) f.maxPrice = amt;
        else f.minPrice = amt;
      }
    }
  }

  if (/\bready[\s-]?to[\s-]?move\b/.test(ascii))
    f.construction_status = "Ready to Move";
  if (/\bcommercial\b/.test(ascii)) f.type = "Commercial";
  else if (/\bresidential\b/.test(ascii)) f.type = "Residential";
  if (/\brent\b|\brental\b/.test(ascii)) f.property_for = "Rent";
  else if (/\b(buy|sale|sell)\b/.test(ascii)) f.property_for = "Sale";

  return f;
};

// Remaining keyword after removing facet phrases (budget/bhk/ready/type words)
const facetKeyword = (raw) => {
  let kw = String(raw || "")
    .toLowerCase()
    .replace(/[^\x20-\x7E]+/g, " ");
  kw = kw.replace(/\d+\s*bhk/g, " ");
  kw = kw.replace(
    /\d+(?:\.\d+)?\s*(?:-\s*\d+(?:\.\d+)?\s*)?(crore|cr|lakhs|lakh|lac|k|thousand)\b/g,
    " "
  );
  kw = kw.replace(/\bready[\s-]?to[\s-]?move\b/g, " ");
  kw = kw.replace(
    /\b(residential|commercial|rent|rental|buy|sale|sell)\b/g,
    " "
  );
  kw = kw.replace(
    /\b(under|below|within|above|over|at least|minimum|budget|in|the|for|to|of|a|an|my|me|i|want|need|show|find|please|property|properties|flat|flats|home|homes|house|apartment)\b/g,
    " "
  );
  return kw.replace(/\s+/g, " ").trim();
};

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, sender: "bot", text: GREETING },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [categories, setCategories] = useState([]);
  const [kb, setKb] = useState(DEFAULT_KB);
  const [ctxProp, setCtxProp] = useState(null);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const categoriesLoadedRef = useRef(false);
  const detailsCacheRef = useRef(new Map());

  const SpeechAPI = useMemo(
    () =>
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null,
    []
  );
  const voiceSupported = Boolean(SpeechAPI);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  // Load knowledge base + category chips the first time the panel opens
  useEffect(() => {
    if (!isOpen || categoriesLoadedRef.current) return;
    categoriesLoadedRef.current = true;
    chatService
      .getKnowledge()
      .then((res) => {
        const data = res?.data?.data;
        if (Array.isArray(data) && data.length) setKb(data);
      })
      .catch(() => {}); // keep DEFAULT_KB
    propertyService
      .getCategories()
      .then((res) => {
        const data = unwrap(res).filter((c) => c.status !== 0);
        setCategories(data.slice(0, 8));
      })
      .catch(() => setCategories([]));
  }, [isOpen]);

  const pushMessage = (msg) =>
    setMessages((prev) => [...prev, { id: Date.now() + Math.random(), ...msg }]);

  // ----------------------------------------------------------
  // Details reply — answers price/area/bedrooms/… for the
  // property last shown in this chat (fetches full record once)
  // ----------------------------------------------------------
  const buildDetailsReply = async (p, kind) => {
    let full = detailsCacheRef.current.get(p.id);
    if (!full) {
      try {
        const res = await propertyService.getPropertyById(p.id);
        full = res.data?.data || res.data || null;
        if (full) detailsCacheRef.current.set(p.id, full);
      } catch {
        full = null;
      }
    }
    const d = full || p;
    const price = Number(String(d.price ?? "").replace(/[^0-9.]/g, "")) || 0;
    const area = Number(d.area) || 0;
    const psf = area > 0 ? Math.round(price / area) : 0;
    let text = "";
    if (kind === "price") {
      text = `Price: ₹${fmt(price)}${psf ? `\n₹${fmt(psf)} per sq.ft` : ""}`;
    } else if (kind === "area") {
      text = `Area: ${d.area ? `${fmt(d.area)} ${d.area_unit || "sq.ft"}` : "Not specified"}`;
    } else if (kind === "bedroom") {
      text = `Bedrooms: ${d.bedroom ?? "—"} · Bathrooms: ${d.bathroom ?? "—"}${
        d.balcony ? ` · Balconies: ${d.balcony}` : ""
      }${d.parking ? ` · Parking: ${d.parking}` : ""}`;
    } else if (kind === "location") {
      text = `Location: ${
        [d.address, d.city, d.state, d.pincode].filter(Boolean).join(", ") ||
        "Not specified"
      }`;
    } else if (kind === "amenities") {
      const list = Array.isArray(d.amenities) ? d.amenities : [];
      text = list.length
        ? `Amenities (${list.length}): ${list
            .map((a) => a.amenity_name)
            .join(", ")}`
        : "No amenities listed for this property.";
    } else if (kind === "floorplan") {
      const plans = Array.isArray(d.floor_plans)
        ? d.floor_plans
        : d.floor_plan
          ? [d.floor_plan]
          : [];
      text = plans.length
        ? `${plans.length} floor plan(s) uploaded — view them on the details page.`
        : "No floor plans uploaded for this property.";
    }
    text += `\n\n${d.property_title || "This property"}`;
    return {
      text,
      url: `/properties/details/${p.id}`,
      urlLabel: "Open property details",
    };
  };

  // ----------------------------------------------------------
  // Core reply flow:
  //   1) knowledge key match (text / link)
  //   2) details question about the property in chat context
  //   3) structured facets → /properties/filter
  //   4) keyword search → /properties/search
  // ----------------------------------------------------------
  const respond = async (text) => {
    setTyping(true);
    try {
      const trimmed = text.trim();
      if (!/[a-z0-9]/i.test(trimmed)) {
        pushMessage({ sender: "bot", text: FALLBACK_HELP });
        return;
      }

      // 1) Knowledge base (about → link, EMI → text, …)
      const entry = matchKnowledge(trimmed, kb);
      if (entry) {
        pushMessage({
          sender: "bot",
          text: entry.text,
          url: entry.url || null,
          urlLabel: entry.urlLabel || null,
        });
        return;
      }

      // 2) Details of the property shown in this chat
      const kind = matchDetailsKind(trimmed);
      if (kind && ctxProp) {
        const reply = await buildDetailsReply(ctxProp, kind);
        pushMessage({ sender: "bot", ...reply });
        return;
      }
      if (kind && !ctxProp && STRONG_KINDS.has(kind)) {
        pushMessage({ sender: "bot", text: NEED_CONTEXT });
        return;
      }

      // 3) Structured search — bhk / budget / ready-to-move / type
      const facets = parseFacets(trimmed);
      let results = [];
      if (Object.keys(facets).length > 0) {
        try {
          const params = { ...facets };
          const kw = facetKeyword(trimmed);
          if (kw) params.keyword = kw;
          const res = await propertyService.filterProperty(params);
          results = unwrap(res);
        } catch {
          results = [];
        }
      } else {
        // 4) Plain keyword search
        try {
          const res = await propertyService.searchProperty(trimmed);
          results = unwrap(res);
        } catch {
          results = [];
        }

        // Category-name fallback (e.g. "Villa") — match via category_id
        if (results.length === 0 && categories.length > 0) {
          const cat = categories.find(
            (c) => c.category_name.toLowerCase() === trimmed.toLowerCase()
          );
          if (cat) {
            try {
              const listRes = await propertyService.propertyList({ limit: 50 });
              const all = unwrap(listRes);
              results = all.filter((p) => p.category_id === cat.id);
            } catch {
              results = [];
            }
          }
        }

        // Token fallback — multi-word queries that miss SQL LIKE
        if (results.length === 0) {
          const tokens = trimmed
            .toLowerCase()
            .split(/\s+/)
            .filter((t) => t.length > 2);
          if (tokens.length) {
            try {
              const listRes = await propertyService.propertyList({ limit: 50 });
              const all = unwrap(listRes);
              results = all.filter((p) => {
                const haystack = [p.property_title, p.description, p.city, p.address, p.state, p.property_type]
                  .map((v) => String(v || "").toLowerCase())
                  .join(" ");
                return tokens.every((t) => haystack.includes(t));
              });
            } catch {
              results = [];
            }
          }
        }
      }

      if (results.length > 0) {
        const top = results.slice(0, 3);
        setCtxProp(top[0]);
        pushMessage({
          sender: "bot",
          text: `Found ${results.length} propert${
            results.length === 1 ? "y" : "ies"
          } matching "${trimmed}". Here are the top picks:`,
          kind: "properties",
          properties: top,
        });
        return;
      }

      pushMessage({ sender: "bot", text: NO_MATCH });
    } catch {
      pushMessage({ sender: "bot", text: FALLBACK_HELP });
    } finally {
      setTyping(false);
    }
  };

  const handleSend = (override) => {
    const trimmed = (typeof override === "string" ? override : input).trim();
    if (!trimmed || typing) return;

    pushMessage({ sender: "user", text: trimmed });
    setInput("");
    respond(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ----------------------------------------------------------
  // Voice input — speaks → auto-send
  // ----------------------------------------------------------
  const handleVoice = () => {
    if (!voiceSupported) return;

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    try {
      const rec = new SpeechAPI();
      recognitionRef.current = rec;
      rec.lang = "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      rec.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSend(transcript); // auto-send
      };

      rec.start();
    } catch {
      setListening(false);
    }
  };

  // ----------------------------------------------------------
  // Property suggestion card
  // ----------------------------------------------------------
  const PropertyCard = ({ property: p }) => {
    const image = p?.images?.[0] || p?.image_url || p?.cover_image || "";
    return (
      <a
        href={`/properties/details/${p.id}`}
        onClick={() => setCtxProp(p)}
        className="flex gap-2.5 bg-white border border-[#1E4C8C]/10 rounded-xl p-2 hover:border-[#8BC53F] hover:shadow-card transition-all"
      >
        <div className="w-16 h-16 rounded-lg bg-[#EAF6DE] overflow-hidden shrink-0 flex items-center justify-center">
          {image ? (
            <img
              src={resolveImageUrl(image)}
              alt={p.property_title || "Property"}
              loading="lazy"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <Building2 size={20} className="text-[#7CB93D]" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p
            className="text-[13px] font-semibold text-[#1E4C8C] truncate leading-tight"
            title={p.property_title}
          >
            {p.property_title || "Untitled Property"}
          </p>
          <p className="flex items-center gap-1 text-[11px] text-slate-500 truncate">
            <MapPin size={10} className="shrink-0" />
            {getLocation(p)}
          </p>
          <div className="flex items-center justify-between mt-0.5">
            <span className="text-sm font-bold text-[#6FA82C]">
              {getPrice(p)}
            </span>
            <span className="text-[11px] font-semibold text-[#1E4C8C]">
              View Details →
            </span>
          </div>
        </div>
      </a>
    );
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 font-sans">
      {isOpen && (
        <div className="mb-3 w-[340px] max-w-[calc(100vw-2.5rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-200">
          {/* Header */}
          <div className="bg-[#1E4C8C] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#8BC53F] flex items-center justify-center">
                <span className="text-white font-display text-xs font-bold">
                  EM
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold leading-none">
                  EDGE MILE REALTY Support
                </p>
                <p className="text-[10px] text-blue-200 mt-0.5">
                  We typically reply in a few minutes
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white transition-colors p-1"
              aria-label="Close chat"
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 h-72 bg-slate-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 text-sm rounded-2xl leading-relaxed whitespace-pre-line break-words ${
                    msg.sender === "user"
                      ? "bg-[#7CB93D] text-white rounded-br-md"
                      : "bg-white text-slate-700 border border-slate-200 rounded-bl-md shadow-sm"
                  }`}
                >
                  {msg.text}
                  {msg.url && (
                    <a
                      href={msg.url}
                      className="mt-2 flex items-center gap-1.5 w-fit text-[13px] font-semibold text-[#1E4C8C] bg-[#EAF1FB] border border-[#1E4C8C]/20 rounded-lg px-3 py-1.5 hover:bg-[#8BC53F] hover:text-white hover:border-[#8BC53F] transition-colors"
                    >
                      {msg.urlLabel || msg.url} →
                    </a>
                  )}
                  {msg.kind === "properties" && msg.properties && (
                    <div className="mt-2 space-y-2">
                      {msg.properties.map((p) => (
                        <PropertyCard key={p.id} property={p} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-md px-3.5 py-3 shadow-sm">
                  <Loader2
                    size={16}
                    className="animate-spin text-[#7CB93D]"
                  />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Category suggestion chips (from DB) */}
          {categories.length > 0 && (
            <div className="px-3 pt-2.5 pb-1 bg-white border-t border-slate-100">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => handleSend(cat.category_name)}
                    className="shrink-0 text-[11px] font-semibold text-[#1E4C8C] bg-[#EAF6DE] border border-[#8BC53F]/40 hover:bg-[#8BC53F] hover:text-white transition-colors rounded-full px-2.5 py-1"
                  >
                    {cat.category_name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input + voice + send */}
          <div className="border-t border-slate-200 bg-white p-3 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                listening ? "Listening..." : "Type or speak your message..."
              }
              className="flex-1 bg-slate-100 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7CB93D]"
            />
            <button
              onClick={handleVoice}
              disabled={!voiceSupported}
              title={
                voiceSupported
                  ? listening
                    ? "Stop voice input"
                    : "Speak your message"
                  : "Voice input not supported in this browser"
              }
              aria-label="Voice input"
              className={`rounded-xl p-2.5 transition-colors border ${
                listening
                  ? "bg-red-500 border-red-600 text-white animate-pulse"
                  : voiceSupported
                    ? "bg-slate-100 border-slate-200 text-[#1E4C8C] hover:bg-[#EAF6DE] hover:border-[#8BC53F]"
                    : "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              <Mic size={16} />
            </button>
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || typing}
              className="bg-[#7CB93D] hover:bg-[#6FA82C] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl p-2.5 transition-colors"
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Floating button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className={`ml-auto flex items-center justify-center w-14 h-14 rounded-full shadow-lg transition-all duration-200 ${
          isOpen
            ? "bg-slate-600 hover:bg-slate-700"
            : "bg-[#7CB93D] hover:bg-[#6FA82C]"
        }`}
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? (
          <X size={24} className="text-white" />
        ) : (
          <MessageCircle size={24} className="text-white" />
        )}
      </button>
    </div>
  );
}
