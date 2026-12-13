// src/themes/motion.js
// DESIGN.md `motion`. Durations in ms, for Reanimated.
module.exports = {
  motion: {
    markHold: 500,
    markFade: 900,
    // DESIGN.md `mark-fade-easing: ease-out`, as CSS defines it: cubic-bezier(0, 0, 0.58, 1)
    markFadeEasing: [0, 0, 0.58, 1],
    pressIn: 90,
    fadeFast: 150,
    fadeBase: 250,
    // DESIGN.md `easing: ease-out`, as CSS defines it: cubic-bezier(0, 0, 0.58, 1)
    easing: [0, 0, 0.58, 1],
    // DESIGN.md `spring`. Reanimated's duration is perceptual: it looks settled at 350 ms
    // and its tail runs to 1.5x (about 525 ms). dampingRatio 0.7 overshoots about 5%, once.
    spring: { duration: 350, dampingRatio: 0.7 },
  },
};
