/** A short shake on the field that needs fixing, as in the customer app. */
export function shake(el: Element | null | undefined) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el?.animate(
    [0, -6, 6, -6, 6, -3, 3, 0].map((x) => ({ translate: `${x}px 0` })),
    { duration: 280 },
  );
}
