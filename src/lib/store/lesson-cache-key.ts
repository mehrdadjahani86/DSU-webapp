/** Stable key for shared lesson cache across users. */
export function sharedLessonCacheKey(
  certificateId: string,
  lessonTitle: string,
): string {
  const norm = lessonTitle.trim().toLowerCase().replace(/\s+/g, " ");
  return `${certificateId}::${norm}`;
}
