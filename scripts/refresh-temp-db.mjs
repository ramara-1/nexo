import { execSync } from "node:child_process";
import fs from "node:fs";

function readEnv(path) {
  if (!fs.existsSync(path)) return {};
  const out = {};
  for (const line of fs.readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(?:"(.*)"|(.*))$/);
    if (match) out[match[1]] = match[2] ?? match[3];
  }
  return out;
}

const existing = readEnv(".env");
const raw = execSync("npx --yes create-db@latest --json --region us-east-1 --ttl 24h", {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});
const start = raw.indexOf("{");
const end = raw.lastIndexOf("}");
if (start < 0 || end < 0) {
  console.error("create_db_no_json");
  process.exit(1);
}
const data = JSON.parse(raw.slice(start, end + 1));
if (!data.success || !data.connectionString) {
  console.error("create_db_failed");
  process.exit(1);
}

let url = String(data.connectionString);
if (!url.includes("connect_timeout=")) {
  url += (url.includes("?") ? "&" : "?") + "connect_timeout=8&pool_timeout=8";
}

const auth = existing.AUTH_SECRET || "nexo-local-dev-chave-2026-mude-depois";
fs.writeFileSync(".env", `DATABASE_URL="${url}"\nAUTH_SECRET="${auth}"\n`);
console.log("db_ready");
console.log(`claim=${data.claimUrl}`);
console.log(`until=${data.deletionDate}`);
console.log(`region=${data.region}`);
