// ILIKE-ийн "агуулсан" загвар. Хэрэглэгчийн %, _, \ тэмдэгтийг escape хийнэ (wildcard болохгүй).
export const likeContains = (text: string) => `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
