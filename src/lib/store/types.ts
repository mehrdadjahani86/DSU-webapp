import type {
  AppConfig,
  CourseTopic,
  DB,
  LessonContent,
  OnboardingQuestionSet,
  User,
} from "../types";

export interface DataStore {
  /** Full snapshot for admin bulk edits and mutate(). */
  loadSnapshot(): Promise<DB>;
  saveSnapshot(db: DB): Promise<void>;

  getUser(id: string): Promise<User | undefined>;
  saveUser(user: User): Promise<void>;
  listUsers(): Promise<User[]>;

  getConfig(): Promise<AppConfig>;
  saveConfig(config: AppConfig): Promise<void>;
  getOnboardingQuestionSets(): Promise<OnboardingQuestionSet[]>;
  saveOnboardingQuestionSets(sets: OnboardingQuestionSet[]): Promise<void>;
  getCourses(): Promise<CourseTopic[]>;
  saveCourses(courses: CourseTopic[]): Promise<void>;

  getSharedLesson(cacheKey: string): Promise<LessonContent | undefined>;
  setSharedLesson(
    cacheKey: string,
    certificateId: string,
    lessonTitle: string,
    content: LessonContent,
  ): Promise<void>;

  /** Returns false when rate limit exceeded. */
  consumeRateLimit(
    bucketId: string,
    max: number,
    windowMs: number,
  ): Promise<boolean>;

  transaction<T>(fn: (db: DB) => Promise<T> | T): Promise<T>;
}
