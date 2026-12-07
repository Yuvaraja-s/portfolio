import { useState } from "react";
import { motion } from "framer-motion";
import { Award, ChevronDown, ExternalLink } from "lucide-react";
import { certifications } from "../../data/resume";

const ACCENTS = ["#ffc700", "#e63027", "#1f4bff"];

/**
 * Certifications as a stacked deck: the cards sit on top of each other with
 * their edges peeking out, and expand into a full list when opened.
 */
export default function CertDeck() {
  const [open, setOpen] = useState(false);
  const n = certifications.length;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-web-champagne">
        <span className="flex items-center gap-3">
          <Award size={22} />
          <span className="font-mono text-xs uppercase tracking-widest">Certifications · {n}</span>
        </span>
        <button
          type="button"
          className="seg flex items-center gap-1.5"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Stack" : "Expand"}
          <ChevronDown size={12} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      <div
        className={`mt-5 ${open ? "flex flex-col gap-4" : "grid cursor-pointer [&>*]:[grid-area:1/1]"}`}
        style={{ paddingBottom: open ? 0 : (n - 1) * 18 }}
        onClick={() => !open && setOpen(true)}
        data-tour="cert-deck"
        role={open ? undefined : "button"}
        tabIndex={open ? undefined : 0}
        aria-label={open ? undefined : "Expand certifications"}
        onKeyDown={(e) => {
          if (!open && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {certifications.map((cert, i) => {
          const accent = ACCENTS[i % ACCENTS.length];
          return (
            <motion.article
              key={cert.title}
              layout
              initial={false}
              animate={
                open
                  ? { y: 0, scale: 1, rotate: 0 }
                  : { y: i * 18, scale: 1 - i * 0.05, rotate: i === 0 ? 0 : (i % 2 ? 1.5 : -1.5) }
              }
              whileHover={open ? { x: 6 } : undefined}
              transition={{ type: "spring", stiffness: 260, damping: 26, delay: open ? i * 0.06 : 0 }}
              style={{ zIndex: n - i, transformOrigin: "top center" }}
              className="glass relative overflow-hidden p-5"
              aria-hidden={!open && i > 0 ? true : undefined}
            >
              <span className="absolute inset-y-0 left-0 w-1" style={{ background: accent }} />
              <p className="font-display text-lg font-semibold leading-snug tracking-[0.02em] text-paper">{cert.title}</p>
              <p className="mt-1 font-mono text-xs uppercase tracking-widest text-mist">
                {cert.issuer} · {cert.year}
              </p>
              <motion.div
                initial={false}
                animate={{ opacity: open || i === 0 ? 1 : 0 }}
                transition={{ duration: 0.25 }}
              >
                <p className="mt-2 text-sm text-mist">{cert.note}</p>
                {cert.certUrl && (
                  <a
                    href={cert.certUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor-hover
                    tabIndex={open || i === 0 ? undefined : -1}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-web-champagne transition-colors hover:text-web-gold"
                  >
                    View Certificate <ExternalLink size={12} />
                  </a>
                )}
              </motion.div>
            </motion.article>
          );
        })}
      </div>
      {!open && (
        <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-mist">Tap the stack to expand</p>
      )}
    </div>
  );
}
