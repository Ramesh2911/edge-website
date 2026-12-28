import { useState, useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Home,
  CalendarDays,
  Newspaper,
  Tag,
  Clock,
  Copy,
  Check,
} from "lucide-react";
import { blogPosts } from "../../data/staticData";
import blogService from "../../services/blog.service";
import { slugify } from "./BlogPage";
import { resolveImageUrl } from "../../utils/imageUrl";

const GRADIENTS = [
  "from-amber-200 to-orange-100",
  "from-emerald-200 to-teal-100",
  "from-violet-200 to-purple-100",
  "from-rose-200 to-red-100",
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const fmtDate = (v, fallback) => {
  if (!v) return fallback || "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
};

const toPost = (p, i) => ({
  ...p,
  slug: p.slug || slugify(p.title),
  image: resolveImageUrl(p.image || p.image_url) || "",
  gradient: p.gradient || GRADIENTS[i % GRADIENTS.length],
  displayDate: fmtDate(p.post_date, p.date),
});

const staticByIdSlug = (slug) => {
  const idx = blogPosts.findIndex((p) => slugify(p.title) === slug);
  return idx >= 0 ? toPost(blogPosts[idx], idx) : null;
};

/** excerpt word-count ÷ 200 wpm → "3 min read" */
const readMins = (t) =>
  Math.max(1, Math.round(String(t || "").trim().split(/\s+/).filter(Boolean).length / 200));

export default function BlogDetailPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  // Reading progress (page scroll %)
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [slug]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      /* clipboard blocked — still show feedback */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setPost(null);

    const fallback = staticByIdSlug(slug);

    blogService
      .getPost(slug)
      .then((res) => {
        if (!alive) return;
        const data = res?.data?.data;
        setPost(data ? toPost(data, 0) : fallback);
      })
      .catch(() => {
        if (alive) setPost(fallback);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    blogService
      .getPosts()
      .then((res) => {
        const data = res?.data?.data;
        if (alive && Array.isArray(data) && data.length) {
          setRelated(data.map(toPost).filter((p) => p.slug !== slug));
        } else if (alive) {
          setRelated(blogPosts.map(toPost).filter((p) => p.slug !== slug));
        }
      })
      .catch(() => {
        if (alive) setRelated(blogPosts.map(toPost).filter((p) => p.slug !== slug));
      });

    return () => {
      alive = false;
    };
  }, [slug]);

  const relatedList = useMemo(() => related.slice(0, 3), [related]);

  if (loading) {
    return (
      <main className="bg-[#FBF7EF] min-h-screen">
        <div className="max-w-3xl mx-auto px-5 lg:px-8 py-16 space-y-5 animate-pulse">
          <div className="h-4 w-40 rounded bg-slate-200" />
          <div className="h-8 w-5/6 rounded bg-slate-200" />
          <div className="h-64 rounded-2xl bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-5/6 rounded bg-slate-100" />
          <div className="h-4 w-2/3 rounded bg-slate-100" />
        </div>
      </main>
    );
  }

  if (!post) {
    return (
      <main className="bg-[#FBF7EF] min-h-screen flex items-center justify-center px-5">
        <div className="text-center py-16 max-w-md">
          <div className="w-14 h-14 rounded-2xl bg-[#EAF1FB] text-[#1E4C8C] flex items-center justify-center mx-auto mb-5">
            <Newspaper size={24} />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1E4C8C] mb-3">
            Article not found
          </h1>
          <p className="text-slate-500 text-sm mb-6">
            Ei article ta pawa jay na, apni bojhe felun. Onno articles dekhe nen.
          </p>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 bg-[#7CB93D] hover:bg-[#6FA82C] text-white px-6 py-3 rounded-xl font-semibold text-sm transition-colors"
          >
            <ArrowLeft size={16} /> Back to Blog
          </Link>
        </div>
      </main>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${post.title} | Edge Mile Realty`}</title>
        <meta name="description" content={post.excerpt || ""} />
        <meta property="og:title" content={`${post.title} | Edge Mile Realty`} />
        <meta property="og:description" content={post.excerpt || ""} />
        <meta property="og:type" content="article" />
        {post.image && <meta property="og:image" content={post.image} />}
      </Helmet>

      {/* Reading progress bar (under sticky header) */}
      <div className="fixed top-16 sm:top-[72px] left-0 right-0 h-1 z-40 bg-[#1E4C8C]/10">
        <div
          className="h-full bg-gradient-to-r from-[#7CB93D] to-[#8BC53F] transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Hero */}
      <div className="relative overflow-hidden bg-[#153964] text-white">
        {post.image && (
          <img
            src={post.image}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-30 blur-[2px] scale-105"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#153964] via-[#1E4C8C]/92 to-[#1E4C8C]/75" />
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#8BC53F]/20 blur-3xl" />

        <div className="relative max-w-4xl mx-auto px-5 lg:px-8 py-12 sm:py-16">
          <div className="flex items-center gap-2 text-sm text-white/60 mb-5 flex-wrap">
            <Link to="/" className="hover:text-[#8BC53F] transition inline-flex items-center gap-1">
              <Home size={14} /> Home
            </Link>
            <ChevronRight size={14} />
            <Link to="/blog" className="hover:text-[#8BC53F] transition">
              Blog
            </Link>
            <ChevronRight size={14} />
            <span className="text-white/90 line-clamp-1">{post.title}</span>
          </div>

          <motion.div initial="hidden" animate="visible" variants={fadeUp}>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-[#4C7A1F] bg-[#EAF6DE] rounded-full px-3 py-1">
              {post.tag || "Article"}
            </span>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold leading-tight mt-4">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 mt-5 text-sm text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} /> {post.displayDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} /> {readMins(post.excerpt)} min read
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Tag size={14} /> {post.tag || "Insights"}
              </span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Cover image */}
      {post.image && (
        <div className="bg-[#FBF7EF]">
          <div className="max-w-4xl mx-auto px-5 lg:px-8 -mt-8 relative z-10">
            <div
              className={`h-56 sm:h-80 rounded-2xl overflow-hidden bg-gradient-to-br ${post.gradient} shadow-lift border border-white/60`}
            >
              <img
                src={post.image}
                alt={post.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Article */}
      <main className="bg-[#FBF7EF]">
        <motion.article
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="max-w-3xl mx-auto px-5 lg:px-8 pt-10 pb-6"
        >
          {/* Real content — excerpt holds the article (blank-line separated paragraphs) */}
          {(() => {
            const paras = String(post.excerpt || "")
              .split(/\r?\n\s*\r?\n/)
              .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
              .filter(Boolean);
            return paras.length ? (
              <div className="space-y-5">
                {paras.map((p, i) => (
                  <p
                    key={i}
                    className={`text-slate-700 leading-relaxed text-[15px] sm:text-base ${
                      i === 0
                        ? "text-lg sm:text-xl font-medium first-letter:font-display first-letter:text-6xl first-letter:leading-[0.85] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#6FA82C]"
                        : ""
                    }`}
                  >
                    {p}
                  </p>
                ))}
              </div>
            ) : null;
          })()}

          {/* Share */}
          <div className="mt-10 flex items-center gap-3 flex-wrap">
            <span className="text-xs font-semibold tracking-[0.15em] uppercase text-slate-500">
              Share
            </span>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-[#1E4C8C]/15 text-[#1E4C8C] hover:border-[#7CB93D] hover:text-[#6FA82C] rounded-full px-3.5 py-2 transition-colors"
            >
              {copied ? <Check size={13} className="text-[#6FA82C]" /> : <Copy size={13} />}
              {copied ? "Copied!" : "Copy link"}
            </button>
            <a
              href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                typeof window !== "undefined" ? window.location.href : ""
              )}&text=${encodeURIComponent(post.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-[#1E4C8C]/15 text-[#1E4C8C] hover:border-[#7CB93D] hover:text-[#6FA82C] rounded-full px-3.5 py-2 transition-colors"
            >
              <span className="font-bold">X</span> Post
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                typeof window !== "undefined" ? window.location.href : ""
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-[#1E4C8C]/15 text-[#1E4C8C] hover:border-[#7CB93D] hover:text-[#6FA82C] rounded-full px-3.5 py-2 transition-colors"
            >
              <span className="font-bold">f</span> Share
            </a>
          </div>

          <div className="mt-8 pt-6 border-t border-[#1E4C8C]/10 flex items-center justify-between gap-4 flex-wrap">
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E4C8C] hover:text-[#6FA82C] transition-colors"
            >
              <ArrowLeft size={15} /> All articles
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 bg-[#7CB93D] hover:bg-[#6FA82C] text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors"
            >
              Talk to an advisor <ArrowRight size={14} />
            </Link>
          </div>
        </motion.article>

        {/* Related */}
        {relatedList.length > 0 && (
          <section className="max-w-7xl mx-auto px-5 lg:px-8 py-12 sm:py-16 border-t border-[#1E4C8C]/10 mt-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-semibold tracking-[0.2em] text-[#6FA82C] uppercase">
                Keep Reading
              </span>
              <h2 className="font-display text-2xl sm:text-3xl text-[#1E4C8C] mt-3 font-medium">
                Related Articles
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedList.map((r) => (
                <Link
                  key={r.id}
                  to={`/blog/${r.slug}`}
                  className="group block bg-white rounded-3xl border border-[#1E4C8C]/10 overflow-hidden hover:shadow-lift hover:-translate-y-1 transition-all"
                >
                  <div className={`h-40 bg-gradient-to-br ${r.gradient} relative overflow-hidden`}>
                    <img
                      src={r.image}
                      alt={r.title}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#153964]/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wide text-[#4C7A1F] bg-[#EAF6DE]/95 backdrop-blur rounded-full px-2.5 py-1">
                      {r.tag || "Article"}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-slate-500">
                      {r.displayDate} · {readMins(r.excerpt)} min read
                    </p>
                    <h3 className="font-display text-base text-[#1E4C8C] font-medium mt-1.5 leading-snug group-hover:text-[#6FA82C] transition-colors line-clamp-2">
                      {r.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
