// Static training content: exercises, workouts, warm-up and roadmap. No user data lives here.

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
  return EXERCISES[key]?.name ?? key;
}

export function unitLabel(def: ExerciseDef | undefined, short = false): string {
  if (!def) return "Reps";
  const base = def.unit === "seconds" ? (short ? "Sec" : "Seconds") : "Reps";
  return def.perSide ? `${base}/side` : base;
}

export function targetLabel(def: ExerciseDef): string {
  const amount = def.unit === "seconds" ? `${def.defaultValue} seconds` : `${def.defaultValue} reps`;
  return def.perSide ? `${amount} per side` : amount;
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
  return weight === 0 ? "Bodyweight" : `${weight} kg`;
}

export type Tutorial = {
  key: string;
  videoId: string;
  channel: string;
  videoTitle: string;
  cues: string[];
  mistakes: string[];
  startWeight: string;
  optional?: boolean;
};

export const TUTORIALS: Tutorial[] = [
  {
    key: "deadlift",
    videoId: "l6gDwf3xC6s",
    channel: "Onnit",
    videoTitle: "Kettlebell Deadlift | Exercise Tutorial",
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
    videoId: "MWHIs0zxkCU",
    channel: "NASM",
    videoTitle: "How to do a Kettlebell Goblet Squat",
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
    videoId: "l_cgMGUbFfc",
    channel: "Mark Wildman",
    videoTitle: "Kettlebell Single Arm Bench Supported Row",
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
    videoId: "SXf6ePnQMJ8",
    channel: "Elite Performance Institute",
    videoTitle: "Kettlebell Suitcase Carry & Variations",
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
    videoId: "gWN9epxFqX8",
    channel: "Onnit",
    videoTitle: "Kettlebell Goblet Reverse Lunge",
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
    videoId: "EIyOdqTf3r8",
    channel: "Mark Wildman",
    videoTitle: "Kettlebell Exercises - 2 Handed Swing",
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

export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}
export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
}
export function youtubeThumbUrl(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export type WarmupStep = { id: string; title: string; detail: string; seconds: number };

export const WARMUP_STEPS: WarmupStep[] = [
  {
    id: "march",
    title: "Gentle march or brisk walk",
    detail: "Easy pace, relaxed arms. Just enough to feel warmer.",
    seconds: 120,
  },
  {
    id: "shoulders",
    title: "Small shoulder and shoulder-blade movements",
    detail: "Small, comfortable circles and shrugs. Stay out of any painful range.",
    seconds: 60,
  },
  {
    id: "hinge",
    title: "Unloaded hip hinge",
    detail: "8–10 reps. Hips back, long spine, hands sliding down the thighs.",
    seconds: 60,
  },
  {
    id: "squat",
    title: "Bodyweight squat",
    detail: "8 reps to a comfortable depth.",
    seconds: 60,
  },
  {
    id: "lunge",
    title: "Supported reverse lunge",
    detail: "5 per side, holding a support, comfortable range only.",
    seconds: 60,
  },
  {
    id: "rehearsal",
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
