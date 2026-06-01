// Shared domain types for the whole app.

export type Topic = string;

export interface OnboardingQuestion {
  id: string;
  key: string; // stable key used to store the answer (e.g. "interests")
  label: string; // the casual question shown to the user
  placeholder?: string;
  multiline?: boolean;
}

export interface OnboardingQuestionSet {
  version: number;
  createdAt: string;
  questions: OnboardingQuestion[];
}

export type Difficulty = "easy" | "medium" | "hard";

export interface DiagnosticQuestion {
  id: string;
  topic: Topic;
  difficulty: Difficulty;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface DiagnosticResult {
  answers: { questionId: string; topic: Topic; selectedIndex: number; correct: boolean }[];
  scoreByTopic: Record<string, { correct: number; total: number }>;
  takenAt: string;
}

export interface Profile {
  version: number;
  tags: string[];
  strengths: string[];
  weaknesses: string[];
  summary: string;
  level: string; // e.g. "مبتدی" | "متوسط" | "پیشرفته"
  topicLevels?: Record<string, string>;
  updatedAt: string;
}

export interface RoadmapLesson {
  id: string;
  title: string;
  summary: string;
}

export interface RoadmapStage {
  id: string;
  order: number;
  title: string;
  topic: Topic;
  level: string;
  summary: string;
  objectives: string[];
  lessons: RoadmapLesson[];
}

export interface Roadmap {
  createdAt: string;
  goal: string;
  stages: RoadmapStage[];
}

export type LessonBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "flow"; steps: { title: string; description?: string }[] }
  | { type: "callout"; variant?: "info" | "tip" | "warning"; text: string }
  | { type: "code"; language?: string; code: string }
  | { type: "quote"; text: string };

export interface LessonContent {
  title: string;
  estimatedMinutes?: number;
  blocks: LessonBlock[];
  citations?: { label: string; source: string }[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  lessonId: string;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  lessonId: string;
  stageId: string;
  takenAt: string;
  score: number; // 0..1
  details: {
    question: string;
    options: string[];
    correctIndex: number;
    selectedIndex: number;
    explanation: string;
  }[];
}

export interface Progress {
  completedLessons: string[];
  completedStages: string[];
  xp: number;
}

export interface Streak {
  count: number;
  lastActiveDay: string | null; // YYYY-MM-DD
}

export interface User {
  id: string;
  callName: string;
  createdAt: string;
  onboardingVersion: number;
  onboardingAnswers: Record<string, string>;
  diagnostic?: DiagnosticResult;
  profile?: Profile;
  roadmap?: Roadmap;
  progress: Progress;
  streak: Streak;
  quizHistory: QuizAttempt[];
  lessonCache: Record<string, LessonContent>; // lessonId -> generated content
}

export interface PromptTemplates {
  profile: string;
  roadmap: string;
  diagnostic: string;
  lesson: string;
  quiz: string;
  quizReview: string;
}

export interface AppConfig {
  model: string;
  topics: string[];
  prompts: PromptTemplates;
  activeOnboardingVersion: number;
}

export interface DB {
  config: AppConfig;
  onboardingQuestionSets: OnboardingQuestionSet[];
  users: User[];
}
