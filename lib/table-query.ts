// Админы хүснэгтийн URL төлөв (?page=2&size=50&sort=price.desc&q=…). Сервер (RSC) parse хийж, client DataTable URL-ийг солино.

export const PAGE_SIZES = [20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 20;

export type TableSort<S extends string = string> = { id: S; desc: boolean };
export type TableQuery<S extends string = string> = { page: number; size: number; sort: TableSort<S>; q: string };
export type Paged<T> = { rows: T[]; total: number };

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Зөвшөөрөгдсөн багана биш эсвэл буруу утга бол анхны утгаар (sort нь whitelist тул SQL-д шууд орохгүй).
export function parseTableQuery<S extends string>(params: SearchParams, options: { sortable: readonly S[]; defaultSort: TableSort<S> }): TableQuery<S> {
  const page = Number(first(params.page));
  const size = Number(first(params.size));
  const [sortId, sortDir] = (first(params.sort) ?? "").split(".");
  const sortable = options.sortable.find((id) => id === sortId);
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    size: PAGE_SIZES.find((value) => value === size) ?? DEFAULT_PAGE_SIZE,
    sort: sortable && (sortDir === "asc" || sortDir === "desc") ? { id: sortable, desc: sortDir === "desc" } : options.defaultSort,
    q: (first(params.q) ?? "").trim().slice(0, 100),
  };
}

export const tableOffset = (query: Pick<TableQuery, "page" | "size">) => (query.page - 1) * query.size;

export const formatSort = (sort: TableSort) => `${sort.id}.${sort.desc ? "desc" : "asc"}`;
