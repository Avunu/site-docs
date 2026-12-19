// Redirects from the addresses a project used to be published at. GitHub Pages has no redirect rules
// (no `_redirects`, no headers), so each old address is a small page of its own that sends the
// browser, and tells search engines, where the project went: `/<old>/` and `/<old>/docs/`, the two
// addresses that were linked. Deeper pages of an old address are not redirected: Pages serves its 404 page.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Workspace, WorkspaceProject } from "./registry.js";

/**
 * The page at an old address: a refresh, a canonical link to the new address, and a link to follow.
 * `target` is made of the registry's domain and a path, which the registry holds to URL-safe characters.
 */
export function redirectPage(target: string): string {
  const href = target;
  return (
    `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Moved</title>\n` +
    `<meta name="description" content="This page moved.">\n<meta name="robots" content="noindex">\n<link rel="canonical" href="${href}">\n` +
    `<meta http-equiv="refresh" content="0; url=${href}">\n</head>\n` +
    `<body>\n<h1>Moved</h1>\n<p>This page moved to <a href="${href}">${href}</a>.</p>\n</body>\n</html>\n`
  );
}

/** The old addresses of a project and where each goes: route (`/old/docs/`) to the new address. */
export function redirectsOf(
  ws: Pick<Workspace, "domain">,
  project: Pick<WorkspaceProject, "path" | "formerly">,
): Map<string, string> {
  const out = new Map<string, string>();
  for (const old of project.formerly ?? []) {
    for (const rest of ["", "docs/"]) {
      out.set(`/${old}/${rest}`, `https://${ws.domain}/${project.path}/${rest}`);
    }
  }
  return out;
}

/** Writes the redirect pages of `projects` into `dist`; returns the routes written. */
export function writeRedirects(
  dist: string,
  ws: Pick<Workspace, "domain">,
  projects: readonly Pick<WorkspaceProject, "path" | "formerly">[],
): string[] {
  const written: string[] = [];
  for (const project of projects) {
    for (const [route, target] of redirectsOf(ws, project)) {
      const dir = join(dist, ...route.split("/").filter(Boolean));
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "index.html"), redirectPage(target));
      written.push(route);
    }
  }
  return written;
}
