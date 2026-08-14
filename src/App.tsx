import { lazy, Suspense } from "react";
import { MotionConfig } from "framer-motion";
import CustomCursor from "./components/layout/CustomCursor";
import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import Preloader from "./components/layout/Preloader";
import ScrollProgress from "./components/layout/ScrollProgress";
import Hero from "./components/sections/Hero";
import About from "./components/sections/About";
import Skills from "./components/sections/Skills";
import Approach from "./components/sections/Approach";
import Experience from "./components/sections/Experience";
import Projects from "./components/sections/Projects";
import EducationCerts from "./components/sections/EducationCerts";
import Contact from "./components/sections/Contact";
import { useLenis } from "./hooks/useLenis";

// The R3F Canvas pulls in the full three.js namespace (~220KB gzip) by design —
// lazy-load it so that cost loads in parallel behind the preloader instead of
// blocking first paint of the actual page content.
const WebBackground = lazy(() => import("./components/three/WebBackground"));

export default function App() {
  useLenis();

  return (
    <MotionConfig reducedMotion="user">
      <Preloader />
      <CustomCursor />
      <ScrollProgress />
      <Suspense fallback={null}>
        <WebBackground />
      </Suspense>
      <Navbar />

      <main>
        <Hero />
        <About />
        <Skills />
        <Approach />
        <Experience />
        <Projects />
        <EducationCerts />
        <Contact />
      </main>

      <Footer />
    </MotionConfig>
  );
}
