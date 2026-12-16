// Animation clips as keyframe data (degrees, frames at 30 fps) and a seekable evaluator.
// Conventions: shoulderPitch 0 = arm down, 90 = forward, 180 = up; shoulderRoll 0 = against body, 90 = straight out;
// hipPitch + = leg forward; headYaw + = to the left of the character; headPitch + = down; torsoPitch + = lean forward.
// Timings measured on the reference (reconstruction report D, section 8); rig-space angles are estimates.
import { evalTrack, Key } from "../core/ease";
import { Registry } from "../core/registry";

export type Pose = Record<string, number>;
export type Clip = { loop?: boolean; period?: number; tracks: Record<string, Key[]> };

export const clips = new Registry<Clip>("clip");
const both = (name: string, keys: Key[]) => ({ ["L." + name]: keys, ["R." + name]: keys });

clips.add("rest", { tracks: {} });
// held high on a shield above the crowd, arms up in triumph
clips.add("raisedUp", { tracks: { rootY: [{ f: 0, v: 3.4 }], ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 3, v: 160, ease: "backOut" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 3, v: 25, ease: "snap" }]) } });
// both hands clapped to the head (brain freeze), the head shaking
clips.add("grabHead", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 2, v: 168, ease: "snap" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 2, v: -12, ease: "snap" }]), headRoll: [{ f: 0, v: 0 }, { f: 3, v: 8 }, { f: 6, v: -8 }, { f: 9, v: 8 }, { f: 12, v: -8 }, { f: 15, v: 0 }], torsoPitch: [{ f: 0, v: 0 }, { f: 3, v: -8, ease: "snap" }] } });
clips.add("shrugOut", { tracks: both("shoulderRoll", [{ f: 0, v: 0 }, { f: 2, v: 40, ease: "backOut" }, { f: 3, v: 42 }, { f: 15, v: 35, ease: "settle" }]) });
clips.add("wave", {
  tracks: {
    "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 3, v: 165, ease: "snap" }, { f: 26, v: 165 }, { f: 28, v: 0, ease: "snap" }],
    "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: 72, ease: "snap" }, { f: 8.75, v: 24, ease: "sine" }, { f: 14.5, v: 72, ease: "sine" }, { f: 20.25, v: 24, ease: "sine" }, { f: 26, v: 72, ease: "sine" }, { f: 28, v: 0, ease: "snap" }],
  },
});
clips.add("handUpQuick", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 2, v: 120, ease: "snap" }], "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 2, v: 15, ease: "snap" }] } });
clips.add("pointUp", {
  tracks: {
    "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 2, v: 135, ease: "snap" }, { f: 3, v: 145, ease: "backOut" }, { f: 5, v: 140 }, { f: 18, v: 140 }, { f: 20, v: 0, ease: "snap" }],
    "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: 20, ease: "snap" }, { f: 18, v: 20 }, { f: 20, v: 0, ease: "snap" }],
  },
});
clips.add("armsUp", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 2, v: 160, ease: "backOut" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 2, v: 20, ease: "snap" }]) } });
clips.add("castForward", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 7, v: 95, ease: "snap" }, { f: 9, v: 90 }], torsoPitch: [{ f: 0, v: 0 }, { f: 9, v: 0 }, { f: 11, v: -10, ease: "snap" }] } });
clips.add("castUpBoth", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 4, v: 150, ease: "snap" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 4, v: 25, ease: "snap" }]) } });
clips.add("reachForward", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 3, v: 62, ease: "snap" }] } }); // arm held forward and down, as in S24
clips.add("presentPlate", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 14, v: 80, ease: "smooth" }] } });
clips.add("kick", { tracks: { "R.hipPitch": [{ f: 0, v: 0 }, { f: 3, v: 75, ease: "snap" }, { f: 12, v: 75 }, { f: 15, v: 0, ease: "snap" }], torsoPitch: [{ f: 0, v: 0 }, { f: 3, v: -12, ease: "snap" }, { f: 12, v: -12 }, { f: 15, v: 0, ease: "snap" }], ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 3, v: 35, ease: "snap" }, { f: 12, v: 35 }, { f: 15, v: 0, ease: "snap" }]) } });
clips.add("hug", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 3, v: 38, ease: "snap" }]), "L.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: -18, ease: "snap" }], "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: -18, ease: "snap" }] } });
clips.add("sitLanded", { tracks: { rootY: [{ f: 0, v: -1.7 }], ...both("hipPitch", [{ f: 0, v: 88 }]), torsoPitch: [{ f: 0, v: -6 }] } });
clips.add("cheerLoop", {
  loop: true, period: 12,
  tracks: {
    "L.shoulderPitch": [{ f: 0, v: 150 }, { f: 6, v: 175, ease: "sine" }, { f: 12, v: 150, ease: "sine" }],
    "R.shoulderPitch": [{ f: 0, v: 175 }, { f: 6, v: 150, ease: "sine" }, { f: 12, v: 175, ease: "sine" }],
    ...both("shoulderRoll", [{ f: 0, v: 20 }]),
    rootY: [{ f: 0, v: 0 }, { f: 3, v: 0.15, ease: "sine" }, { f: 6, v: 0, ease: "sine" }, { f: 9, v: 0.15, ease: "sine" }, { f: 12, v: 0, ease: "sine" }],
  },
});
clips.add("walk", {
  loop: true, period: 20,
  tracks: {
    "L.shoulderPitch": [{ f: 0, v: -30 }, { f: 10, v: 30, ease: "sine" }, { f: 20, v: -30, ease: "sine" }],
    "R.shoulderPitch": [{ f: 0, v: 30 }, { f: 10, v: -30, ease: "sine" }, { f: 20, v: 30, ease: "sine" }],
    "L.hipPitch": [{ f: 0, v: 35 }, { f: 10, v: -35, ease: "sine" }, { f: 20, v: 35, ease: "sine" }],
    "R.hipPitch": [{ f: 0, v: -35 }, { f: 10, v: 35, ease: "sine" }, { f: 20, v: -35, ease: "sine" }],
  },
});
clips.add("runLeaning", {
  loop: true, period: 14,
  tracks: {
    torsoPitch: [{ f: 0, v: 28 }], ...both("shoulderPitch", [{ f: 0, v: -40 }]), headPitch: [{ f: 0, v: -25 }],
    "L.hipPitch": [{ f: 0, v: 55 }, { f: 7, v: -55, ease: "sine" }, { f: 14, v: 55, ease: "sine" }],
    "R.hipPitch": [{ f: 0, v: -55 }, { f: 7, v: 55, ease: "sine" }, { f: 14, v: -55, ease: "sine" }],
  },
});

