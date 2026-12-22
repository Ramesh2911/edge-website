import { Award, ShieldCheck, Star, Globe2, Handshake, Sparkles, Building2, Users } from 'lucide-react';
import usePageContent from '../../hooks/usePageContent';

// ============================================================
// AwardsMarquee — scrolling awards/trust strip.
// Shared by About (variant="about", white section) and the
// home hero banner top (variant="hero", glass overlay).
// Content comes from the `about_awards` site setting, so both
// places stay in sync when the admin edits it.
// ============================================================

const DEFAULT_AWARDS =
    'Top Broker 2024\nRERA Registered\nGoogle 4.9 Rating\nISO 9001 Certified\n12,000+ Happy Families\nLuxury Portfolio Award\n50+ Cities Covered\nTrusted Advisors';

const AWARD_ICONS = [Award, ShieldCheck, Star, Globe2, Handshake, Sparkles, Building2, Users];

const lineItems = (raw, fallback) =>
    String(raw || fallback || '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

export default function AwardsMarquee({ variant = 'about' }) {
    const content = usePageContent();
    const labels = lineItems(content.about_awards, DEFAULT_AWARDS);
    const items = [...labels, ...labels];
    const hero = variant === 'hero';

    return (
        <section
            className={
                hero
                    ? 'bg-black/35 backdrop-blur-[2px] border-b border-white/10 py-2.5 overflow-hidden'
                    : 'bg-white border-y border-[#1E4C8C]/8 py-5 overflow-hidden'
            }
        >
            <div className="partner-marquee flex w-max items-center">
                {items.map((label, i) => {
                    const Icon = AWARD_ICONS[(i % labels.length) % AWARD_ICONS.length];
                    return (
                        <div
                            key={`${label}-${i}`}
                            className={`flex items-center gap-2.5 shrink-0 ${hero ? 'px-5' : 'px-7'}`}
                            aria-hidden={i >= labels.length}
                        >
                            <span
                                className={`w-9 h-9 rounded-full flex items-center justify-center ${
                                    hero ? 'bg-white/15 text-[#D8F0B8]' : 'bg-[#EAF6DE] text-[#6FA82C]'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                            </span>
                            <span
                                className={`text-sm font-semibold whitespace-nowrap ${
                                    hero ? 'text-white' : 'text-[#1E4C8C]'
                                }`}
                            >
                                {label}
                            </span>
                            <span
                                className={`w-1 h-1 rounded-full ml-4 ${
                                    hero ? 'bg-white/30' : 'bg-[#1E4C8C]/20'
                                }`}
                            />
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
