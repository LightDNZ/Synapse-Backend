export function extractJsonSlice(content: string): string | null {
  const trimmed = content.trim();

  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');

  if (start >= 0 && end > start) {
    return trimmed.slice(start, end + 1);
  }

  return null;
}

export function tryParseJsonObject<T>(content: string): T | null {
  const slice = extractJsonSlice(content);

  if (!slice) {
    return null;
  }

  try {
    return JSON.parse(slice) as T;
  } catch {
    return null;
  }
}