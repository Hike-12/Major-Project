import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { ProblemSection } from "@/components/landing/ProblemSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { PlatformCapabilities } from "@/components/landing/PlatformCapabilities";
import { NgoSection } from "@/components/landing/NgoSection";
import { VolunteerSection } from "@/components/landing/VolunteerSection";
import { AiSection } from "@/components/landing/AiSection";
import { CtaSection } from "@/components/landing/CtaSection";
import { Footer } from "@/components/landing/Footer";
import { QuietMoment } from "@/components/landing/QuietMoment";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="bg-transparent">
        <Hero />
        <ProblemSection />
        <QuietMoment />
        <HowItWorks />
        <PlatformCapabilities />
        <NgoSection />
        <VolunteerSection />
        <AiSection />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
