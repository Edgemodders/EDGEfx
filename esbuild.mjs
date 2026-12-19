// Bundles the extension (CommonJS, VS Code's module loader) and the MCP server. `node esbuild.mjs --watch`
// rebuilds the extension on change; `--tests` bundles test/*.test.ts for `node --test "dist-test/*.test.cjs"`;
// `--production` (vsce's prepublish) minifies, with no source maps.
//
// The server is one file with the MCP SDK and zod inside, so `node server.cjs` needs nothing else:
// packages/edgefx-mcp/dist/server.cjs, and the same file in the extension as dist/mcp/edgefx-mcp.cjs, with
// the third-party notices beside each. Its version is EDGEfx's. As EDGEhack's esbuild.mjs (MIT).
import * as esbuild from "esbuild";
import * as fs from "node:fs";
import * as path from "node:path";

const watch = process.argv.includes("--watch");
const tests = process.argv.includes("--tests");
const production = process.argv.includes("--production");

const version = JSON.parse(fs.readFileSync("package.json", "utf8")).version;

const common = { bundle: true, sourcemap: !production, minify: production, logLevel: "info" };

const extension = {
  ...common,
  platform: "node",
  format: "cjs",
  target: "node20",
  entryPoints: ["src/extension.ts"],
  outfile: "dist/extension.js",
  external: ["vscode"],
  metafile: true,
};

const server = {
  ...common,
  minify: false,
  platform: "node",
  format: "cjs",
  target: "node20",
  entryPoints: ["packages/edgefx-mcp/src/server.ts"],
  outfile: "packages/edgefx-mcp/dist/server.cjs",
  define: { __VERSION__: JSON.stringify(version) },
  banner: { js: "#!/usr/bin/env node" },
  metafile: true,
};

/** The npm packages a bundle holds, each with its version, license and license text, to go with it. */
function notices(metafile, what) {
  const dirs = new Set();
  for (const input of Object.keys(metafile.inputs)) {
    const m = /^(.*?node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+)/.exec(input);
    if (m) dirs.add(m[1]);
  }
  const parts = [...dirs].sort().map((dir) => {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    const file = fs.readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.|$)/i.test(f));
    const text = file ? fs.readFileSync(path.join(dir, file), "utf8").trim() : `License: ${pkg.license ?? "see the package"}`;
    return `${pkg.name} ${pkg.version} (${pkg.license ?? "unknown"})\n\n${text}`;
  });
  return `Third-party software in ${what}, bundled into one file:\n\n${parts.join(`\n\n${"-".repeat(72)}\n\n`)}\n`;
}

async function buildExtension() {
  const result = await esbuild.build(extension);
  fs.writeFileSync("dist/THIRD-PARTY-NOTICES.txt", notices(result.metafile, "EDGEfx's extension"));
}

async function buildServer() {
  const result = await esbuild.build(server);
  const text = notices(result.metafile, "EDGEfx's MCP server (edgefx-mcp)");
  fs.writeFileSync("packages/edgefx-mcp/THIRD-PARTY-NOTICES.txt", text);
  fs.mkdirSync("dist/mcp", { recursive: true });
  fs.copyFileSync(server.outfile, "dist/mcp/edgefx-mcp.cjs");
  fs.writeFileSync("dist/mcp/THIRD-PARTY-NOTICES.txt", text);
}

const testBuild = {
  ...common,
  platform: "node",
  format: "cjs",
  target: "node20",
  entryPoints: fs.readdirSync("test").filter((f) => f.endsWith(".test.ts")).map((f) => `test/${f}`),
  outdir: "dist-test",
  outExtension: { ".js": ".cjs" },
  logLevel: "warning",
};

if (tests) await esbuild.build(testBuild);
else if (watch) await (await esbuild.context(extension)).watch();
else await Promise.all([buildExtension(), buildServer()]);
