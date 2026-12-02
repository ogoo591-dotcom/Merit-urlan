import "server-only";

import { randomUUID } from "node:crypto";

import * as userCourseRepo from "@/server/repository/access/user-course";
import * as courseRepo from "@/server/repository/course/course";
import * as courseOutcomeRepo from "@/server/repository/course/course-outcome";
import * as courseTopicRepo from "@/server/repository/course/course-topic";
import * as lessonRepo from "@/server/repository/course/lesson";
import * as fileRepo from "@/server/repository/file/file";
import * as fileTypeRepo from "@/server/repository/file/file-type";
import { transaction } from "@/server/repository/transaction";
import { isUuid } from "@/server/shared/uuid";
import { removeImages } from "@/server/storage/images";
import type { Course } from "@/types/courses";

// Сургалт засах (админ).

// Шинэ сургалтын id (uuid). Зургийн хавтас (courses/<id>/) нэрлэхэд хадгалахаас өмнө хэрэгтэй тул сервер урьдчилан үүсгэнэ.
export function newCourseId() {
  return randomUUID();
}

// course.images нь bucket доторх зам (эсвэл public/ доторх хуучин зам), эхнийх нь нүүр зураг. Хассан зургийг transaction-ий дараа устгана.
export async function saveCourse(course: Course, originalId?: string) {
  const [coverType, imageType] = await Promise.all([fileTypeRepo.findFileTypeId("COURSE_COVER"), fileTypeRepo.findFileTypeId("COURSE_IMAGE")]);
  if (!coverType || !imageType) throw new Error("Файлын төрөл олдсонгүй.");
  const before = originalId
    ? [...(await fileRepo.listFilesByCourseIds([originalId], "COURSE_COVER")), ...(await fileRepo.listFilesByCourseIds([originalId], "COURSE_IMAGE"))].map(
        (file) => file.path,
      )
    : [];

  await transaction(async (tx) => {
    const id = originalId ?? course.id;
    const values = {
      title: course.title,
      description: course.description,
      price: course.price,
      totalDuration: course.totalDuration,
      telegramUrl: course.telegramUrl || null,
    };
    if (originalId) {
      await courseRepo.updateCourse(id, values, tx);
    } else {
      if (await courseRepo.courseIdExists(id, tx)) throw new Error("Энэ ID-тай сургалт аль хэдийн байна.");
      await courseRepo.insertCourses([{ id, ...values }], tx);
    }

    const [cover, ...gallery] = course.images;
    await fileRepo.deleteFilesByCourse(id, "COURSE_COVER", tx);
    await fileRepo.deleteFilesByCourse(id, "COURSE_IMAGE", tx);
    await fileRepo.insertFiles(
      [
        ...(cover ? [{ typeId: coverType, courseId: id, path: cover, position: 0 }] : []),
        ...gallery.map((path, position) => ({ typeId: imageType, courseId: id, path, position })),
      ],
      tx,
    );
    await courseOutcomeRepo.deleteCourseOutcomesByCourse(id, tx);
    await courseOutcomeRepo.insertCourseOutcomes(course.outcomes.map((content, position) => ({ courseId: id, content, position })), tx);
    await courseTopicRepo.deleteCourseTopicsByCourse(id, tx);
    await courseTopicRepo.insertCourseTopics(course.topics.map((topic) => ({ courseId: id, topic })), tx);

    // Хуучин хичээлийн id-г хадгална (хэрэглэгчийн үзсэн явц, холбоос эвдрэхгүй); шинэ мөрийг нэмж, хасагдсаныг устгана.
    const existing = new Set((await lessonRepo.listAllLessonsByCourse(id, tx)).map((lesson) => lesson.id));
    const keep: string[] = [];
    for (const [index, lesson] of course.lessons.entries()) {
      const fields = {
        position: index + 1,
        title: lesson.title,
        duration: lesson.duration,
        isFree: lesson.isFree,
        videoUrl: lesson.isFree ? lesson.videoUrl : "",
        isActive: lesson.isActive,
      };
      if (isUuid(lesson.id) && existing.has(lesson.id)) {
        await lessonRepo.updateLesson(lesson.id, fields, tx);
        keep.push(lesson.id);
      } else {
        const [created] = await lessonRepo.insertLessons([{ courseId: id, ...fields }], tx);
        keep.push(created.id);
      }
    }
    await lessonRepo.deleteLessonsExcept(id, keep, tx);
  });
  await removeImages(before.filter((path) => !course.images.includes(path)));
}

export async function setCourseActive(id: string, isActive: boolean) {
  await courseRepo.setCourseActive(id, isActive);
}

// Худалдан авсан хүнтэй сургалтыг устгахгүй, нууна. Бусад үед мөрийг устгахгүй, deleted_at тэмдэглэнэ.
export async function deleteCourse(id: string) {
  const [sales] = await userCourseRepo.countUserCoursesByCourseIds([id]);
  if (sales?.sold) throw new Error("Худалдан авалттай сургалтыг устгах боломжгүй. Нуух хэрэгтэй.");
  await courseRepo.softDeleteCourse(id);
}
