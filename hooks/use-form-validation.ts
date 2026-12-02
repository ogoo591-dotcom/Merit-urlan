"use client";

import { useState, type FormEvent } from "react";

// Хөтчийн «Please fill out this field» бөмбөлгийн оронд талбарын доор монгол алдаа (FieldError) харуулна.
// <form {...validation.formProps}> — required/min/maxLength шалгалт хэвээр, зөвхөн харуулах арга солигдоно.
function messageFor(field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) {
  const { validity } = field;
  if (validity.valueMissing) return "Энэ талбарыг бөглөнө үү.";
  if (validity.typeMismatch) return "Хэлбэр буруу байна.";
  if (validity.tooShort) return `Хамгийн багадаа ${field.getAttribute("minlength")} тэмдэгт.`;
  if (validity.tooLong) return `Хамгийн ихдээ ${field.getAttribute("maxlength")} тэмдэгт.`;
  if (validity.rangeUnderflow) return `${field.getAttribute("min")}-аас багагүй тоо оруулна уу.`;
  if (validity.rangeOverflow) return `${field.getAttribute("max")}-аас ихгүй тоо оруулна уу.`;
  if (validity.stepMismatch || validity.badInput) return "Тоо буруу байна.";
  return "Утга буруу байна.";
}

export function useFormValidation() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const formProps = {
    // invalid нь bubble хийдэггүй тул capture-аар form дээр барина; preventDefault нь хөтчийн бөмбөлгийг нууна.
    onInvalidCapture: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const field = event.target as HTMLInputElement;
      if (field.name) setErrors((current) => ({ ...current, [field.name]: messageFor(field) }));
    },
    onInputCapture: (event: FormEvent<HTMLFormElement>) => {
      const { name } = event.target as HTMLInputElement;
      if (!name || !errors[name]) return;
      setErrors((current) => {
        const next = { ...current };
        delete next[name];
        return next;
      });
    },
  };

  return { errors, formProps };
}
