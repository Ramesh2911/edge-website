import { Link } from "react-router-dom";

export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  viewAll,
  viewAllLabel = "View All",
  align = "center",
}) {
  const heading = (
    <>
      {eyebrow && (
        <span className="block text-xs font-semibold tracking-[0.2em] text-[#6FA82C] uppercase">
          {eyebrow}
        </span>
      )}
      <h2 className="font-display text-3xl sm:text-4xl text-[#1E4C8C] font-medium mt-2">
        {title}
      </h2>
      {subtitle && (
        <p className="text-slate-500 mt-2.5 text-[15px] leading-relaxed">{subtitle}</p>
      )}
    </>
  );

  const link =
    viewAll &&
    (align === "row" ? (
      <Link
        to={viewAll}
        className="inline-block shrink-0 text-sm font-semibold text-[#6FA82C] hover:text-[#1E4C8C] transition-colors"
      >
        {viewAllLabel} →
      </Link>
    ) : (
      <Link
        to={viewAll}
        className="inline-block text-sm font-semibold text-[#6FA82C] hover:text-[#1E4C8C] transition-colors mt-3"
      >
        {viewAllLabel} →
      </Link>
    ));

  if (align === "row") {
    return (
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="max-w-2xl">{heading}</div>
        {link}
      </div>
    );
  }

  return (
    <div className="text-center max-w-2xl mx-auto">
      {heading}
      {link}
    </div>
  );
}
