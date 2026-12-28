import { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { X, Check } from "lucide-react";
import leadService, { createBuyerRequirement } from "../../services/lead.service";
import settingService from "../../services/setting.service";

const POPUP_DELAY_MS = 8000;

export default function LeadPopup() {
  const STAGE1_HEADING = "Find your dream Property";

  const [visible, setVisible] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [heading, setHeading] = useState(STAGE1_HEADING);
  const [newsletterHeading, setNewsletterHeading] = useState("Subscribe to our Newsletter");
  const newsletterHeadingRef = useRef(newsletterHeading);
  useEffect(() => {
    newsletterHeadingRef.current = newsletterHeading;
  }, [newsletterHeading]);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
  });

  // Stage-2 heading from admin site settings
  useEffect(() => {
    let alive = true;
    settingService
      .getPublic()
      .then((res) => {
        const data = res?.data?.data || res?.data || {};
        if (alive && data.popup_heading) setNewsletterHeading(data.popup_heading);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Delayed show (less aggressive), stage-1 → stage-2 heading swap with fade
  useEffect(() => {
    const shown = sessionStorage.getItem("lead_popup_shown");
    if (shown) return undefined;
    const show = setTimeout(() => setVisible(true), POPUP_DELAY_MS);
    const swap = setTimeout(() => {
      setHeading((h) => (h === STAGE1_HEADING ? newsletterHeadingRef.current : h));
    }, POPUP_DELAY_MS + 2500);
    return () => {
      clearTimeout(show);
      clearTimeout(swap);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "name") {
      const cleaned = value.replace(/[^A-Za-z ]/g, "");
      if (cleaned !== value) toast.error("Name can only contain letters");
      setForm((f) => ({ ...f, name: cleaned }));
      return;
    }
    if (name === "phone") {
      const cleaned = value.replace(/[^0-9]/g, "").slice(0, 15);
      if (cleaned !== value) toast.error("Phone can only contain numbers");
      setForm((f) => ({ ...f, phone: cleaned }));
      return;
    }
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleClose = () => {
    sessionStorage.setItem("lead_popup_shown", "true");
    setVisible(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Name and phone are required");
      return;
    }
    setLoading(true);
    try {
      await createBuyerRequirement(form);
      if (form.email?.trim()) {
        leadService.subscribeNewsletter(form.email.trim(), "popup").catch(() => {});
      }
      toast.success("Requirements submitted successfully!");
      setSubmitted(true);
      sessionStorage.setItem("lead_popup_shown", "true");
      setTimeout(() => setVisible(false), 2000);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Submission failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm lead-backdrop-enter"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-[#1E4C8C]/10 lead-modal-enter">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-full text-slate-500 hover:bg-[#EAF1FB] hover:text-[#1E4C8C] transition-colors"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="p-6 sm:p-8">
          {submitted ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#EAF6DE] flex items-center justify-center">
                <Check size={32} className="text-[#6FA82C]" />
              </div>
              <h3 className="font-display text-xl text-[#1E4C8C] mb-2">Thank You!</h3>
              <p className="text-slate-500">Our team will contact you shortly.</p>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <span className="block text-xs font-semibold tracking-[0.2em] text-[#6FA82C] uppercase mb-1.5">
                  Get in touch
                </span>
                <h2 key={heading} className="font-display text-2xl text-[#1E4C8C] lead-heading-fade">
                  {heading}
                </h2>
                <p className="text-sm text-slate-500 mt-1.5">
                  Tell us what you're looking for and we'll get back to you.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Your full name"
                    className="w-full px-4 py-2.5 rounded-lg border border-[#1E4C8C]/15 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7CB93D]/40 focus:border-[#7CB93D] transition"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Your phone number"
                    className="w-full px-4 py-2.5 rounded-lg border border-[#1E4C8C]/15 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7CB93D]/40 focus:border-[#7CB93D] transition"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Your email address"
                    className="w-full px-4 py-2.5 rounded-lg border border-[#1E4C8C]/15 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7CB93D]/40 focus:border-[#7CB93D] transition"
                  />
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-lg bg-[#7CB93D] hover:bg-[#6FA82C] text-white font-semibold text-base transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? "Submitting..." : "Submit Requirements"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
