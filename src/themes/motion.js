// src/themes/motion.js
// DESIGN.md `motion`. Durations in ms, for Reanimated.
module.exports = {
  motion: {
    markHold: 500,
    markFade: 900,
    // DESIGN.md `mark-fade-easing: ease-out`, as CSS defines it: cubic-bezier(0, 0, 0.58, 1)
    markFadeEasing: [0, 0, 0.58, 1],
  },
};
