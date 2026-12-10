import Seascape from "./Seascape";

/** The Dive without WebGL or motion: a still moonlit sea. */
export default function DiveBackdrop() {
  return (
    <div
      className="fixed inset-0 -z-10"
      style={{
        backgroundColor: "#000000",
        backgroundImage:
          "radial-gradient(circle at 54% 14%, rgba(238,242,247,0.2), transparent 22%), linear-gradient(#040507, #10141c 62%, #08090c)",
      }}
    >
      <Seascape />
    </div>
  );
}
