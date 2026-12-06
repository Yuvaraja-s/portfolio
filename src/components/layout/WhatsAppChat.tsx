import { FormEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send, X } from "lucide-react";
import { profile } from "../../data/resume";
import { useTour } from "../../lib/tour";

const QUICK = [
  "Hi Yuvaraja! I'd like to discuss a project.",
  "Are you open to a full-time role?",
  "Can we schedule a quick call?",
];

function WhatsAppIcon({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M16.04 3C9.4 3 4 8.36 4 14.96c0 2.33.67 4.5 1.84 6.34L4 29l7.93-1.8a12.1 12.1 0 0 0 4.11.72C22.68 27.92 28 22.56 28 15.96 28 9.36 22.68 3 16.04 3Zm0 22.7c-1.3 0-2.58-.24-3.78-.7l-.27-.1-4.7 1.07 1.1-4.48-.18-.29a10.1 10.1 0 0 1-1.6-5.24c0-5.5 4.47-9.77 9.43-9.77 5.38 0 9.74 4.3 9.74 9.77 0 5.44-4.36 9.74-9.74 9.74Zm5.34-7.3c-.29-.15-1.73-.85-2-.95-.27-.1-.46-.15-.66.15-.2.29-.76.94-.93 1.13-.17.2-.34.22-.63.07-.29-.14-1.23-.45-2.34-1.44-.86-.77-1.45-1.72-1.62-2.01-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.2-.29.29-.49.1-.2.05-.37-.02-.51-.07-.15-.66-1.58-.9-2.17-.24-.57-.48-.49-.66-.5h-.56c-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.43s1.05 2.82 1.2 3.02c.15.2 2.06 3.15 5 4.42.7.3 1.24.48 1.67.62.7.22 1.34.19 1.84.12.56-.08 1.73-.71 1.97-1.39.24-.68.24-1.27.17-1.39-.07-.12-.27-.2-.56-.34Z" />
    </svg>
  );
}

/** Floating WhatsApp chat: a small panel that hands the message off to wa.me. */
export default function WhatsAppChat() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const t = useTour();

  useEffect(() => {
    if (open) input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (t.active) return null;

  const send = (msg: string) => {
    const body = msg.trim();
    if (!body) return;
    window.open(`${profile.whatsapp}?text=${encodeURIComponent(body)}`, "_blank", "noopener,noreferrer");
    setText("");
    setOpen(false);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
  };

  return (
    <div className="fixed bottom-4 right-4 z-[115] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Chat on WhatsApp"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="w-[min(22rem,calc(100vw-2rem))] origin-bottom-right overflow-hidden rounded-2xl border border-white/10 bg-ink-900/95 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center gap-3 bg-[#075e54] px-4 py-3">
              <img src={profile.photoUrl} alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-white/30" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-semibold text-white">{profile.name}</p>
                <p className="text-xs text-white/85">Usually replies within a few hours</p>
              </div>
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full text-white/90 hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 px-4 py-4">
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white/10 px-3.5 py-2.5 text-sm leading-relaxed text-paper">
                Hi there 👋 Thanks for stopping by. Tell me about your project or role and I'll get back to you on
                WhatsApp.
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="rounded-full border border-emerald-400/40 px-3 py-1.5 text-left text-xs text-emerald-200 transition-colors hover:bg-emerald-400/15"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={onSubmit} className="flex items-end gap-2 border-t border-white/10 p-3">
              <label htmlFor="wa-msg" className="sr-only">
                Your message
              </label>
              <textarea
                id="wa-msg"
                ref={input}
                rows={1}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(text);
                  }
                }}
                placeholder="Type a message…"
                className="max-h-28 min-h-[2.5rem] flex-1 resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-base text-paper placeholder:text-paper/60 focus:border-emerald-400/60 focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                aria-label="Send on WhatsApp"
                disabled={!text.trim()}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#25d366] text-ink-950 transition-opacity disabled:opacity-40"
              >
                <Send size={17} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        aria-label={open ? "Close WhatsApp chat" : "Chat on WhatsApp"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_10px_30px_-6px_rgba(37,211,102,0.6)] transition-transform hover:scale-105"
      >
        {!open && <span className="absolute inset-0 motion-safe:animate-ping rounded-full bg-[#25d366]/40" aria-hidden />}
        {open ? <X size={24} /> : <WhatsAppIcon />}
      </button>
    </div>
  );
}
