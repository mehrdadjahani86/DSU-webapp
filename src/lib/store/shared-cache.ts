/** Shared lesson cache key — same lesson across users with same certificate. */
export function sharedLessonCacheKey(
  certificateId: string,
  lessonTitle: string,
): string {
  return `${certificateId}::${lessonTitle.trim()}`;
}
