import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("web app manifest", () => {
  it("points at icon files that exist, in the sizes browsers need to offer install", () => {
    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as {
      icons: { src: string; sizes: string }[];
    };
    for (const icon of manifest.icons) expect(existsSync(`public${icon.src}`), icon.src).toBe(true);
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
      expect.arrayContaining(["192x192", "512x512"]),
    );
  });
});
