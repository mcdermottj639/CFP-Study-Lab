/* fsrs-core.js — FSRS-4.5 review scheduler, dependency-free (browser + Node).
   NOT loaded by the app yet (lab/study only). Own implementation of the published
   open-spaced-repetition FSRS-4.5 formulas and default parameters (MIT licence);
   see LAB-PLAN.md. Grades: 1=Again 2=Hard 3=Good 4=Easy. Touches no saved progress. */
(function (root) {
  'use strict';
  var W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
  var DECAY = -0.5, FACTOR = 19 / 81, MAXI = 365;
  function clampD(d) { return Math.min(10, Math.max(1, d)); }
  function retrievability(t, s) { return Math.pow(1 + FACTOR * t / s, DECAY); }
  function interval(s, target, max) {
    var i = s / FACTOR * (Math.pow(target, 1 / DECAY) - 1);
    return Math.min(max || MAXI, Math.max(1, Math.round(i)));
  }
  function initS(g, w) { return Math.max(0.1, w[g - 1]); }
  function initD(g, w) { return clampD(w[4] - (g - 3) * w[5]); }
  // card = null for a first review, else {s, d}; t = days since last review
  function next(card, grade, t, w) {
    w = w || W;
    if (!card) return { s: initS(grade, w), d: initD(grade, w) };
    var r = retrievability(t, card.s);
    var d1 = card.d - w[6] * (grade - 3);
    var d = clampD(w[7] * initD(4, w) + (1 - w[7]) * d1);
    var s;
    if (grade === 1) {
      s = w[11] * Math.pow(card.d, -w[12]) * (Math.pow(card.s + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]);
      s = Math.min(s, card.s);
    } else {
      s = card.s * (1 + Math.exp(w[8]) * (11 - card.d) * Math.pow(card.s, -w[9]) * (Math.exp((1 - r) * w[10]) - 1) *
        (grade === 2 ? w[15] : 1) * (grade === 4 ? w[16] : 1));
    }
    return { s: Math.max(0.1, s), d: d };
  }
  var api = { W: W, retrievability: retrievability, interval: interval, next: next, DEFAULT_TARGET: 0.9 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FSRSCORE = api;
})(typeof window !== 'undefined' ? window : this);
