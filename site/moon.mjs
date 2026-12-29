// How much of the moon is lit, worked out from the sun's and moon's positions
// (Jean Meeus, Astronomical Algorithms, chapter 48). The build puts this file into the pages as it is.

// Angle between sun and moon in degrees: 0 new, 90 first half, 180 full, 270 last half.
export function moonAngle(ms) {
  const T = (ms / 864e5 + 2440587.5 - 2451545) / 36525;
  const sin = (deg) => Math.sin((deg * Math.PI) / 180);
  const D = 297.8501921 + 445267.1114034 * T; // moon from sun
  const M = 357.5291092 + 35999.0502909 * T; // sun's orbit
  const N = 134.9633964 + 477198.8675055 * T; // moon's orbit
  const a = D + 6.289 * sin(N) - 2.1 * sin(M) + 1.274 * sin(2 * D - N) + 0.658 * sin(2 * D) + 0.214 * sin(2 * N) + 0.11 * sin(D);
  return ((a % 360) + 360) % 360;
}

// One of 30 drawings for the evening (7 pm in India) of a date like "2027-03-23". 0 is new, 15 is full.
export function moonOn(date) {
  return Math.round(moonAngle(Date.parse(`${date}T13:30:00Z`)) / 12) % 30;
}

// The lit part, as an SVG path in a circle of radius 10.
export function moonPath(n) {
  if (n === 0) return '';
  const k = Math.cos((n * Math.PI) / 15);
  const growing = n <= 15;
  const inner = growing === k > 0 ? 0 : 1;
  return `M0-10A10 10 0 0 ${growing ? 1 : 0} 0 10A${Math.abs(k * 10).toFixed(2)} 10 0 0 ${inner} 0-10Z`;
}
