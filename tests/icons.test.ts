import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";

describe("Home Screen icon", () => {
  it("index.html links the touch icon and manifest, and every manifest icon exists", () => {
    const html = readFileSync("index.html", "utf8");
    for (const href of ["/icons/apple-touch-icon.png", "/icons/icon.svg", "/manifest.webmanifest"]) {
      expect(html).toContain(`href="${href}"`);
      expect(existsSync(`public${href}`), href).toBe(true);
    }
    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as { icons: { src: string; purpose?: string }[] };
    for (const icon of manifest.icons) expect(existsSync(`public/${icon.src}`), icon.src).toBe(true);
    expect(manifest.icons.some((i) => i.purpose === "maskable")).toBe(true);
  });
});
