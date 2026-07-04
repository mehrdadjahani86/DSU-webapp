"use client";

import { useCallback, useRef } from "react";

const SOUND_FILES: Record<string, string> = {
  correct: "/sounds/correct.mp3",
  wrong: "/sounds/wrong.mp3",
  quizEnd: "/sounds/quiz-end.mp3",
  lessonEnter: "/sounds/lesson-enter.mp3",
  onboardingStep: "/sounds/onboarding-step.mp3",
};

export type SoundKey = keyof typeof SOUND_FILES;

export function useSound() {
  const cache = useRef<Map<string, HTMLAudioElement>>(new Map());

  const play = useCallback((key: SoundKey) => {
    if (typeof window === "undefined") return;
    try {
      let audio = cache.current.get(key);
      if (!audio) {
        audio = new Audio(SOUND_FILES[key]);
        audio.volume = 0.45;
        cache.current.set(key, audio);
      }
      audio.currentTime = 0;
      void audio.play().catch(() => {
        /* file may be missing — silent fail */
      });
    } catch {
      /* ignore */
    }
  }, []);

  return { play };
}
