import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  EXERCISES,
  LIBRARY,
  VIDEOS,
  WARMUP_STEPS,
  youtubeEmbedUrl,
  youtubeWatchUrl,
} from "@/lib/program";

describe("technique videos", () => {
  it("has a video for every exercise", () => {
    expect(Object.keys(VIDEOS).sort()).toEqual(Object.keys(EXERCISES).sort());
  });

  it("has a video for every warm-up step", () => {
    for (const step of WARMUP_STEPS) expect(step.video, step.id).toBeDefined();
  });

  it("lists the 32 beginner library exercises once each", () => {
    expect(new Set(LIBRARY.map((item) => item.name)).size).toBe(32);
    expect(new Set(LIBRARY.map((item) => item.video.videoId)).size).toBe(32);
  });

  it("has the picture file for every still", () => {
    for (const video of Object.values(VIDEOS)) {
      if (video.still) expect(existsSync(`public${video.still}`), video.still).toBe(true);
    }
  });

  it("passes start and end seconds to the player", () => {
    const url = youtubeEmbedUrl({ videoId: "abc", channel: "c", title: "t", start: 18, end: 73 });
    expect(url).toBe("https://www.youtube-nocookie.com/embed/abc?autoplay=1&rel=0&start=18&end=73");
  });

  it("leaves the player untrimmed without times, and opens YouTube at the start time", () => {
    const video = { videoId: "abc", channel: "c", title: "t" };
    expect(youtubeEmbedUrl(video)).toBe(
      "https://www.youtube-nocookie.com/embed/abc?autoplay=1&rel=0",
    );
    expect(youtubeWatchUrl(video)).toBe("https://www.youtube.com/watch?v=abc");
    expect(youtubeWatchUrl({ ...video, start: 19 })).toBe(
      "https://www.youtube.com/watch?v=abc&t=19s",
    );
  });
});
