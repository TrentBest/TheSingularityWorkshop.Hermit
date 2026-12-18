import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const EXTERNAL_SCHEMES = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const ATTRIBUTE_REFERENCE = /\b(?:src|href|poster)\s*=\s*(["'])(.*?)\1/gi;
const CSS_REFERENCE = /url\(\s*(?:(["'])(.*?)\1|([^)'"]+))\s*\)/gi;
const MODULE_REFERENCE = /\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?["'](\.{1,2}\/[^"']+)["']|\bimport\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g;

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(absolute));
    else if (entry.isFile()) files.push(absolute);
  }
  return files;
}

function normalizeBasePath(basePath) {
  if (!basePath) return "";
  const value = String(basePath).trim();
  if (!value.startsWith("/") || value.includes("..")) {
    throw new Error("Pages base path must be an absolute URL path without traversal: \"" + value + "\"");
  }
  return value.endsWith("/") ? value : value + "/";
}

function localPath(reference, sourceFile, root, basePath) {
  const value = reference.trim();
  if (!value || value.startsWith("#") || EXTERNAL_SCHEMES.test(value)) return null;
  let pathname;
  try { pathname = decodeURIComponent(value.split(/[?#]/, 1)[0]); }
  catch { throw new Error("Invalid URL encoding in \"" + value + "\" referenced by " + sourceFile); }
  if (!pathname) return null;
  if (pathname.startsWith("/") && basePath && (pathname === basePath.slice(0, -1) || pathname.startsWith(basePath))) {
    pathname = pathname.slice(basePath.length - 1) || "/";
  }
  const target = pathname.startsWith("/")
    ? path.resolve(root, "." + pathname)
    : path.resolve(path.dirname(sourceFile), pathname);
  const relative = path.relative(root, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("Reference escapes Pages artifact: \"" + value + "\" from " + path.relative(root, sourceFile));
  }
  return target;
}

async function assertTarget(reference, sourceFile, root, basePath, errors) {
  let target;
  try { target = localPath(reference, sourceFile, root, basePath); }
  catch (error) { errors.push(error.message); return; }
  if (!target) return;
  try {
    const info = await stat(target);
    if (info.isDirectory()) {
      const index = path.join(target, "index.html");
      try { await stat(index); }
      catch { errors.push("Directory reference has no index.html: \"" + reference + "\" from " + path.relative(root, sourceFile)); }
    }
  } catch {
    errors.push("Missing local reference: \"" + reference + "\" from " + path.relative(root, sourceFile));
  }
}

export async function verifyPagesArtifact(rootDirectory, options = {}) {
  const root = path.resolve(rootDirectory);
  const basePath = normalizeBasePath(options.basePath ?? "");
  const allFiles = await walk(root);
  const htmlFiles = allFiles.filter(file => file.endsWith(".html"));
  const errors = [];
  let referenceCount = 0;

  for (const file of allFiles) {
    if (!/\.(?:html|css|js|mjs)$/i.test(file)) continue;
    const source = await readFile(file, "utf8");
    const references = [];
    if (file.endsWith(".html")) {
      for (const match of source.matchAll(ATTRIBUTE_REFERENCE)) references.push(match[2]);
      const ids = new Set([...source.matchAll(/\bid=["']([^"']+)["']/gi)].map(match => match[1]));
      for (const match of source.matchAll(/\bhref=["']#([^"']+)["']/gi)) {
        if (!ids.has(match[1])) errors.push("Missing in-page anchor \"#" + match[1] + "\" in " + path.relative(root, file));
      }
    }
    if (/\.(?:html|css)$/i.test(file)) {
      for (const match of source.matchAll(CSS_REFERENCE)) references.push(match[2] ?? match[3] ?? "");
    }
    if (/\.(?:html|js|mjs)$/i.test(file)) {
      for (const match of source.matchAll(MODULE_REFERENCE)) references.push(match[1] ?? match[2]);
    }
    for (const reference of references) {
      referenceCount++;
      await assertTarget(reference, file, root, basePath, errors);
    }
  }

  if (!htmlFiles.some(file => file === path.join(root, "index.html"))) errors.push("Artifact is missing root index.html.");
  if (!htmlFiles.some(file => file === path.join(root, "first-person.html"))) errors.push("Artifact is missing the primary first-person.html entry.");
  if (errors.length) throw new Error("Pages artifact audit failed with " + errors.length + " issue(s):\n- " + errors.join("\n- "));
  return { files: allFiles.length, htmlFiles: htmlFiles.length, localReferences: referenceCount, basePath };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const root = process.argv[2] ?? "_site";
  const basePath = process.argv[3] ?? "";
  try {
    const result = await verifyPagesArtifact(root, { basePath });
    process.stdout.write("Pages artifact audit passed: " + result.files + " files, " + result.htmlFiles + " HTML documents, " + result.localReferences + " local references checked (base path \"" + (result.basePath || "/") + "\").\n");
  } catch (error) {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  }
}
