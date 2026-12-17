/**
 * Window-level pointer tracking shared by 3D scenes.
 * HTML overlays sit above the canvas, so we track the pointer globally instead of
 * relying on canvas events for parallax and cursor-reactive motion.
 */
export const pointer = { x: 0, y: 0, active: false };

let attached = false;
export function attachPointer() {
  if (attached || typeof window === "undefined") return;
  attached = true;
  const update = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    pointer.active = true;
  };
  window.addEventListener("pointermove", update, { passive: true });
  window.addEventListener("pointerdown", update, { passive: true });
}

/** Mutable scroll progress values written by ScrollTrigger, read by the camera. */
export const scrollState = { gallery: 0 };
