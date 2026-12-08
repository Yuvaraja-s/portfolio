import { lazy, Suspense } from "react";
import { MotionConfig } from "framer-motion";
import CustomCursor from "./components/layout/CustomCursor";
import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import Preloader from "./components/layout/Preloader";
import ScrollProgress from "./components/layout/ScrollProgress";
import FlightReadout from "./components/layout/FlightReadout";
import Hero from "./components/sections/Hero";
import About from "./components/sections/About";
import Services from "./components/sections/Services";
import StackLab from "./components/sections/StackLab";
import Experience from "./components/sections/Experience";
import Projects from "./components/sections/Projects";
import Approach from "./components/sections/Approach";
import EducationCerts from "./components/sections/EducationCerts";
import Contact from "./components/sections/Contact";
import TourOverlay from "./components/tour/TourOverlay";
import WhatsAppChat from "./components/layout/WhatsAppChat";
import { HoverTicks } from "./components/layout/SoundToggle";
import DepthScroll from "./components/layout/DepthScroll";
import SplitDoor from "./components/layout/SplitDoor";
import ShockRings from "./components/layout/ShockRings";
import MakingOfRoute from "./components/making-of/MakingOfRoute";
import { useLenis } from "./hooks/useLenis";
import { useWarmTourGuide } from "./hooks/useWarmTourGuide";

// The R3F world pulls in three.js — lazy-load it so it streams in behind the
// preloader instead of blocking first paint of the page content.
const World = lazy(() => import("./components/three/World"));

export default function App() {
  useLenis();
  useWarmTourGuide();

  return (
    <MotionConfig reducedMotion="user">
      <Preloader />
      <SplitDoor />
      <div aria-hidden className="film-grain" />
      <ShockRings />
      <CustomCursor />
      <ScrollProgress />
      <FlightReadout />
      <Suspense fallback={null}>
        <World />
      </Suspense>
      <Navbar />

      {/* Section order must match SECTION_IDS in lib/world.ts (camera stations). */}
      <main>
        <Hero />
        <About />
        <Services />
        <StackLab />
        <Experience />
        <Projects />
        <Approach />
        <EducationCerts />
        <Contact />
      </main>

      <Footer />
      <TourOverlay />
      <WhatsAppChat />
      <HoverTicks />
      <DepthScroll />
      <MakingOfRoute />
    </MotionConfig>
  );
}
