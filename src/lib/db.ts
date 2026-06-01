import { promises as fs } from "fs";
import path from "path";
import type { DB } from "./types";
import {
  DEFAULT_MODEL,
  DEFAULT_ONBOARDING_QUESTIONS,
  DEFAULT_PROMPTS,
  DEFAULT_TOPICS,
} from "./defaults";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

function seedDB(): DB {
  return {
    config: {
      model: DEFAULT_MODEL,
      topics: DEFAULT_TOPICS,
      prompts: { ...DEFAULT_PROMPTS },
      activeOnboardingVersion: 1,
    },
    onboardingQuestionSets: [
      {
        version: 1,
        createdAt: new Date().toISOString(),
        questions: DEFAULT_ONBOARDING_QUESTIONS,
      },
    ],
    users: [],
  };
}

let writeChain: Promise<unknown> = Promise.resolve();

async function ensureFile(): Promise<void> {
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(seedDB(), null, 2), "utf8");
  }
}

export async function getDB(): Promise<DB> {
  await ensureFile();
  const raw = await fs.readFile(DB_PATH, "utf8");
  try {
    return JSON.parse(raw) as DB;
  } catch {
    const fresh = seedDB();
    await fs.writeFile(DB_PATH, JSON.stringify(fresh, null, 2), "utf8");
    return fresh;
  }
}

async function writeDB(db: DB): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

/**
 * Serialized read-modify-write so concurrent requests don't clobber each other.
 */
export function mutate<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    const db = await getDB();
    const result = await fn(db);
    await writeDB(db);
    return result;
  };
  const next = writeChain.then(run, run);
  writeChain = next.catch(() => undefined);
  return next;
}
