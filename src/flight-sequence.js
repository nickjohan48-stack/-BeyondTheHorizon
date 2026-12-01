// A reusable, deterministic 36-second flight performance.
// Each keyframe is a story beat with authored body attitude and gaze direction.
const beats = [
  { t: 0,  x: 0,   y: 1.35, z: 5.5,  pitch: 0.02, bank: 0,     heading: 0,     flap: 0.05, look: 0,    shot: "THE AWAKENING" },
  { t: 0.8,x: 0,   y: 1.22, z: 5.5,  pitch: 0.12, bank: 0,     heading: 0,     flap: 0.12, look: 0,    shot: "THE CROUCH" },
  { t: 1.35,x: 0,   y: 1.75, z: 5.0,  pitch: 0.34, bank: 0,     heading: 0,     flap: 0.72, look: 0,    shot: "PUSH-OFF" },
  { t: 2.4, x: 0,   y: 3.45, z: 3.0,  pitch: 0.18, bank: 0,     heading: 0,     flap: 1.0, look: 0,    shot: "TAKE-OFF" },
  { t: 5,  x: -1,  y: 6.2, z: -2,   pitch: 0.04, bank: -0.08, heading: -0.08, flap: 1.0, look: 0,    shot: "POWERED FLIGHT" },
  { t: 9,  x: -3,  y: 7.1, z: -7,   pitch: -0.02,bank: -0.34, heading: -0.18, flap: 0.88, look: 0,    shot: "BANKING LEFT" },
  { t: 12, x: 1.5, y: 7.7, z: -10,  pitch: 0.02, bank: 0.28,  heading: 0.2,   flap: 0.8, look: 0,    shot: "TURN INTO THE LIGHT" },
  { t: 15, x: 2.5, y: 7.3, z: -13,  pitch: -0.04,bank: 0.04,  heading: 0.04,  flap: 0.04, look: 0,    shot: "THE GLIDE" },
  { t: 18, x: 0.5, y: 7.0, z: -15,  pitch: -0.02,bank: -0.03, heading: -0.02, flap: 0.03, look: -0.55,shot: "A CALL BEHIND" },
  { t: 20, x: 0,   y: 7.2, z: -17,  pitch: 0.02, bank: 0,     heading: 0,     flap: 0.35, look: 0.25, shot: "THE WAYFINDER" },
  { t: 22, x: 0,   y: 7.2, z: -17,  pitch: 0.02, bank: 0,     heading: 0,     flap: 0.28, look: 0,    shot: "A LIGHT BEYOND THE RIDGE" },
  { t: 26, x: 0,   y: 7.7, z: -22,  pitch: 0.04, bank: 0.02,  heading: 0,     flap: 0.52, look: 0,    shot: "THE BEACON REVEALED" },
  { t: 30, x: -2,  y: 8.2, z: -27,  pitch: 0.01, bank: -0.32, heading: -0.35, flap: 0.18, look: 0.18, shot: "CIRCLING THE LIGHT" },
  { t: 33, x: 1,   y: 8.4, z: -30,  pitch: -0.02,bank: 0.26,  heading: 0.28,  flap: 0.12, look: -0.12,shot: "BEYOND THE HORIZON" },
  { t: 36, x: 0,   y: 8.5, z: -33,  pitch: 0,    bank: 0,     heading: 0,     flap: 0.08, look: 0,    shot: "THE WAY AHEAD" }
];

const smooth = (v) => {
  const x = Math.max(0, Math.min(1, v));
  return x * x * (3 - 2 * x);
};
const mix = (a, b, t) => a + (b - a) * t;

export const FLIGHT_DURATION = 36;

export function sampleFlight(elapsed) {
  const time = Math.max(0, Math.min(FLIGHT_DURATION, elapsed));
  let index = 0;
  while (index < beats.length - 2 && time > beats[index + 1].t) index++;
  const a = beats[index], b = beats[index + 1];
  const p = smooth((time - a.t) / Math.max(0.001, b.t - a.t));
  const state = {};
  for (const key of ["x", "y", "z", "pitch", "bank", "heading", "flap", "look"]) {
    state[key] = mix(a[key], b[key], p);
  }
  state.shot = p > 0.55 ? b.shot : a.shot;
  state.time = time;
  return state;
}
