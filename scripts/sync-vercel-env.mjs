import fs from "fs";
import { execSync } from "child_process";
import dotenv from "dotenv";

const envConfig = dotenv.parse(fs.readFileSync(".env"));

const VARS_TO_SYNC = [
  "DATABASE_URL",
  "DIRECT_URL",
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_STORAGE_BUCKET",
  "SESSION_SECRET",
  "INITIAL_ADMIN_NAME",
  "INITIAL_ADMIN_EMAIL",
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_ANON_KEY",
  "CORS_ORIGIN",
];

console.log("Syncing environment variables to Vercel...");

for (const key of VARS_TO_SYNC) {
  const value = envConfig[key];
  if (!value) {
    console.warn(`Skipping ${key}: value not found in .env`);
    continue;
  }

  try {
    console.log(`Setting ${key}...`);
    // Pass value via stdin to prevent command-line exposure
    execSync(
      `npx vercel env add ${key} production,preview,development --force`,
      {
        input: value,
        stdio: ["pipe", "pipe", "pipe"],
        encoding: "utf8",
      }
    );
    console.log(`✓ Successfully set ${key}`);
  } catch (err) {
    console.error(`Failed to set ${key}:`, err.stderr || err.message);
  }
}

console.log("All variables synced to Vercel!");
