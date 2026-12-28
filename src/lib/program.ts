// Static training content: exercises, workouts, warm-up and roadmap. No user data lives here.

import { getLang, translate } from "@/lib/i18n";

export type WorkoutType = "A" | "B";
export type Unit = "reps" | "seconds";

export type ExerciseDef = {
  key: string;
  name: string;
  unit: Unit;
  perSide: boolean;
  /** Planned reps or seconds for one set. */
  defaultValue: number;
  /** Starting load in kg when there is no history. 0 = bodyweight. A suggestion, not a target. */
  defaultWeight: number;
  region: string;
  /** Gentler options offered when the planned movement is painful or too heavy. */
  alternatives: string[];
};

export const EXERCISES: Record<string, ExerciseDef> = {
  deadlift: {
    key: "deadlift",
    name: "Kettlebell deadlift",
    unit: "reps",
    perSide: false,
    defaultValue: 10,
    defaultWeight: 12,
    region: "Glutes, hamstrings, back",
    alternatives: ["bw-hip-hinge", "elevated-deadlift"],
  },
  "goblet-squat": {
    key: "goblet-squat",
    name: "Goblet squat",
    unit: "reps",
    perSide: false,
    defaultValue: 8,
    defaultWeight: 12,
    region: "Quads, glutes, core",
    alternatives: ["bw-squat", "sit-to-stand"],
  },
  "supported-row": {
    key: "supported-row",
    name: "Bench-supported one-arm row",
    unit: "reps",
    perSide: true,
    defaultValue: 8,
    defaultWeight: 12,
    region: "Upper back, lats, biceps",
    alternatives: ["band-row"],
  },
  "suitcase-carry": {
    key: "suitcase-carry",
    name: "Suitcase carry",
    unit: "seconds",
    perSide: true,
    defaultValue: 20,
    defaultWeight: 12,
    region: "Grip, obliques, core",
    alternatives: ["suitcase-hold", "unloaded-march"],
  },
  "reverse-lunge": {
    key: "reverse-lunge",
    name: "Reverse lunge",
    unit: "reps",
    perSide: true,
    defaultValue: 6,
    defaultWeight: 0,
    region: "Quads, glutes, balance",
    alternatives: ["supported-reverse-lunge", "split-squat"],
  },
  swing: {
    key: "swing",
    name: "Two-hand swing (optional practice)",
    unit: "reps",
    perSide: false,
    defaultValue: 10,
    defaultWeight: 12,
    region: "Glutes, hamstrings, hips",
    alternatives: ["bw-hip-hinge"],
  },
  "bw-hip-hinge": {
    key: "bw-hip-hinge",
    name: "Bodyweight hip hinge",
    unit: "reps",
    perSide: false,
    defaultValue: 10,
    defaultWeight: 0,
    region: "Glutes, hamstrings",
    alternatives: [],
  },
  "elevated-deadlift": {
    key: "elevated-deadlift",
    name: "Elevated kettlebell deadlift (bell on a block)",
    unit: "reps",
    perSide: false,
    defaultValue: 10,
    defaultWeight: 12,
    region: "Glutes, hamstrings, back",
    alternatives: [],
  },
  "bw-squat": {
    key: "bw-squat",
    name: "Bodyweight squat",
    unit: "reps",
    perSide: false,
    defaultValue: 8,
    defaultWeight: 0,
    region: "Quads, glutes",
    alternatives: [],
  },
  "sit-to-stand": {
    key: "sit-to-stand",
    name: "Sit-to-stand from a chair",
    unit: "reps",
    perSide: false,
    defaultValue: 8,
    defaultWeight: 0,
    region: "Quads, glutes",
    alternatives: [],
  },
  "band-row": {
    key: "band-row",
    name: "Light band row",
    unit: "reps",
    perSide: true,
    defaultValue: 8,
    defaultWeight: 0,
    region: "Upper back, lats",
    alternatives: [],
  },
  "suitcase-hold": {
    key: "suitcase-hold",
    name: "Standing suitcase hold",
    unit: "seconds",
    perSide: true,
    defaultValue: 20,
    defaultWeight: 12,
    region: "Grip, obliques, core",
    alternatives: [],
  },
  "unloaded-march": {
    key: "unloaded-march",
    name: "Unloaded tall march",
    unit: "seconds",
    perSide: true,
    defaultValue: 20,
    defaultWeight: 0,
    region: "Core, posture",
    alternatives: [],
  },
  "supported-reverse-lunge": {
    key: "supported-reverse-lunge",
    name: "Supported reverse lunge (hand on a support)",
    unit: "reps",
    perSide: true,
    defaultValue: 6,
    defaultWeight: 0,
    region: "Quads, glutes, balance",
    alternatives: [],
  },
  "split-squat": {
    key: "split-squat",
    name: "Bodyweight split squat",
    unit: "reps",
    perSide: true,
    defaultValue: 6,
    defaultWeight: 0,
    region: "Quads, glutes",
    alternatives: [],
  },
};

