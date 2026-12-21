let nowFn = () => new Date();

/** Always use clock.now() instead of new Date(). Tests can then move time. */
export const clock = {
  now: () => nowFn(),
  plusSeconds: (s) => new Date(nowFn().getTime() + s * 1000),
};

export function setClock(fn) {
  nowFn = fn;
}
export function resetClock() {
  nowFn = () => new Date();
}
