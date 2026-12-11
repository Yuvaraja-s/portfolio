import { lazy, Suspense, useEffect } from "react";
import { MotionConfig } from "framer-motion";
import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import Loader from "./components/layout/Loader";
import Hero from "./components/sections/Hero";
import About from "./components/sections/About";
import Services from "./components/sections/Services";
import Stack from "./components/sections/Stack";
import Experience from "./components/sections/Experience";
import Projects from "./components/sections/Projects";
import Approach from "./components/sections/Approach";
import EducationCerts from "./components/sections/EducationCerts";
import Contact from "./components/sections/Contact";
import TourOverlay from "./components/tour/TourOverlay";
import WhatsAppChat from "./components/layout/WhatsAppChat";
import { HoverTicks } from "./components/layout/SoundToggle";
import MakingOfRoute from "./components/making-of/MakingOfRoute";
import WorldHost from "./worlds/WorldHost";
import { useLenis } from "./hooks/useLenis";
import { useWarmTourGuide } from "./hooks/useWarmTourGuide";
import { useLabRoute } from "./lib/labRoute";
import { glPool } from "./components/lab/shared/glPool";

/** The hidden Motion Lab ("#/lab"): its own chunk, never downloaded by the homepage. */
const LabRoot = lazy(() => import("./components/lab/LabRoot"));


export default function App() {
  const lab = useLabRoute();
  return (
    <MotionConfig reducedMotion="user">
      {lab ? (
        <Suspense fallback={null}>
          <LabRoot />
        </Suspense>
      ) : (
        <Home />
      )}
    </MotionConfig>
  );
}

/** The portfolio itself. */
function Home() {
  useLenis();
  useWarmTourGuide();
  // The city holds a WebGL context of its own: lab components here get one between them.
  useEffect(() => {
    glPool.setCapacity(1);
    return () => glPool.setCapacity(2);
  }, []);

  return (
    <>
      <Loader />
      <WorldHost />
      <Navbar />

      {/* Section order must match SECTION_IDS in lib/world.ts (camera stations). */}
      <main>
        <Hero />
        <About />
        <Approach />
        <Services />
        <Stack />
        <Projects />
        <Experience />
        <EducationCerts />
        <Contact />
      </main>

      <Footer />
      <TourOverlay />
      <WhatsAppChat />
      <HoverTicks />
      <MakingOfRoute />
    </>
  );
}