export function exerciseName(key: string): string {
  return translate(getLang(), EXERCISES[key]?.name ?? key);
}

export function unitLabel(def: ExerciseDef | undefined, short = false): string {
  if (!def) return translate(getLang(), "Reps");
  const base = def.unit === "seconds" ? (short ? "Sec" : "Seconds") : "Reps";
  return translate(getLang(), def.perSide ? `${base}/side` : base);
}

export function targetLabel(def: ExerciseDef): string {
  const unit = def.unit === "seconds" ? "{n} seconds" : "{n} reps";
  const amount = translate(getLang(), unit, { n: def.defaultValue });
  return def.perSide ? translate(getLang(), "{amount} per side", { amount }) : amount;
}

export const INITIAL_SETS = 2;
export const WEEKLY_GOAL = 2;

export const WORKOUTS: Record<WorkoutType, { name: string; exercises: string[] }> = {
  A: {
    name: "Workout A",
    exercises: ["deadlift", "goblet-squat", "supported-row", "suitcase-carry"],
  },
  B: {
    name: "Workout B",
    exercises: ["deadlift", "reverse-lunge", "supported-row", "suitcase-carry"],
  },
};

export const EQUIPMENT: { weight: number; label: string }[] = [
  { weight: 12, label: "12 kg · HQ Germany" },
  { weight: 16, label: "16 kg · HQ Germany" },
  { weight: 20, label: "20 kg · Gorilla Sports" },
];

export function weightLabel(weight: number): string {
  return weight === 0 ? translate(getLang(), "Bodyweight") : `${weight} kg`;
}

/** A YouTube video; start and end are seconds, used to play only the relevant part. */
export type Video = {
  videoId: string;
  channel: string;
  title: string;
  /** Spoken language, shown after the title when it isn't English. */
  spoken?: "de";
  start?: number;
  end?: number;
  /** Own preview picture, for clips cut from one longer video that share a YouTube thumbnail. */
  still?: string;
};

const SHOULDER_ROLL: Video = {
  videoId: "-Al0NGIZLJk",
  channel: "Wellen",
  title: "Shoulder Roll",
  start: 6,
};

