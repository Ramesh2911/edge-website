import { Toaster } from "react-hot-toast";
import Hero from "../../components/home/Hero";
import TrustBadges from "../../components/home/TrustBadges";
import FeaturedProperties from "../../components/home/FeaturedProperties";
import PopularProperties from "../../components/home/PopularProperties";
import PopularLocalities from "../../components/home/PopularLocalities";
import HomeLoan from "../../components/home/HomeLoan";
import WhyChooseUs from "../../components/home/WhyChooseUs";
import Testimonials from "../../components/home/Testimonials";
import StatsCTA from "../../components/home/StatsCTA";
import Partners from "../../components/home/Partners";
import BlogSection from "../../components/home/Blog";
import LeadPopup from "../../components/common/LeadPopup";
import Reveal from "../../components/common/Reveal";

export default function Home() {
  return (
    <>
      <Toaster position="top-right" />
      <Hero />
      <TrustBadges />
      <Reveal>
        <FeaturedProperties />
      </Reveal>
      <Reveal>
        <PopularProperties />
      </Reveal>
      <Reveal>
        <PopularLocalities />
      </Reveal>
      <Reveal>
        <HomeLoan />
      </Reveal>
      <Reveal>
        <WhyChooseUs />
      </Reveal>
      <Reveal>
        <Partners />
      </Reveal>
      <Reveal>
        <Testimonials />
      </Reveal>
      <Reveal>
        <BlogSection />
      </Reveal>
      <Reveal>
        <StatsCTA />
      </Reveal>
      <LeadPopup />
    </>
  );
}
