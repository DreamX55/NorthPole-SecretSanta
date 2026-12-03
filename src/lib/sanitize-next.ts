export function sanitizeNextPath(nextParam: string | null | undefined): string {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return "/";
  }
  return nextParam;
}
