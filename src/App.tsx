import CustomCursor from "./components/layout/CustomCursor";
import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import Preloader from "./components/layout/Preloader";
import ScrollProgress from "./components/layout/ScrollProgress";
import { useLenis } from "./hooks/useLenis";

export default function App() {
  useLenis();

  return (
    <>
      <Preloader />
      <CustomCursor />
      <ScrollProgress />
      <Navbar />

      <main id="top">
        <section className="flex min-h-screen items-center justify-center px-5 text-center">
          <h1 className="font-display text-5xl text-web-red">Sections coming online…</h1>
        </section>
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
