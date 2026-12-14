import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

// What counts as a button for the cursor. Disabled and aria-disabled controls are skipped.
const INTERACTIVE = "a[href], button, [role='button'], summary, [data-cursor]";

/**
 * Custom cursor: a dot that sticks to the pointer and a ring that trails it. Over a button or
 * link the ring grows into a filled disc with a label (default "View"; set `data-cursor="Menu"`
 * on an element to change the text). Only on devices with a fine, hovering pointer; touch screens
 * keep their normal behaviour. Styles: .cursor-* in index.css.
 */
export default function Cursor() {
  const ringLayer = useRef(null);
  const dotLayer = useRef(null);
  const labelEl = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const root = document.documentElement;
    const ring = ringLayer.current;
    const dot = dotLayer.current;
    const label = labelEl.current;
    root.classList.add("has-custom-cursor");

    let tx = -100;
    let ty = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let shown = false;

    const loop = () => {
      const k = reduce ? 1 : 0.2;
      rx += (tx - rx) * k;
      ry += (ty - ry) * k;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      raf = Math.abs(tx - rx) > 0.1 || Math.abs(ty - ry) > 0.1 ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      dot.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      if (!shown) {
        shown = true;
        rx = tx;
        ry = ty;
        root.classList.add("cursor-active");
      }
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onOver = (e) => {
      const native = e.target instanceof Element && !!e.target.closest("[data-native-cursor]");
      root.classList.toggle("cursor-native", native);
      const t = !native && e.target instanceof Element ? e.target.closest(INTERACTIVE) : null;
      const on = !!t && !t.matches(":disabled, [aria-disabled='true']");
      root.classList.toggle("cursor-hover", on);
      if (on) label.textContent = t.dataset.cursor || "View";
      // An element can ask for a different disc size (data-cursor-scale); the default comes from the CSS.
      if (on && t.dataset.cursorScale) root.style.setProperty("--cursor-scale", t.dataset.cursorScale);
      else root.style.removeProperty("--cursor-scale");
    };
    // A click can change what the pointer is over (the Menu button becomes Close, a banner opens its
    // details over itself): re-evaluate whatever is under the pointer once the click has rendered.
    const onClick = (e) =>
      requestAnimationFrame(() =>
        onOver({ target: (e.detail > 0 && document.elementFromPoint(e.clientX, e.clientY)) || e.target }),
      ); // e.detail is 0 for keyboard clicks, which have no pointer position
    const onDown = () => root.classList.add("cursor-down");
    const onUp = () => root.classList.remove("cursor-down");
    const onLeave = () => {
      shown = false;
      root.classList.remove("cursor-active", "cursor-hover", "cursor-down", "cursor-native");
      root.style.removeProperty("--cursor-scale");
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("click", onClick, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("click", onClick);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      root.classList.remove("has-custom-cursor", "cursor-active", "cursor-hover", "cursor-down", "cursor-native");
      root.style.removeProperty("--cursor-scale");
    };
  }, [reduce]);

  return (
    <div aria-hidden="true">
      <div ref={ringLayer} className="cursor-layer">
        <div className="cursor-ring">
          <span ref={labelEl} className="cursor-label">View</span>
        </div>
      </div>
      <div ref={dotLayer} className="cursor-layer">
        <div className="cursor-dot" />
      </div>
    </div>
  );
}