export const VIDEOS: Record<string, Video> = {
  deadlift: {
    videoId: "SYeriR0tzbM",
    channel: "Sebastian Müller",
    title: "Kreuzheben",
    spoken: "de",
    start: 77,
    end: 158,
    still: "/stills/deadlift.jpg",
  },
  "goblet-squat": {
    videoId: "SYeriR0tzbM",
    channel: "Sebastian Müller",
    title: "Goblet Squat",
    spoken: "de",
    start: 531,
    end: 583,
    still: "/stills/goblet-squat.jpg",
  },
  "supported-row": {
    videoId: "SYeriR0tzbM",
    channel: "Sebastian Müller",
    title: "Rudern",
    spoken: "de",
    start: 594,
    end: 660,
    still: "/stills/supported-row.jpg",
  },
  "suitcase-carry": {
    videoId: "SYeriR0tzbM",
    channel: "Sebastian Müller",
    title: "Koffertragen",
    spoken: "de",
    start: 676,
    end: 712,
    still: "/stills/suitcase-carry.jpg",
  },
  "reverse-lunge": { videoId: "gWN9epxFqX8", channel: "Onnit", title: "Goblet Reverse Lunge" },
  swing: {
    videoId: "SYeriR0tzbM",
    channel: "Sebastian Müller",
    title: "Swing",
    spoken: "de",
    start: 159,
    end: 305,
    still: "/stills/swing.jpg",
  },
  "bw-hip-hinge": {
    videoId: "SYeriR0tzbM",
    channel: "Sebastian Müller",
    title: "Hip Hinge ohne Gewicht",
    spoken: "de",
    start: 43,
    end: 78,
    still: "/stills/bw-hip-hinge.jpg",
  },
  "elevated-deadlift": {
    videoId: "wmuwz9hEHuU",
    channel: "StrongStrides",
    title: "Elevated Kettlebell Deadlift",
  },
  "bw-squat": { videoId: "-jRc6lLThJA", channel: "Wellen", title: "How To Properly Do A Squat" },
  "sit-to-stand": {
    videoId: "eutszbtbJM8",
    channel: "Wellen",
    title: "How To Do A Sit To Stand",
    start: 19,
  },
  "band-row": {
    videoId: "WkNuYbWZ8g8",
    channel: "Whats Up Dude",
    title: "Resistance Band Rows",
    start: 18,
    end: 73,
  },
  "suitcase-hold": {
    videoId: "SYeriR0tzbM",
    channel: "Sebastian Müller",
    title: "Koffertragen und Halten",
    spoken: "de",
    start: 676,
    end: 712,
    still: "/stills/suitcase-hold.jpg",
  },
  "unloaded-march": { videoId: "oNmQEw7ipMQ", channel: "LPS Athletic", title: "Standing March" },
  "supported-reverse-lunge": {
    videoId: "azx15iak_X0",
    channel: "PartnerMD",
    title: "Reverse Lunge with Chair Support",
  },
  "split-squat": { videoId: "j7Z12Zl15_Q", channel: "Wellen", title: "How To Do A Standing Lunge" },
};

const OVERHEAD = "Overhead: not in your plan. Skip it if your shoulder complains.";
const FAST = "Fast lift: learn a reliable hip hinge first. Not in your plan.";

/**
 * Beginner list from thefitnessphantom.com "List of all kettlebell exercises". Watch only:
 * these are not loggable, so none of them becomes a stored exercise key.
 */
