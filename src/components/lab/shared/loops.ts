/**
 * A count of running animation loops. Every continuous loop (rAF, an R3F
 * canvas drawing every frame, a repeating timeline) calls start() when it
 * begins and stop() when it ends, so checks can see that nothing runs while
 * off screen or in a hidden tab.
 */
let running = 0;

export const loops = {
  start() {
    running++;
  },
  stop() {
    running = Math.max(0, running - 1);
  },
  count() {
    return running;
  },
};
