import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { readRegistry } from "../../src/workspace/registry.js";
import { redirectPage, redirectsOf, writeRedirects } from "../../src/workspace/redirects.js";
import { REPO_ROOT, tempDir } from "../support/index.js";

const ws = { domain: "docs.example.org" };
const project = { path: "new-name", formerly: ["old-name", "older_name"] };

describe("redirects", () => {
  test("a former path redirects its landing page and its documentation home", () => {
    expect([...redirectsOf(ws, project)]).toEqual([
      ["/old-name/", "https://docs.example.org/new-name/"],
      ["/old-name/docs/", "https://docs.example.org/new-name/docs/"],
      ["/older_name/", "https://docs.example.org/new-name/"],
      ["/older_name/docs/", "https://docs.example.org/new-name/docs/"],
    ]);
    expect(redirectsOf(ws, { path: "new-name" }).size).toBe(0);
  });

  test("the page refreshes to the new address, names it canonical and stays out of search", () => {
    const html = redirectPage("https://docs.example.org/new-name/");
    expect(html).toContain(
      '<meta http-equiv="refresh" content="0; url=https://docs.example.org/new-name/">',
    );
    expect(html).toContain('<link rel="canonical" href="https://docs.example.org/new-name/">');
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain('<a href="https://docs.example.org/new-name/">');
  });

  test("writeRedirects writes one index.html per old address and returns the routes", () => {
    const dist = tempDir("redirects-");
    const routes = writeRedirects(dist, ws, [project, { path: "plain" }]);
    expect(routes).toEqual(["/old-name/", "/old-name/docs/", "/older_name/", "/older_name/docs/"]);
    for (const route of routes) {
      const file = join(dist, ...route.split("/").filter(Boolean), "index.html");
      expect(readFileSync(file, "utf8"), route).toContain(
        `url=https://docs.example.org/new-name/${route.endsWith("docs/") ? "docs/" : ""}"`,
      );
    }
    expect(existsSync(join(dist, "plain"))).toBe(false);
  });

  test("the registry redirects every address the renamed Nix projects were published at", () => {
    const real = readRegistry(REPO_ROOT);
    const to = (old: string) =>
      real.projects.find((p) => p.formerly?.includes(old))?.path ?? "(no redirect)";
    expect(
      Object.fromEntries(
        [
          "devops-nix",
          "python-devops-nix",
          "nixos-rakazo",
          "nixos-samba-dc",
          "nixos-rclone",
          "web-kiosk",
          "web_kiosk",
        ].map((old) => [old, to(old)]),
      ),
    ).toEqual({
      "devops-nix": "nix-devops",
      "python-devops-nix": "nix-devops",
      "nixos-rakazo": "rakazo-nix",
      "nixos-samba-dc": "samba-nix",
      "nixos-rclone": "rclone-nix",
      "web-kiosk": "nixos-web-kiosk",
      web_kiosk: "nixos-web-kiosk",
    });
  });
});
