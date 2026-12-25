import Hero from "../components/landing/Hero";
import Features from "../components/landing/Features";
import HowItWorks from "../components/landing/HowItWorks";
import Gallery from "../components/landing/Gallery";
import CallToAction from "../components/landing/CallToAction";

export default function Home() {
  return (
    <>
      <Hero />
      <Features />
      <HowItWorks />
      <Gallery />
      <CallToAction />
    </>
  );
}
