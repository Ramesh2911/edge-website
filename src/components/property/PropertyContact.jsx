import { useState } from "react";
import {
    Loader2,
    CheckCircle2,
    Send,
} from "lucide-react";

// ============================================================
// PropertyContact — simple enquiry form (right sticky column)
// ============================================================

export default function PropertyContact({
    contact = {},
    propertyTitle = "this property",
    onSubmit,
}) {
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [consent, setConsent] = useState(false);
    const [error, setError] = useState("");
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        message: "",
    });

    const { name = "our team" } = contact;

    const handleChange = (e) => {
        const { name: field, value } = e.target;
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (error) setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        // Point 15 — name, phone and email all mandatory.
        if (!formData.name.trim()) return setError("Name is required");
        const digits = formData.phone.replace(/\D/g, "");
        if (digits.length < 10 || digits.length > 15) return setError("A valid Phone number is required");
        const trimmedEmail = formData.email.trim();
        if (!trimmedEmail) return setError("Email is required");
        if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) return setError("Email is invalid");
        if (!consent) return setError("Please accept the authorisation to continue");
        setError("");
        setSubmitting(true);
        try {
            await onSubmit?.({ ...formData, email: trimmedEmail, phone: digits, consent });
            setSubmitted(true);
        } catch {
            // error already surfaced by onSubmit (toast) — keep the form open
        } finally {
            setSubmitting(false);
        }
    };

    const inputCls =
        "w-full border border-charcoal/12 rounded-xl px-4 py-3 text-sm bg-cream-deep/40 placeholder:text-stone/70 focus:outline-none focus:bg-white focus:border-gold focus:ring-2 focus:ring-gold/25 transition-all";

    return (
        <div className="bg-white rounded-2xl border border-charcoal/5 shadow-lift overflow-hidden lg:sticky lg:top-24">
            <div className="px-5 sm:px-6 pt-6 pb-6">
                {submitted ? (
                    <div className="flex flex-col items-center text-center py-8">
                        <span className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center mb-4">
                            <CheckCircle2 size={28} className="text-green-600" />
                        </span>
                        <p className="text-base font-semibold text-charcoal-deep">
                            Message sent
                        </p>
                        <p className="text-xs text-stone mt-1.5 max-w-[220px]">
                            {String(name).split(" ")[0]} will get back to you shortly.
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-charcoal-deep">
                                    Send an Enquiry
                                </p>
                                {propertyTitle && (
                                    <p
                                        className="text-[11px] text-stone truncate mt-0.5"
                                        title={propertyTitle}
                                    >
                                        Re: {propertyTitle}
                                    </p>
                                )}
                            </div>
                            <span className="text-[10px] uppercase tracking-widest text-gold-dark font-bold shrink-0">
                                Free
                            </span>
                        </div>

                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Your Name"
                            required
                            className={inputCls}
                        />
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="Email Address"
                            required
                            className={inputCls}
                        />
                        <input
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="Phone Number"
                            maxLength={15}
                            required
                            className={inputCls}
                        />
                        {error && (
                            <p className="text-xs text-red-600 font-medium">{error}</p>
                        )}

                        <label className="flex items-start gap-2.5 cursor-pointer select-none pt-0.5">
                            <input
                                type="checkbox"
                                checked={consent}
                                onChange={(e) => setConsent(e.target.checked)}
                                required
                                className="mt-0.5 w-4 h-4 shrink-0 accent-[#1E4C8C] cursor-pointer"
                            />
                            <span className="text-[11px] text-stone leading-relaxed">
                                <strong>I HAVE READ AND AGREE</strong> to the{" "}
                                <a
                                    href="/terms-and-conditions"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="underline text-charcoal-deep font-medium hover:text-gold-dark"
                                >
                                    Terms &amp; Condition
                                </a>{" "}
                                and{" "}
                                <a
                                    href="/privacy-policy"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="underline text-charcoal-deep font-medium hover:text-gold-dark"
                                >
                                    Privacy Policy
                                </a>{" "}
                                and authorise Edge Realty &amp; its team to contact me with
                                updates &amp; notification via Email/SMS/WhatsApp/Call. This will
                                override on DND/NDNC.
                            </span>
                        </label>

                        <button
                            type="submit"
                            disabled={submitting || !consent}
                            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-gold to-gold-dark hover:from-gold-dark hover:to-gold-dark text-white font-semibold text-sm rounded-xl py-3.5 shadow-card transition-all disabled:opacity-70 active:scale-[0.98]"
                        >
                            {submitting ? (
                                <Loader2 size={15} className="animate-spin" />
                            ) : (
                                <Send size={14} />
                            )}
                            {submitting ? "Sending..." : "Send Message"}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