export const LIBRARY: { name: string; video: Video; caution?: string }[] = [
  {
    name: "Around the World",
    video: { videoId: "kaEzqgSvmsA", channel: "Onnit", title: "Kettlebell Exercise: Around the Hips or Around the World" },
  },
  {
    name: "Russian Swing",
    video: { videoId: "tjSGgsLpSLY", channel: "Functional Bodybuilding", title: "Russian Kettlebell Swing" },
    caution: FAST,
  },
  {
    name: "Single-Arm Clean",
    video: { videoId: "TQT7hBXVcOo", channel: "Functional Bodybuilding", title: "Single Arm Kettlebell Clean" },
    caution: FAST,
  },
  {
    name: "Kettlebell Squat",
    video: { videoId: "U-8AxRHCr3M", channel: "Functional Bodybuilding", title: "Kettlebell Rack Squat" },
  },
  {
    name: "Standing Press",
    video: { videoId: "SKFMLFWUDu0", channel: "Functional Bodybuilding", title: "Kettlebell Shoulder Press" },
    caution: OVERHEAD,
  },
  {
    name: "Half-Kneeling Press",
    video: { videoId: "wlAJN3GzJWA", channel: "Functional Bodybuilding", title: "Half Kneeling Single Arm Kettlebell Press" },
    caution: OVERHEAD,
  },
  {
    name: "Curl",
    video: { videoId: "YzTfq9VaQKs", channel: "Functional Bodybuilding", title: "Kettlebell Horn Curls" },
  },
  {
    name: "Snatch",
    video: { videoId: "qxHG6E00rF8", channel: "Functional Bodybuilding", title: "Kettlebell Snatch From Floor" },
    caution: OVERHEAD,
  },
  {
    name: "Goblet Squat",
    video: { videoId: "5ZzkcZbFyJo", channel: "Functional Bodybuilding", title: "Goblet Squat" },
  },
  {
    name: "Lunge",
    video: { videoId: "FKrUoffD_W4", channel: "Functional Bodybuilding", title: "Kettlebell Suitcase Reverse Lunge Alternating" },
  },
  {
    name: "Bob and Weave",
    video: { videoId: "mzEtR5GOLdc", channel: "OriGym", title: "How To Do The Kettlebell Bob and Weave" },
  },
  {
    name: "Suitcase Deadlift",
    video: { videoId: "Lv8XrvOVUWM", channel: "Functional Bodybuilding", title: "Kettlebell Suitcase Deadlift" },
  },
  {
    name: "Halo",
    video: { videoId: "OhQBFqOJQJE", channel: "Functional Bodybuilding", title: "Kettlebell Halo" },
  },
  {
    name: "Farmer's Walk",
    video: { videoId: "tAg7hMaqCnk", channel: "Functional Bodybuilding", title: "Kettlebell Farmer Carry" },
  },
  {
    name: "Floor Press",
    video: { videoId: "92jxGAMZI00", channel: "Functional Bodybuilding", title: "Single Arm Kettlebell Floor Press" },
  },
  {
    name: "Clamshell",
    video: { videoId: "vox2PmbW9wQ", channel: "RE-COMP fitness lab", title: "Kettlebell clamshell" },
  },
  {
    name: "Suitcase Row",
    video: { videoId: "Mbjwz_FOCi0", channel: "Greg Brookes", title: "Kettlebell Suitcase Row" },
  },
  {
    name: "Pullover",
    video: { videoId: "C9WHRsKJQ9k", channel: "OPEX Fitness", title: "Kettlebell Pullover" },
  },
  {
    name: "Step Up",
    video: { videoId: "3HUEab31fks", channel: "Functional Bodybuilding", title: "Kettlebell Suitcase Box Step Up" },
  },
  {
    name: "Side Bend",
    video: { videoId: "rLy3w99jtdQ", channel: "Functional Bodybuilding", title: "KB Side Bend" },
  },
  {
    name: "Push-Up",
    video: { videoId: "6aMmSehlZTk", channel: "Functional Bodybuilding", title: "Kettlebell Push Up" },
  },
  {
    name: "Walking Lunge",
    video: { videoId: "OFSepehKEsg", channel: "Functional Bodybuilding", title: "Kettlebell Suitcase Walking Lunges" },
  },
  {
    name: "Push Press",
    video: { videoId: "KUsZAGWd0VQ", channel: "Functional Bodybuilding", title: "Single Arm Kettlebell Push Press" },
    caution: OVERHEAD,
  },
  {
    name: "Upright Row",
    video: { videoId: "OXKJC6koW2A", channel: "Functional Bodybuilding", title: "Kettlebell Upright Rows" },
  },
  {
    name: "Tripod Hip Row",
    video: { videoId: "rRP1yArvk3U", channel: "Functional Bodybuilding", title: "Tripod KB Hip Row" },
  },
  {
    name: "Overhead Carry",
    video: { videoId: "UTV5o4Oi2KM", channel: "Functional Bodybuilding", title: "Single Arm Kettlebell Overhead Carry" },
    caution: OVERHEAD,
  },
  {
    name: "Lateral Squat",
    video: { videoId: "r6VAgZ4i_SM", channel: "E3 Rehab Exercise Library", title: "Kettlebell Goblet Lateral Squat" },
  },
  {
    name: "One-Arm Press",
    video: { videoId: "Qve98qQFfDQ", channel: "Functional Bodybuilding", title: "Single Arm Kettlebell Press" },
    caution: OVERHEAD,
  },
  {
    name: "Glute Bridge",
    video: { videoId: "mnzEGjv0IQQ", channel: "Functional Bodybuilding", title: "KB Glute Bridges" },
  },
  {
    name: "Crush Grip Push-Up",
    video: { videoId: "ElQbK3RxOG8", channel: "Synergy Strength and Sports Therapy", title: "Crush grip KB push-ups" },
  },
  {
    name: "Bottoms-Up Press",
    video: { videoId: "vvXzMUXIYaI", channel: "Functional Bodybuilding", title: "Single Arm Bottoms Up Kettlebell Press" },
    caution: OVERHEAD,
  },
  {
    name: "Slingshot",
    video: { videoId: "uwwlJAwn5zM", channel: "Greg Brookes", title: "How to Perform the Kettlebell Slingshot" },
  },
];

