import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const TYPE_MS = 130;
const DELETE_MS = 70;
const HOLD_FULL_MS = 1400;
const HOLD_EMPTY_MS = 450;

// Types `text`, holds, deletes it, then repeats. Width is reserved so the
// surrounding headline never reflows.
export default function Typewriter({ text, className = "" }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? text.length : 0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reduce) return;
    let delay;
    if (!deleting && n === text.length) delay = HOLD_FULL_MS;
    else if (deleting && n === 0) delay = HOLD_EMPTY_MS;
    else delay = deleting ? DELETE_MS : TYPE_MS;

    const id = setTimeout(() => {
      if (!deleting && n === text.length) setDeleting(true);
      else if (deleting && n === 0) setDeleting(false);
      else setN((v) => v + (deleting ? -1 : 1));
    }, delay);
    return () => clearTimeout(id);
  }, [n, deleting, text, reduce]);

  return (
    <span className={`relative inline-block text-left ${className}`}>
      <span aria-hidden="true" className="invisible">{text}</span>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="absolute inset-0 whitespace-nowrap">
        {text.slice(0, n)}
        {!reduce && (
          <motion.span
            className="ml-0.5 inline-block h-[0.8em] w-[0.06em] translate-y-[0.05em] bg-tomato align-baseline"
            animate={{ opacity: [1, 1, 0, 0] }}
            transition={{ duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
          />
        )}
      </span>
    </span>
  );
}
