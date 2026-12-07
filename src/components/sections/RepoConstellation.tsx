import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { profile } from "../../data/resume";

type Repo = { name: string; language: string | null; url: string; description?: string | null; stars?: number; pushed?: string };

const USER = profile.github.replace(/\/+$/, "").split("/").pop() ?? "Yuvaraja-s";

/** Shown until (or if) the live GitHub list loads. Real repos only. */
const FALLBACK: Repo[] = [
  { name: "portfolio", language: "TypeScript", url: `https://github.com/${USER}/portfolio` },
  { name: "YuviTV", language: "TypeScript", url: `https://github.com/${USER}/YuviTV` },
  { name: "admomentumdigital", language: "TypeScript", url: `https://github.com/${USER}/admomentumdigital` },
  { name: "VISA", language: "JavaScript", url: `https://github.com/${USER}/VISA` },
  { name: "mallow-react-assessment", language: "JavaScript", url: `https://github.com/${USER}/mallow-react-assessment` },
  { name: "clo-frontend-assessment", language: "JavaScript", url: `https://github.com/${USER}/clo-frontend-assessment` },
  { name: USER, language: null, url: `https://github.com/${USER}/${USER}` },
];

const LANG_COLOR: Record<string, string> = { TypeScript: "#e0213f", JavaScript: "#d9dee6" };
const colorOf = (l: string | null) => (l && LANG_COLOR[l]) || "#a3acb9";

/** Stable pseudo-random from a string, so stars keep their place between visits. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/** Group by language into clusters; each cluster's stars sit evenly round a small ring. */
function layout(repos: Repo[]) {
  const langs = Array.from(new Set(repos.map((r) => r.language ?? "Other")));
  const centres = langs.map((_, i) => {
    const a = (i / langs.length) * Math.PI * 2 - Math.PI / 2;
    return langs.length === 1 ? { x: 50, y: 50 } : { x: 50 + Math.cos(a) * 24, y: 48 + Math.sin(a) * 26 };
  });
  const seen = new Map<string, number>();
  return repos.map((r) => {
    const lang = r.language ?? "Other";
    const group = repos.filter((x) => (x.language ?? "Other") === lang).length;
    const j = seen.get(lang) ?? 0;
    seen.set(lang, j + 1);
    const c = centres[langs.indexOf(lang)];
    if (group === 1) return { ...r, x: c.x, y: c.y };
    const a = hash(lang) * Math.PI * 2 + (j / group) * Math.PI * 2;
    const rad = Math.min(20, 10 + group * 2);
    return {
      ...r,
      x: Math.min(86, Math.max(12, c.x + Math.cos(a) * rad)),
      y: Math.min(84, Math.max(12, c.y + Math.sin(a) * rad * 0.85)),
    };
  });
}

/** Dust in the background: fixed, decorative. */
const DUST = Array.from({ length: 70 }, (_, i) => ({ x: hash("x" + i) * 100, y: hash("y" + i) * 100, r: 0.15 + hash("r" + i) * 0.35 }));

/**
 * The public GitHub repos as a star map: one star per repo, stars of the same
 * language joined by faint lines. Loads the live list, with a built-in copy
 * for when the API is unreachable or rate-limited.
 */
