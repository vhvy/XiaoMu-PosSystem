
export function escapedLikeKeyword(keyword: string | undefined) {
  return keyword?.replace(/[\\%_]/g, "\\$&");
}