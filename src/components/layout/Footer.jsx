import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin } from "lucide-react";
import footerService from "../../services/footer.service";
import leadService from "../../services/lead.service";
import settingService from "../../services/setting.service";

// Fallback content (matches DB seeds) — used until /footer loads or on API failure
const DEFAULT_FOOTER = {
  contact: {
    phone: "(+91) 8585033913",
    email: "info@edgemilerealty.com",
    address: "59/1 Panchanan Tala Road, Howrah- 711101",
  },
  links: [
    { id: 3, label: "Cancellation & Refund Policy", url: "/cancellation-refund-policy" },
    { id: 4, label: "User Conduct Policy", url: "/user-conduct-policy" },
    { id: 5, label: "Listing Policy", url: "/listing-policy" },
    { id: 6, label: "Advertisement Policy", url: "/advertisement-policy" },
    { id: 7, label: "Anti Fraud Policy", url: "/anti-fraud-policy" },
    { id: 8, label: "Grievance & Hierarchy", url: "/grievance-hierarchy" },
  ],
};

const socials = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61578223376983",
    d: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/egdgemilerealty",
    d: "M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405a1.441 1.441 0 01-2.88 0 1.44 1.44 0 012.88 0z",
  },
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subError, setSubError] = useState("");
  const [footer, setFooter] = useState(DEFAULT_FOOTER);
  const [newsHeading, setNewsHeading] = useState("Subscribe to our Newsletter");
  const currentYear = new Date().getFullYear();

  // Point 17 — newsletter heading from admin site settings
  useEffect(() => {
    let alive = true;
    settingService
      .getPublic()
      .then((res) => {
        const data = res?.data?.data || res?.data || {};
        if (alive && data.newsletter_heading) setNewsHeading(data.newsletter_heading);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Load footer content from admin panel (site settings + useful links)
  useEffect(() => {
    let alive = true;
    footerService
      .getFooter()
      .then((res) => {
        const data = res?.data?.data;
        if (alive && data && data.links) {
          setFooter({
            contact: { ...DEFAULT_FOOTER.contact, ...(data.contact || {}) },
            links: data.links,
          });
        }
      })
      .catch(() => {}); // keep defaults on failure
    return () => {
      alive = false;
    };
  }, []);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setSubError("");

    const value = email.trim();
    if (!value || !/^\S+@\S+\.\S+$/.test(value)) {
      setSubError("Please enter a valid email address.");
      return;
    }

    try {
      await leadService.subscribeNewsletter(value, "footer");
      setSubscribed(true);
      setEmail("");
      setTimeout(() => setSubscribed(false), 4000);
    } catch (err) {
      setSubError(err?.response?.data?.message || "Subscription failed. Please try again.");
    }
  };

  return (
    <footer className="bg-[#153964] text-[#F7FAFC]/80">
      {/* Newsletter */}
      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-10">
        <div className="bg-[#EAF1FB] rounded-2xl p-6 sm:p-8 grid sm:grid-cols-[1fr_auto] gap-6 items-center">
          <div>
            <p className="font-display text-lg text-[#1E4C8C] font-medium">
              {newsHeading}
            </p>

            <p className="text-slate-500 text-sm mt-1">
              Get the latest property news, market trends and insights
              delivered straight to your inbox.
            </p>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="flex gap-2 w-full sm:w-auto"
          >
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 sm:w-64 bg-white border border-[#1E4C8C]/15 rounded-xl px-4 py-3 text-sm text-[#1E4C8C] focus:outline-none focus:ring-2 focus:ring-[#7CB93D]"
            />

            <button
              type="submit"
              className="bg-[#7CB93D] hover:bg-[#6FA82C] text-white px-6 py-3 rounded-xl font-semibold text-sm transition-colors"
            >
              Subscribe
            </button>
          </form>
        </div>

        {subscribed && (
          <p className="text-[#8BC53F] text-sm mt-3">
            Thanks for subscribing! Check your inbox soon.
          </p>
        )}
        {subError && (
          <p className="text-[#F87171] text-sm mt-3">{subError}</p>
        )}
      </div>

      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-5 lg:px-8 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">

          {/* Brand / socials column */}
          <div>
            <div className="flex gap-3">
              {socials.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                  className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-sm font-semibold hover:bg-[#7CB93D] hover:text-[#153964] transition"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-[17px] h-[17px]"
                    aria-hidden="true"
                  >
                    <path d={item.d} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Useful Links (admin managed) */}
          <div>
            <h3 className="text-white font-semibold text-lg mb-5">
              Useful Links
            </h3>

            <ul className="space-y-3">
              {footer.links.map((link) => (
                <li key={link.id ?? link.label}>
                  {String(link.url || "#").startsWith("/") ? (
                    <Link
                      to={link.url}
                      className="text-sm hover:text-[#8BC53F] transition"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.url || "#"}
                      className="text-sm hover:text-[#8BC53F] transition"
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Contact + Location (admin managed) */}
          <div>
            <h3 className="text-white font-semibold text-lg mb-5">
              Contact
            </h3>

            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <Phone size={18} className="mt-1 shrink-0" />
                <a
                  href={`tel:${String(footer.contact.phone).replace(/[^+\d]/g, "")}`}
                  className="hover:text-[#8BC53F] transition"
                >
                  {footer.contact.phone}
                </a>
              </li>

              <li className="flex items-start gap-3">
                <Mail size={18} className="mt-1 shrink-0" />
                <a
                  href={`mailto:${footer.contact.email}`}
                  className="break-all hover:text-[#8BC53F] transition"
                >
                  {footer.contact.email}
                </a>
              </li>

              <li className="flex items-start gap-3">
                <MapPin size={18} className="mt-1 shrink-0" />
                <span className="whitespace-pre-line">{footer.contact.address}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Copyright + legal */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-5 flex flex-col md:flex-row justify-center items-center gap-3">
          <p className="text-xs text-[#F7FAFC]/50">
            © {currentYear} Edge Mile Realty. All Rights Reserved.
          </p>
          <div className="flex items-center gap-4 text-xs text-[#F7FAFC]/60">
            <Link to="/terms-and-conditions" className="hover:text-[#8BC53F] transition">
              Terms &amp; Condition
            </Link>
            <Link to="/privacy-policy" className="hover:text-[#8BC53F] transition">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}