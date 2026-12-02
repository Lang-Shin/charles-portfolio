import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const TYPE_MS = 115;
const DELETE_MS = 60;
const HOLD_FULL_MS = 2000;
const HOLD_EMPTY_MS = 550;

// Types `text`, holds, deletes, repeats. The full word is rendered invisibly so
// the surrounding headline never reflows. The caret stays solid while moving
// and blinks only while idle.
export default function Typewriter({ text, className = "" }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? text.length : 0);
  const [deleting, setDeleting] = useState(false);
  const idle = !reduce && ((!deleting && n === text.length) || (deleting && n === 0));

  useEffect(() => {
    if (reduce) return;
    let delay = deleting ? DELETE_MS : TYPE_MS;
    if (!deleting && n === text.length) delay = HOLD_FULL_MS;
    if (deleting && n === 0) delay = HOLD_EMPTY_MS;

    const id = setTimeout(() => {
      if (!deleting && n === text.length) setDeleting(true);
      else if (deleting && n === 0) setDeleting(false);
      else setN((v) => v + (deleting ? -1 : 1));
    }, delay);
    return () => clearTimeout(id);
  }, [n, deleting, text, reduce]);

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