export type Tutorial = {
  key: string;
  cues: string[];
  mistakes: string[];
  startWeight: string;
  optional?: boolean;
};

export const TUTORIALS: Tutorial[] = [
  {
    key: "deadlift",
    cues: [
      "Stand over the bell with it between your ankles, feet about hip width.",
      "Push your hips back and keep a long, neutral spine as you reach down.",
      "Grip the handle, pull your shoulders down and back, then stand by pushing the floor away.",
      "Finish tall with glutes squeezed; lower by sending the hips back again.",
    ],
    mistakes: [
      "Rounding the lower back instead of hinging at the hips.",
      "Squatting the bell up with the knees far forward.",
      "Leaning back at the top instead of standing tall.",
      "Letting the bell drift forward away from the body.",
    ],
    startWeight:
      "12 kg is a reasonable place to start if the hinge feels smooth. Move to 16 kg only when every rep at 12 kg looks and feels the same.",
  },
  {
    key: "goblet-squat",
    cues: [
      "Hold the bell by the horns close to your chest, elbows tucked.",
      "Feet about shoulder width, toes slightly out.",
      "Sit down between your hips, keeping your chest lifted and heels down.",
      "Go only as deep as stays comfortable and controlled, then stand.",
    ],
    mistakes: [
      "Heels lifting or knees collapsing inward.",
      "Letting the bell pull the chest and upper back forward.",
      "Forcing depth past a comfortable range.",
      "Dropping fast and bouncing out of the bottom.",
    ],
    startWeight:
      "Start with bodyweight or 12 kg. If holding the bell at the chest bothers a shoulder, use bodyweight squats instead.",
  },
  {
    key: "supported-row",
    cues: [
      "Place one hand and the same-side knee on a bench, back flat like a table.",
      "Let the bell hang under the shoulder with a relaxed neck.",
      "Pull the elbow toward your hip, keeping the shoulder away from the ear.",
      "Lower under control to a comfortable stretch, not a forced one.",
    ],
    mistakes: [
      "Twisting the torso open to heave the bell up.",
      "Shrugging the shoulder toward the ear.",
      "Yanking with the arm instead of pulling the elbow back.",
      "Dropping the bell quickly on the way down.",
    ],
    startWeight:
      "12 kg for most beginners. If the shoulder is uncomfortable, shorten the range or use a light band row.",
  },
  {
    key: "suitcase-carry",
    cues: [
      "Pick the bell up with a deadlift, not by bending sideways.",
      "Stand tall with shoulders level and ribs stacked over hips.",
      "Walk slowly with normal steps; do not lean toward or away from the bell.",
      "Set it down with a hinge and switch sides.",
    ],
    mistakes: [
      "Leaning away from the bell or hiking one shoulder.",
      "Rushing the walk instead of staying tall and steady.",
      "Holding your breath.",
      "Gripping until the forearm fails and the bell is dropped.",
    ],
    startWeight:
      "12 kg for 20 seconds per side. Add time before adding load; 16 kg only when posture stays level throughout.",
  },
  {
    key: "reverse-lunge",
    cues: [
      "Start tall, then step one foot straight back.",
      "Lower until the back knee hovers at a comfortable height.",
      "Keep most of your weight on the front foot and the front knee tracking over the toes.",
      "Push through the front foot to return to standing.",
    ],
    mistakes: [
      "Stepping onto a narrow line and losing balance.",
      "Front knee caving inward.",
      "Dropping the back knee hard onto the floor.",
      "Adding load before bodyweight reps are steady.",
    ],
    startWeight:
      "Start with bodyweight, holding a support if needed. Add 12 kg in the goblet position only when balance is reliable.",
  },
  {
    key: "swing",
    optional: true,
    cues: [
      "The swing is a hip hinge, not a squat and not an arm lift.",
      "Hike the bell back between the legs, forearms close to the inner thighs.",
      "Stand up sharply so the hips, not the shoulders, send the bell forward.",
      "Let the bell float to about chest height at most and guide it back into the hinge.",
    ],
    mistakes: [
      "Squatting the swing or lifting the bell with the arms.",
      "Rounding the back at the bottom.",
      "Leaning back at the top.",
      "Starting before the deadlift hinge is consistent.",
    ],
    startWeight:
      "Technique practice only, with 12 kg, and only once your hinge is reliable and someone qualified has checked your swing.",
  },
];

