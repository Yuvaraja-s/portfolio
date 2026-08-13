import { useEffect, useRef, useState } from "react";
import { animate, useInView } from "framer-motion";

type Props = {
  value: string;
  label: string;
};

export default function StatCounter({ value, label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [display, setDisplay] = useState("0");

  const match = value.match(/^(\d+(?:\.\d+)?)(.*)$/);
  const numeric = match ? parseFloat(match[1]) : null;
  const suffix = match ? match[2] : "";

  useEffect(() => {
    if (!inView) return;
    if (numeric === null) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, numeric, {
      duration: 1.3,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(`${Math.round(v)}`),
    });
    return () => controls.stop();
  }, [inView, numeric, value]);

  return (
    <div ref={ref} className="comic-panel px-4 py-6 text-center">
      <div className="font-display text-3xl text-web-red sm:text-4xl">
        {display}
        {suffix}
      </div>
      <p className="mt-2 font-mono text-[10px] uppercase leading-snug tracking-widest text-paper/60 sm:text-[11px]">
        {label}
      </p>
    </div>
  );
}
