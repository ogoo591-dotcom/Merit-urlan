"use client";

import { useCallback, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CourseForm } from "@/features/admin/components/course-form";
import { dialogHeaderClass } from "@/features/admin/components/ui";
import type { Course } from "@/types/courses";

// Сургалт нэмэх (course байхгүй) эсвэл засах dialog. Хаахад форм unmount болж төлөв нь цэвэрлэгдэнэ.
// trigger нь нээх товчны props (server component-оос дамжуулж болохоор элемент биш). trigger-гүй бол open/onOpenChange-ээр (⋯ цэснээс).
export function CourseDialog({
  trigger,
  open: openProp,
  onOpenChange,
  course,
}: {
  trigger?: ComponentProps<typeof Button>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  course?: Course;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const close = useCallback(() => setOpen(false), [setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger render={<Button {...trigger} />} /> : null}
      <DialogContent className="sm:max-w-5xl">
        <DialogHeader className={dialogHeaderClass}>
          <DialogTitle>{course ? course.title : "Шинэ сургалт"}</DialogTitle>
        </DialogHeader>
        <CourseForm course={course} onSuccess={close} />
      </DialogContent>
    </Dialog>
  );
}
