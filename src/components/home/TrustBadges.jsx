import { ShieldCheck, BadgePercent, Headset, LockKeyhole } from "lucide-react";
import { trustStrip } from "../../data/staticData";

const iconMap = { ShieldCheck, BadgePercent, Headset, LockKeyhole };

export default function TrustBadges() {
  return (
    <section className="max-w-7xl mx-auto px-5 lg:px-8 pb-4">
      <div className="bg-[#EAF1FB] rounded-2xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#1E4C8C]/10 overflow-hidden">
        {trustStrip.map((item) => {
          const Icon = iconMap[item.icon] ?? ShieldCheck;
          return (
            <div
              key={item.label}
              className="flex items-center gap-3 px-5 py-5 transition-colors hover:bg-white/60"
            >
              <span className="w-9 h-9 rounded-full bg-[#EAF6DE] flex items-center justify-center shrink-0">
                <Icon size={18} className="text-[#6FA82C]" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#1E4C8C] leading-tight">{item.label}</p>
                <p className="text-xs text-slate-500">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}