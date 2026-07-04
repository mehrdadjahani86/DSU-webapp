import { promises as fs } from "fs";
import path from "path";
import { prisma } from "../prisma";
import {
  DEFAULT_MODEL,
  DEFAULT_ONBOARDING_QUESTIONS,
  DEFAULT_PROMPTS,
  DEFAULT_TOPICS,
} from "../defaults";
import { DEFAULT_COURSES } from "../courses";
import type {
  AppConfig,
  CourseTopic,
  DB,
  LessonContent,
  OnboardingQuestionSet,
  User,
} from "../types";
import type { DataStore } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const LEGACY_JSON_PATH = path.join(DATA_DIR, "db.json");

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
    courses: structuredClone(DEFAULT_COURSES),
    users: [],
  };
}

function migrateUserData(user: User): User {
  if (!user.wrongAnswers) user.wrongAnswers = [];
  if (!user.stageExamHistory) user.stageExamHistory = [];
  if (!user.progress.passedStageExams) user.progress.passedStageExams = [];
  if (!user.progress.stageExamDailyCount) user.progress.stageExamDailyCount = {};
  if (!user.lessonCache) user.lessonCache = {};
  return user;
}

function migrateDB(db: DB): DB {
  if (!db.courses?.length) {
    db.courses = structuredClone(DEFAULT_COURSES);
  }
  if (!db.config.prompts.stageExam) {
    db.config.prompts.stageExam = DEFAULT_PROMPTS.stageExam;
  }
  db.users = db.users.map(migrateUserData);
  return db;
}

async function readLegacyJson(): Promise<DB | null> {
  try {
    const raw = await fs.readFile(LEGACY_JSON_PATH, "utf8");
    return migrateDB(JSON.parse(raw) as DB);
  } catch {
    return null;
  }
}

async function persistSnapshot(db: DB): Promise<void> {
  await prisma.appState.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      config: JSON.stringify(db.config),
      onboardingSets: JSON.stringify(db.onboardingQuestionSets),
      courses: JSON.stringify(db.courses),
    },
    update: {
      config: JSON.stringify(db.config),
      onboardingSets: JSON.stringify(db.onboardingQuestionSets),
      courses: JSON.stringify(db.courses),
    },
  });

  const ids = db.users.map((u) => u.id);
  if (ids.length) {
    await prisma.userRecord.deleteMany({
      where: { id: { notIn: ids } },
    });
  } else {
    await prisma.userRecord.deleteMany();
  }

  for (const user of db.users) {
    await prisma.userRecord.upsert({
      where: { id: user.id },
      create: { id: user.id, data: JSON.stringify(migrateUserData(user)) },
      update: { data: JSON.stringify(migrateUserData(user)) },
    });
  }
}

export class SqliteStore implements DataStore {
  private initPromise: Promise<void> | null = null;

  private async ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.doInitialize();
    }
    await this.initPromise;
  }

  private async doInitialize(): Promise<void> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const existing = await prisma.appState.findUnique({ where: { id: 1 } });
    if (existing) return;

    const legacy = await readLegacyJson();
    const db = migrateDB(legacy ?? seedDB());
    await persistSnapshot(db);
  }

  async loadSnapshot(): Promise<DB> {
    await this.ensureInitialized();
    const state = await prisma.appState.findUnique({ where: { id: 1 } });
    if (!state) {
      const fresh = seedDB();
      await persistSnapshot(fresh);
      return fresh;
    }

    const rows = await prisma.userRecord.findMany();
    const users = rows.map((r) => migrateUserData(JSON.parse(r.data) as User));

    return migrateDB({
      config: JSON.parse(state.config) as AppConfig,
      onboardingQuestionSets: JSON.parse(
        state.onboardingSets,
      ) as OnboardingQuestionSet[],
      courses: JSON.parse(state.courses) as CourseTopic[],
      users,
    });
  }

  async saveSnapshot(db: DB): Promise<void> {
    await this.ensureInitialized();
    await persistSnapshot(migrateDB(db));
  }

  async getUser(id: string): Promise<User | undefined> {
    await this.ensureInitialized();
    const row = await prisma.userRecord.findUnique({ where: { id } });
    if (!row) return undefined;
    return migrateUserData(JSON.parse(row.data) as User);
  }

  async saveUser(user: User): Promise<void> {
    await this.ensureInitialized();
    const data = JSON.stringify(migrateUserData(user));
    await prisma.userRecord.upsert({
      where: { id: user.id },
      create: { id: user.id, data },
      update: { data },
    });
  }

  async listUsers(): Promise<User[]> {
    await this.ensureInitialized();
    const rows = await prisma.userRecord.findMany();
    return rows.map((r) => migrateUserData(JSON.parse(r.data) as User));
  }

  async getConfig(): Promise<AppConfig> {
    const db = await this.loadSnapshot();
    return db.config;
  }

  async saveConfig(config: AppConfig): Promise<void> {
    const db = await this.loadSnapshot();
    db.config = config;
    await this.saveSnapshot(db);
  }

  async getOnboardingQuestionSets(): Promise<OnboardingQuestionSet[]> {
    const db = await this.loadSnapshot();
    return db.onboardingQuestionSets;
  }

  async saveOnboardingQuestionSets(sets: OnboardingQuestionSet[]): Promise<void> {
    const db = await this.loadSnapshot();
    db.onboardingQuestionSets = sets;
    await this.saveSnapshot(db);
  }

  async getCourses(): Promise<CourseTopic[]> {
    const db = await this.loadSnapshot();
    return db.courses;
  }

  async saveCourses(courses: CourseTopic[]): Promise<void> {
    const db = await this.loadSnapshot();
    db.courses = courses;
    await this.saveSnapshot(db);
  }

  async getSharedLesson(cacheKey: string): Promise<LessonContent | undefined> {
    await this.ensureInitialized();
    const row = await prisma.sharedLessonCache.findUnique({
      where: { cacheKey },
    });
    if (!row) return undefined;
    return JSON.parse(row.content) as LessonContent;
  }

  async setSharedLesson(
    cacheKey: string,
    certificateId: string,
    lessonTitle: string,
    content: LessonContent,
  ): Promise<void> {
    await this.ensureInitialized();
    await prisma.sharedLessonCache.upsert({
      where: { cacheKey },
      create: {
        cacheKey,
        certificateId,
        lessonTitle,
        content: JSON.stringify(content),
        createdAt: new Date().toISOString(),
      },
      update: {
        content: JSON.stringify(content),
      },
    });
  }

  async consumeRateLimit(
    bucketId: string,
    max: number,
    windowMs: number,
  ): Promise<boolean> {
    await this.ensureInitialized();
    const now = Date.now();
    const row = await prisma.rateLimitBucket.findUnique({ where: { id: bucketId } });
    if (!row) {
      await prisma.rateLimitBucket.create({
        data: { id: bucketId, count: 1, windowStart: String(now) },
      });
      return true;
    }

    const windowStart = Number(row.windowStart);
    if (now - windowStart > windowMs) {
      await prisma.rateLimitBucket.update({
        where: { id: bucketId },
        data: { count: 1, windowStart: String(now) },
      });
      return true;
    }

    if (row.count >= max) return false;

    await prisma.rateLimitBucket.update({
      where: { id: bucketId },
      data: { count: row.count + 1 },
    });
    return true;
  }

  async transaction<T>(fn: (db: DB) => Promise<T> | T): Promise<T> {
    return prisma.$transaction(async () => {
      const db = await this.loadSnapshot();
      const result = await fn(db);
      await this.saveSnapshot(db);
      return result;
    });
  }
}

export const sqliteStore = new SqliteStore();
