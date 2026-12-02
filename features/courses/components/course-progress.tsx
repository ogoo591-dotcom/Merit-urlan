"use client";

import { useUser } from "@clerk/nextjs";
import { useCallback } from "react";

import { getCompletedLessons } from "@/lib/progress";
import { useData } from "@/hooks/use-data";

export function useCourseProgress(courseId: string, lessonIds: string[]) {
  const { user } = useUser();
  const userId = user?.id;
  const { data: completed = [] } = useData(useCallback(() => getCompletedLessons(userId, courseId), [userId, courseId]));
  const done = lessonIds.filter((id) => completed.includes(id));
  return {
    userId,
    completed,
    percent: lessonIds.length ? Math.round((done.length / lessonIds.length) * 100) : 0,
    doneCount: done.length,
  };
}