export default function RepoConstellation() {
  const [repos, setRepos] = useState<Repo[]>(FALLBACK);
  const [live, setLive] = useState(false);
  const [hot, setHot] = useState<string | null>(null);

  useEffect(() => {
    const KEY = "ys-repos";
    try {
      const cached = JSON.parse(localStorage.getItem(KEY) ?? "null") as { at: number; list: Repo[] } | null;
      if (cached && Date.now() - cached.at < 6 * 3600e3 && cached.list.length) {
        setRepos(cached.list);
        setLive(true);
        return;
      }
    } catch {
      /* ignore a bad cache */
    }
    const ctl = new AbortController();
    fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((list: Array<Record<string, unknown>>) => {
        const mapped = list
          .filter((r) => !r.fork)
          .map((r) => ({
            name: String(r.name),
            language: (r.language as string) ?? null,
            url: String(r.html_url),
            description: (r.description as string) ?? null,
            stars: Number(r.stargazers_count ?? 0),
            pushed: String(r.pushed_at ?? ""),
          }));
        if (mapped.length) {
          try {
            localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), list: mapped }));
          } catch {
            /* storage full or blocked */
          }
          setRepos(mapped);
          setLive(true);
        }
      })
      .catch(() => {});
    return () => ctl.abort();
  }, []);

  const stars = useMemo(() => layout(repos), [repos]);
  const links = useMemo(() => {
    const out: [typeof stars[number], typeof stars[number]][] = [];
    for (let i = 0; i < stars.length; i++)
      for (let j = i + 1; j < stars.length; j++) if (stars[i].language && stars[i].language === stars[j].language) out.push([stars[i], stars[j]]);
    return out;
  }, [stars]);
  const langs = Array.from(new Set(repos.map((r) => r.language ?? "Other")));
  const focus = stars.find((s) => s.name === hot);

  return (
    <div className="mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">Open source</p>
          <h3 className="mt-3 font-display text-[clamp(2rem,6vw,3.6rem)] leading-[0.92] tracking-[0.02em] text-paper">
            The repo <span className="accent-word">constellation</span>
          </h3>
        </div>
        <p className="max-w-xs text-sm leading-relaxed text-mist">
          Every public repo on my GitHub, one star each. Stars in the same language are joined. Tap one to open it.
        </p>
      </div>

      <div data-tour="repo-map" className="relative mt-8 aspect-[4/5] w-full overflow-hidden rounded-3xl border border-ink-700 bg-[radial-gradient(ellipse_at_50%_40%,#141820,#0b0c0f_70%)] sm:aspect-[16/8]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {DUST.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={d.r * 0.4} fill="#d9dee6" opacity={0.25} />
          ))}
          {links.map(([a, b]) => {
            const lit = hot === a.name || hot === b.name;
            return (
              <line
                key={a.name + b.name}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={lit ? colorOf(a.language) : "#3a3f4a"}
                strokeWidth={lit ? 1.5 : 1}
                vectorEffect="non-scaling-stroke"
                style={{ transition: "stroke 0.3s" }}
              />
            );
          })}
        </svg>

        {stars.map((s, i) => (
          <motion.a
            key={s.name}
            href={s.url}
            target="_blank"
            rel="noreferrer"
            onPointerEnter={() => setHot(s.name)}
            onPointerLeave={() => setHot(null)}
            onFocus={() => setHot(s.name)}
            onBlur={() => setHot(null)}
            initial={{ opacity: 0, scale: 0 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.08 * i, type: "spring", stiffness: 260, damping: 18 }}
            className="group absolute p-3 outline-none"
            style={{ left: `${s.x}%`, top: `${s.y}%`, x: "-50%", y: "-50%" }}
            aria-label={`${s.name}${s.language ? `, ${s.language}` : ""}: open on GitHub`}
          >
            <span
              className="block h-3 w-3 rounded-full transition-transform duration-300 group-hover:scale-150 group-focus-visible:scale-150"
              style={{ background: colorOf(s.language), boxShadow: `0 0 14px 3px ${colorOf(s.language)}88` }}
            />
            <span
              className={`pointer-events-none absolute top-full whitespace-nowrap ${s.x > 70 ? "right-0" : s.x < 30 ? "left-0" : "left-1/2 -translate-x-1/2"} font-mono text-[10px] font-bold uppercase tracking-[0.15em] transition-opacity sm:text-[11px] ${
                hot === s.name ? "text-paper opacity-100" : "text-mist opacity-70"
              }`}
            >
              {s.name}
            </span>
          </motion.a>
        ))}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-web-gold/30 bg-black/60 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.25em] text-mist">
          <span className="flex flex-wrap gap-4">
            {langs.map((l) => (
              <span key={l} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: colorOf(l === "Other" ? null : l) }} />
                {l}
              </span>
            ))}
          </span>
          <span className="truncate text-paper/80">
            {focus ? focus.description || focus.language || focus.name : `${repos.length} repos · ${live ? "live from GitHub" : "snapshot"}`}
          </span>
        </div>
      </div>
    </div>
  );
}
