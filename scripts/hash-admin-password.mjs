#!/usr/bin/env node
import crypto from "node:crypto";
import readline from "node:readline";

function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function getPasswordFromArgs() {
  const idx = process.argv.indexOf("--password");
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return null;
}

async function promptPassword() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stderr,
    });
    rl.question("Enter admin password (min 12 chars recommended): ", (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

const raw = getPasswordFromArgs() ?? (await promptPassword());
const trimmed = String(raw || "");

if (trimmed.length < 8) {
  console.error("Error: password must be at least 8 characters.");
  process.exit(1);
}

console.log(`ADMIN_PASSWORD_HASH=${hashPasswordScrypt(trimmed)}`);
