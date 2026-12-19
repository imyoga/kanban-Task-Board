import type { Task } from "@workspace/api-client-react";

/**
 * Parses a route task key (e.g. "BOARD-115", "MY-BOARD-115", or "115") into
 * whether a board key prefix was present and the trailing numeric value.
 */
export function parseRouteTaskNumber(routeTaskKey: string): {
  hasPrefix: boolean;
  num: number | null;
} {
  const trimmed = routeTaskKey.trim();
  const lastHyphen = trimmed.lastIndexOf("-");
  const hasPrefix = lastHyphen !== -1;
  const numStr = hasPrefix ? trimmed.slice(lastHyphen + 1) : trimmed;

  if (!/^\d+$/.test(numStr)) {
    return { hasPrefix, num: null };
  }

  const num = Number(numStr);
  return {
    hasPrefix,
    num: Number.isSafeInteger(num) ? num : null,
  };
}

/**
 * Resolves a task from a board's task list by route key without letting a
 * database primary-key `id` match shadow another task's `taskKey`/`taskNumber`.
 */
export function findTaskByRouteKey(
  tasks: readonly Task[],
  routeTaskKey: string | undefined,
): Task | null {
  if (!routeTaskKey || tasks.length === 0) return null;

  const normalized = routeTaskKey.trim().toUpperCase();
  if (!normalized) return null;

  const exactMatch = tasks.find(
    (t) => t.taskKey && t.taskKey.trim().toUpperCase() === normalized,
  );
  if (exactMatch) return exactMatch;

  const { hasPrefix, num } = parseRouteTaskNumber(normalized);
  if (num === null) return null;

  const byTaskNumber = tasks.find((t) => t.taskNumber === num);
  if (byTaskNumber) return byTaskNumber;

  // Only fall back to raw DB id when the URL had no board-key prefix (e.g. /boards/10/115)
  if (!hasPrefix) {
    return tasks.find((t) => t.id === num) ?? null;
  }

  return null;
}
