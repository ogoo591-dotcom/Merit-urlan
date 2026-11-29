// Талбарын доорх алдааны текст (useFormValidation, эсвэл серверийн талбарын алдаа).
export function FieldError({ message }: { message?: string }) {
  return message ? (
    <span role="alert" className="mt-1.5 block text-[11px] font-normal text-destructive">
      {message}
    </span>
  ) : null;
}
