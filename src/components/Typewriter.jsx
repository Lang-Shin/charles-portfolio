import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const TIMING = { typeMs: 115, deleteMs: 60, holdFullMs: 2000, holdEmptyMs: 550 };

// Types `text`, holds, deletes, repeats. The full word is rendered invisibly so
// the surrounding headline never reflows. The caret stays solid while moving
// and blinks only while idle.
export default function Typewriter({ text, className = "", active = true, ...timing }) {
  const { typeMs, deleteMs, holdFullMs, holdEmptyMs } = { ...TIMING, ...timing };
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? text.length : 0);
  const [deleting, setDeleting] = useState(false);
  const idle = !reduce && ((!deleting && n === text.length) || (deleting && n === 0));

  useEffect(() => {
    if (reduce || !active) return;
    let delay = deleting ? deleteMs : typeMs;
    if (!deleting && n === text.length) delay = holdFullMs;
    if (deleting && n === 0) delay = holdEmptyMs;

    const id = setTimeout(() => {
      if (!deleting && n === text.length) {
        // The hold has elapsed: remove the first character now, so the hold is the exact time shown.
        setDeleting(true);
        setN(n - 1);
      }
      else if (deleting && n === 0) {
        setDeleting(false);
        setN(1);
      }
      else setN((v) => v + (deleting ? -1 : 1));
    }, delay);
    return () => clearTimeout(id);
  }, [n, deleting, text, reduce, active, typeMs, deleteMs, holdFullMs, holdEmptyMs]);

  return (
    <span className={`relative inline-block text-left ${className}`}>
      <span aria-hidden="true" className="invisible whitespace-nowrap">{text}</span>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="absolute inset-0 whitespace-nowrap">
        {text.slice(0, n)}
        {!reduce && (
          <motion.span
            className="ml-[0.06em] inline-block h-[0.78em] w-[0.055em] translate-y-[0.06em] rounded-full bg-accent"
            animate={idle ? { opacity: [1, 1, 0, 0] } : { opacity: 1 }}
            transition={idle ? { duration: 1.1, repeat: Infinity, times: [0, 0.5, 0.5, 1] } : { duration: 0 }}
          />
        )}
      </span>
    </span>
  );
}
