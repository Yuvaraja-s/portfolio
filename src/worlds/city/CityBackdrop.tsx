/** The still city behind the page: reduced motion, no WebGL or a lost context. Chapter stills replace it later. */
export default function CityBackdrop() {
  return (
    <div
      className="fixed inset-x-0 top-0 -z-10 h-screen supports-[height:100lvh]:h-[100lvh]"
      aria-hidden
      style={{ background: "radial-gradient(ellipse 120% 70% at 50% 100%, #2a0a10 0%, transparent 60%), linear-gradient(#08090c 0%, #191b22 100%)" }}
    />
  );
}
