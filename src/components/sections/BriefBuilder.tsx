import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlus, Mail, MessageCircle } from "lucide-react";
import { profile, services } from "../../data/resume";

const STAGES = ["Just an idea", "Designs ready", "Live product to improve"];
const TIMELINES = ["As soon as possible", "Within 1–3 months", "3+ months", "Flexible"];

/** Short, stable reference code for a brief, so both sides can quote it. */
function refCode(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return "YS-" + (h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(-6);
}

const pad = (n: number) => String(n).padStart(2, "0");
const icsStamp = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;

function Chip({ on, children, onClick, tour }: { on: boolean; children: React.ReactNode; onClick: () => void; tour?: string }) {
  return (
    <button
      type="button"
      data-tour={tour}
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 font-mono text-[11px] font-bold transition-colors ${
        on ? "border-web-gold bg-web-gold text-paper" : "border-ink-600 bg-ink-800 text-mist hover:border-web-platinum hover:text-paper"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Build a project brief by tapping options; a ticket fills in as you go and
 * sends itself by email or WhatsApp. A proposed call time can be saved to
 * the visitor's calendar as an .ics file.
 */
export default function BriefBuilder() {
  const [picked, setPicked] = useState<string[]>([]);
  const [stage, setStage] = useState(STAGES[0]);
  const [timeline, setTimeline] = useState(TIMELINES[3]);
  const [note, setNote] = useState("");
  const [call, setCall] = useState("");

  const chosen = services.filter((s) => picked.includes(s.key));
  const code = useMemo(() => refCode(picked.join() + stage + timeline + note + call), [picked, stage, timeline, note, call]);
  const callDate = call ? new Date(call) : null;
  const callText = callDate && !Number.isNaN(callDate.getTime())
    ? callDate.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;

  const body = [
    `Project brief ${code}`,
    "",
    `Services: ${chosen.map((s) => s.title).join(", ") || "Not sure yet"}`,
    `Stage: ${stage}`,
    `Timeline: ${timeline}`,
    callText ? `Proposed call: ${callText} (my time)` : null,
    note.trim() ? `\nNotes:\n${note.trim()}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");

  const mail = `mailto:${profile.email}?subject=${encodeURIComponent(`Project brief ${code}`)}&body=${encodeURIComponent(body)}`;
  const wa = `${profile.whatsapp}?text=${encodeURIComponent(body)}`;

  const downloadIcs = () => {
    if (!callDate) return;
    const end = new Date(callDate.getTime() + 30 * 60000);
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//YS portfolio//brief//EN",
      "BEGIN:VEVENT",
      `UID:${code}-${callDate.getTime()}@yuvaraja-s.github.io`,
      `DTSTAMP:${icsStamp(new Date())}`,
      `DTSTART:${icsStamp(callDate)}`,
      `DTEND:${icsStamp(end)}`,
      `SUMMARY:Intro call with ${profile.name} (${code})`,
      `DESCRIPTION:${body.replace(/\n/g, "\\n").replace(/[,;]/g, (c) => "\\" + c)}\\n\\nProposed time: to be confirmed by reply.`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `call-${code}.ics`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const label = "font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-web-champagne";

  return (
    <div className="mx-auto mt-16 grid max-w-5xl gap-6 text-left lg:grid-cols-[1.15fr_1fr]">
      <div className="glass space-y-6 p-6 sm:p-8">
        <div>
          <p className="kicker">Brief builder</p>
          <p className="mt-3 text-sm leading-relaxed text-mist">Tap what fits. The ticket on the right writes itself, ready to send.</p>
        </div>
        <fieldset>
          <legend className={label}>What do you need?</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {services.map((s) => (
              <Chip key={s.key} tour={s.key === services[0].key ? "brief-chip" : undefined} on={picked.includes(s.key)} onClick={() => setPicked((p) => (p.includes(s.key) ? p.filter((k) => k !== s.key) : [...p, s.key]))}>
                {s.title}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={label}>Where is it at?</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {STAGES.map((s) => (
              <Chip key={s} on={stage === s} onClick={() => setStage(s)}>
                {s}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={label}>When?</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {TIMELINES.map((t) => (
              <Chip key={t} on={timeline === t} onClick={() => setTimeline(t)}>
                {t}
              </Chip>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className={label}>Anything else (optional)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 600))}
            rows={3}
            placeholder="A line or two about the product, users or the problem."
            className="mt-3 w-full resize-none rounded-xl border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-paper placeholder:text-ink-600 focus:border-web-gold focus:outline-none"
          />
        </label>
        <label className="block">
          <span className={label}>Propose a call time (optional)</span>
          <input
            type="datetime-local"
            value={call}
            onChange={(e) => setCall(e.target.value)}
            className="mt-3 w-full rounded-xl border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-paper [color-scheme:dark] focus:border-web-gold focus:outline-none"
          />
        </label>
      </div>

      {/* the ticket */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div data-tour="brief-ticket" className="relative overflow-hidden rounded-2xl bg-paper text-ink-950 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.9)]">
          <div className="flex items-center justify-between bg-web-gold px-5 py-3 text-paper">
            <span className="font-display text-2xl tracking-[0.06em]">Admit one · Brief</span>
            <span className="font-mono text-[11px] font-bold tracking-[0.2em]">{code}</span>
          </div>
          <div className="space-y-4 px-5 py-5">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-ink-600">Services</p>
              <div className="mt-1 min-h-[1.5rem]">
                <AnimatePresence initial={false}>
                  {chosen.length ? (
                    chosen.map((s) => (
                      <motion.p key={s.key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="font-bold">
                        {s.title}
                      </motion.p>
                    ))
                  ) : (
                    <p className="text-ink-600">Not sure yet</p>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-ink-600">Stage</p>
                <p className="mt-1 text-sm font-bold">{stage}</p>
              </div>
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-ink-600">Timeline</p>
                <p className="mt-1 text-sm font-bold">{timeline}</p>
              </div>
            </div>
            {callText && (
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-ink-600">Proposed call</p>
                <p className="mt-1 text-sm font-bold">{callText}</p>
              </div>
            )}
            {note.trim() && <p className="line-clamp-3 border-l-2 border-web-gold pl-3 text-sm italic text-ink-800">{note.trim()}</p>}
          </div>
          {/* perforation */}
          <div className="relative flex items-center" aria-hidden>
            <span className="absolute -left-3 h-6 w-6 rounded-full bg-ink-950" />
            <span className="mx-4 flex-1 border-t-2 border-dashed border-ink-600/40" />
            <span className="absolute -right-3 h-6 w-6 rounded-full bg-ink-950" />
          </div>
          <div className="flex flex-wrap gap-2 px-5 py-5">
            <a href={mail} className="inline-flex items-center gap-2 rounded-full bg-ink-950 px-4 py-2 text-sm font-bold text-paper transition-colors hover:bg-web-gold">
              <Mail size={14} /> Send by email
            </a>
            <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border-2 border-ink-950 px-4 py-2 text-sm font-bold transition-colors hover:bg-ink-950 hover:text-paper">
              <MessageCircle size={14} /> WhatsApp
            </a>
            {callDate && (
              <button type="button" onClick={downloadIcs} className="inline-flex items-center gap-2 rounded-full border-2 border-ink-950 px-4 py-2 text-sm font-bold transition-colors hover:bg-ink-950 hover:text-paper">
                <CalendarPlus size={14} /> Add to calendar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