/** pose of a clip at local frame f (frames since the clip started). Pure and seekable. */
export const evalClip = (id: string, f: number): Pose => {
  const c = clips.get(id);
  const lf = c.loop && c.period ? ((f % c.period) + c.period) % c.period : f;
  const pose: Pose = {};
  for (const [name, keys] of Object.entries(c.tracks)) pose[name] = evalTrack(keys, lf);
  return pose;
};

// ---- pirate-story clips
// climbing a mast or rigging: hands go up one over the other, knees alternate
clips.add("climb", { loop: true, period: 14, tracks: {
  "L.shoulderPitch": [{ f: 0, v: 150 }, { f: 7, v: 178, ease: "sine" }, { f: 14, v: 150, ease: "sine" }],
  "R.shoulderPitch": [{ f: 0, v: 178 }, { f: 7, v: 150, ease: "sine" }, { f: 14, v: 178, ease: "sine" }],
  "L.hipPitch": [{ f: 0, v: 45 }, { f: 7, v: 5, ease: "sine" }, { f: 14, v: 45, ease: "sine" }],
  "R.hipPitch": [{ f: 0, v: 5 }, { f: 7, v: 45, ease: "sine" }, { f: 14, v: 5, ease: "sine" }],
  ...both("shoulderRoll", [{ f: 0, v: 12 }]),
} });
// feet shoot out on rolling beans: the body tips backward, legs fly up, arms flail
clips.add("slip", { tracks: {
  torsoPitch: [{ f: 0, v: 0 }, { f: 4, v: 18, ease: "snap" }, { f: 12, v: -78, ease: "easeInQuad" }],
  rootY: [{ f: 0, v: 0 }, { f: 6, v: 1.1, ease: "sine" }, { f: 12, v: 0.6, ease: "easeInQuad" }],
  ...both("hipPitch", [{ f: 0, v: 0 }, { f: 5, v: 40, ease: "snap" }, { f: 12, v: 75 }]),
  "L.shoulderPitch": [{ f: 0, v: 0 }, { f: 4, v: 150, ease: "snap" }, { f: 8, v: 120 }, { f: 12, v: 165 }],
  "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 4, v: 120, ease: "snap" }, { f: 8, v: 165 }, { f: 12, v: 130 }],
  ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 4, v: 45, ease: "snap" }]),
} });
// a jig: arms swing in turn, knees pump, the body bounces and the head bobs
clips.add("dance", { loop: true, period: 16, tracks: {
  "L.shoulderPitch": [{ f: 0, v: 40 }, { f: 8, v: 150, ease: "sine" }, { f: 16, v: 40, ease: "sine" }],
  "R.shoulderPitch": [{ f: 0, v: 150 }, { f: 8, v: 40, ease: "sine" }, { f: 16, v: 150, ease: "sine" }],
  ...both("shoulderRoll", [{ f: 0, v: 35 }]),
  "L.hipPitch": [{ f: 0, v: 40 }, { f: 4, v: 0, ease: "sine" }, { f: 8, v: 0 }, { f: 12, v: 0 }, { f: 16, v: 40, ease: "sine" }],
  "R.hipPitch": [{ f: 0, v: 0 }, { f: 8, v: 0 }, { f: 12, v: 40, ease: "sine" }, { f: 16, v: 0, ease: "sine" }],
  rootY: [{ f: 0, v: 0 }, { f: 4, v: 0.3, ease: "sine" }, { f: 8, v: 0, ease: "sine" }, { f: 12, v: 0.3, ease: "sine" }, { f: 16, v: 0, ease: "sine" }],
  headRoll: [{ f: 0, v: -8 }, { f: 8, v: 8, ease: "sine" }, { f: 16, v: -8, ease: "sine" }],
} });
// a cup lifted to the mouth and held there
clips.add("drink", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 6, v: 128, ease: "smooth" }], "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 6, v: -22, ease: "smooth" }], headPitch: [{ f: 0, v: 0 }, { f: 6, v: -14, ease: "smooth" }] } });
// both hands held out in front, shaking hard
clips.add("tremble", { loop: true, period: 2, tracks: {
  "L.shoulderPitch": [{ f: 0, v: 66 }, { f: 1, v: 72 }, { f: 2, v: 66 }], "R.shoulderPitch": [{ f: 0, v: 72 }, { f: 1, v: 66 }, { f: 2, v: 72 }],
  "L.shoulderRoll": [{ f: 0, v: -6 }, { f: 1, v: -2 }, { f: 2, v: -6 }], "R.shoulderRoll": [{ f: 0, v: -2 }, { f: 1, v: -6 }, { f: 2, v: -2 }],
} });
// bent over, scrubbing the deck with both hands
clips.add("scrub", { loop: true, period: 10, tracks: {
  torsoPitch: [{ f: 0, v: 32 }], ...both("shoulderPitch", [{ f: 0, v: 40 }, { f: 5, v: 78, ease: "sine" }, { f: 10, v: 40, ease: "sine" }]), headPitch: [{ f: 0, v: 10 }],
} });
// pointing straight ahead with the right arm (a sword or a finger)
clips.add("pointForward", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 3, v: 96, ease: "backOut" }, { f: 5, v: 90 }] } });
// right arm raised high (a sword or a cup held up in triumph)
clips.add("raiseRight", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 3, v: 160, ease: "backOut" }], "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: 12, ease: "snap" }] } });
// holding something out at chest height, steady (a cup offered)
clips.add("holdOut", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 5, v: 70, ease: "smooth" }] } });
// arms wide for balance on a narrow board, wobbling
clips.add("balance", { loop: true, period: 24, tracks: {
  ...both("shoulderRoll", [{ f: 0, v: 80 }, { f: 12, v: 70, ease: "sine" }, { f: 24, v: 80, ease: "sine" }]),
  headRoll: [{ f: 0, v: -5 }, { f: 12, v: 6, ease: "sine" }, { f: 24, v: -5, ease: "sine" }],
} });
