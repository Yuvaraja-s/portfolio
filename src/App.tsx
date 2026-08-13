import CustomCursor from "./components/layout/CustomCursor";
import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import Preloader from "./components/layout/Preloader";
import ScrollProgress from "./components/layout/ScrollProgress";
import WebBackground from "./components/three/WebBackground";
import Hero from "./components/sections/Hero";
import { useLenis } from "./hooks/useLenis";

export default function App() {
  useLenis();

  return (
    <>
      <Preloader />
      <CustomCursor />
      <ScrollProgress />
      <WebBackground />
      <Navbar />

      <main>
        <Hero />
        <div id="about" />
        <div id="skills" />
        <div id="experience" />
        <div id="projects" />
        <div id="education" />
        <div id="contact" />
      </main>

      <Footer />
    </>
  );
}
