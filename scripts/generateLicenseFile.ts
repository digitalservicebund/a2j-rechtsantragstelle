import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

type PnpmLicenseEntry = {
  name: string;
  versions: string[];
  paths: string[];
  license: string;
  author?: string;
  homepage?: string;
};

type Dependency = {
  licenses: string;
  repository?: string;
  publisher?: string;
  direct?: boolean;
};

const filepath = path.resolve(
  path.join(process.cwd(), "data", "opensource-licenses.json"),
);
const notMentionableLicenses = new Set([
  "MIT",
  "MIT*",
  "Apache-2.0",
  "Apache-2.0*",
  "BSD-3-Clause",
  "ISC",
  "BSD-2-Clause",
  "(Apache-2.0 AND MIT)",
  "(Unlicense OR Apache-2.0)",
  "Python-2.0",
  "Unlicense",
  "BlueOak-1.0.0",
  "CC0-1.0",
  "0BSD",
  "(MIT OR CC0-1.0)",
]);

function readJson(file: string) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function productionLicenses(): PnpmLicenseEntry[] {
  // Output: { [license]: PnpmLicenseEntry[] }
  const output = execFileSync("pnpm", ["licenses", "ls", "--prod", "--json"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return Object.values(
    JSON.parse(output) as Record<string, PnpmLicenseEntry[]>,
  ).flat();
}

// pnpm only reports the homepage, so the repository is read from the package itself
function repositoryUrl(packagePath: string | undefined) {
  if (!packagePath) return undefined;
  const { repository } = readJson(path.join(packagePath, "package.json"));
  const url: string | undefined =
    typeof repository === "string" ? repository : repository?.url;
  if (!url) return undefined;

  if (/^(github:)?[\w.-]+\/[\w.-]+$/.test(url)) {
    return `https://github.com/${url.replace(/^github:/, "")}`;
  }
  return url
    .replace(/^git\+/, "")
    .replace(/^git:\/\//, "https://")
    .replace(/^ssh:\/\/git@/, "https://")
    .replace(/^git@([^:]+):/, "https://$1/")
    .replace(/\.git$/, "");
}

function allRelevantLicenses() {
  // 1. Get license info for all production dependencies
  // 2. Mark direct dependencies (listed in package.json) with {direct: true}
  // 3. Only keep mentionable licenses (either direct or not in 'notMentionableLicenses')
  const directDependencies = new Set(
    Object.keys(readJson("package.json").dependencies ?? {}),
  );

  const licenses: Record<string, Dependency> = {};
  for (const entry of productionLicenses()) {
    const direct = directDependencies.has(entry.name);
    if (!direct && notMentionableLicenses.has(entry.license)) continue;

    licenses[entry.name] = {
      licenses: entry.license,
      repository: repositoryUrl(entry.paths[0]) ?? entry.homepage,
      publisher: entry.author,
      ...(direct && { direct }),
    };
  }
  return licenses;
}

function updateLicenseList() {
  const licenses = allRelevantLicenses();
  const licenseCount = Object.keys(licenses).length;
  const directLicenses = Object.values(licenses).filter((val) => val.direct);
  // oxlint-disable-next-line no-console
  console.log(
    `Including ${licenseCount} production dependencies (${directLicenses.length} direct dependencies)`,
  );
  fs.writeFileSync(filepath, JSON.stringify(licenses));
}

updateLicenseList();