export const TUTORIAL_KEYS = TUTORIALS.map((t) => t.key);

export function youtubeWatchUrl(video: Video): string {
  const at = video.start ? `&t=${video.start}s` : "";
  return `https://www.youtube.com/watch?v=${video.videoId}${at}`;
}
export function youtubeEmbedUrl(video: Video): string {
  const start = video.start ? `&start=${video.start}` : "";
  const end = video.end ? `&end=${video.end}` : "";
  return `https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0${start}${end}`;
}
export function youtubeThumbUrl(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export type WarmupStep = { id: string; title: string; detail: string; seconds: number; video?: Video | undefined };

export const WARMUP_STEPS: WarmupStep[] = [
  {
    id: "march",
    video: VIDEOS["unloaded-march"],
    title: "Gentle march or brisk walk",
    detail: "Easy pace, relaxed arms. Just enough to feel warmer.",
    seconds: 120,
  },
  {
    id: "shoulders",
    video: SHOULDER_ROLL,
    title: "Small shoulder and shoulder-blade movements",
    detail: "Small, comfortable circles and shrugs. Stay out of any painful range.",
    seconds: 60,
  },
  {
    id: "hinge",
    video: VIDEOS["bw-hip-hinge"],
    title: "Unloaded hip hinge",
    detail: "8–10 reps. Hips back, long spine, hands sliding down the thighs.",
    seconds: 60,
  },
  {
    id: "squat",
    video: VIDEOS["bw-squat"],
    title: "Bodyweight squat",
    detail: "8 reps to a comfortable depth.",
    seconds: 60,
  },
  {
    id: "lunge",
    video: VIDEOS["supported-reverse-lunge"],
    title: "Supported reverse lunge",
    detail: "5 per side, holding a support, comfortable range only.",
    seconds: 60,
  },
  {
    id: "rehearsal",
    video: VIDEOS["deadlift"],
    title: "Rehearse the first working exercise",
    detail: "Unloaded first, then 5 easy reps with 12 kg only if it feels comfortably light.",
    seconds: 120,
  },
];

export const WARMUP_IDS = WARMUP_STEPS.map((s) => s.id);
export const NHS_WARMUP_VIDEO = "https://www.youtube.com/watch?v=oLu9kwDzBdg";
export const NHS_WARMUP_SOURCE =
  "https://www.nhs.uk/live-well/exercise/how-to-warm-up-before-exercising/";

export const ROADMAP: { weeks: string; title: string; detail: string }[] = [
  {
    weeks: "Weeks 1–2",
    title: "Technique",
    detail: "Learn each movement with light loads. Two sets, stop well short of fatigue.",
  },
  {
    weeks: "Weeks 3–4",
    title: "Repeat with consistency",
    detail: "Same loads and reps. Aim for two sessions every week with tidy, even reps.",
  },
  {
    weeks: "Weeks 5–8",
    title: "Add reps or a set if easy",
    detail: "If every set feels easy, add a rep or two, or a third set. Change one thing at a time.",
  },
  {
    weeks: "Weeks 9–12",
    title: "Heavier only when ready",
    detail: "Move up a bell on one exercise at a time, only if technique stays the same.",
  },
];

export const ROADMAP_SOURCES = [
  {
    label: "The Fitness Phantom — 15-minute full-body kettlebell workout",
    url: "https://thefitnessphantom.com/kettlebell-15-minute-full-body-workout",
  },
  {
    label: "The Fitness Phantom — 12-week kettlebell program",
    url: "https://thefitnessphantom.com/12-week-kettlebell-program-pdf",
  },
];
