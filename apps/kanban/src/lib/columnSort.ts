import type { Task } from "@workspace/api-client-react";
import { userDisplayName } from "@/hooks/useAuth";

export type ColumnSortField = "key" | "priority" | "assignee" | "dueDate" | "createdAt";
export type ColumnSortDirection = "asc" | "desc";

export interface ColumnSort {
  field: ColumnSortField;
  direction: ColumnSortDirection;
}

export const DEFAULT_SORT_DIRECTION: Record<ColumnSortField, ColumnSortDirection> = {
  key: "asc",
  priority: "desc",
  assignee: "asc",
  dueDate: "asc",
  createdAt: "desc",
};

export const SORT_FIELD_LABELS: Record<ColumnSortField, string> = {
  key: "Key",
  priority: "Priority",
  assignee: "Assignee",
  dueDate: "Due date",
  createdAt: "Created date",
};

const PRIORITY_RANK: Record<string, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

const STORAGE_KEY_PREFIX = "kanban_column_sorts_";

function compareManualOrder(a: Task, b: Task): number {
  return a.position - b.position || a.id - b.id;
}

function compareByKey(a: Task, b: Task): number {
  const numA = a.taskNumber ?? a.id;
  const numB = b.taskNumber ?? b.id;
  if (numA !== numB) {
    return numA - numB;
  }
  if (a.taskKey && b.taskKey) {
    return a.taskKey.localeCompare(b.taskKey, undefined, { numeric: true });
  }
  return 0;
}

function compareByPriority(a: Task, b: Task): number {
  const rankA = PRIORITY_RANK[a.priority] ?? 2;
  const rankB = PRIORITY_RANK[b.priority] ?? 2;
  return rankA - rankB;
}

function compareNullableTimestamp(
  aVal: string | null | undefined,
  bVal: string | null | undefined,
  direction: ColumnSortDirection,
): number | null {
  const timeA = aVal ? Date.parse(aVal) : NaN;
  const timeB = bVal ? Date.parse(bVal) : NaN;
  const validA = !Number.isNaN(timeA);
  const validB = !Number.isNaN(timeB);

  if (!validA && !validB) return 0;
  if (!validA) return 1;
  if (!validB) return -1;

  const cmp = timeA - timeB;
  return direction === "asc" ? cmp : -cmp;
}

/**
 * Sorts a column's tasks according to the active column sort option,
 * falling back to manual position order for ties or when sort is null.
 */
export function sortColumnTasks(tasks: Task[], sort: ColumnSort | null | undefined): Task[] {
  const copy = tasks.slice();
  if (!sort) {
    return copy.sort(compareManualOrder);
  }

  const { field, direction } = sort;
  const multiplier = direction === "asc" ? 1 : -1;

  return copy.sort((a, b) => {
    let cmp = 0;

    switch (field) {
      case "key":
        cmp = compareByKey(a, b) * multiplier;
        break;
      case "priority":
        cmp = compareByPriority(a, b) * multiplier;
        break;
      case "assignee": {
        if (!a.assignee && !b.assignee) {
          cmp = 0;
        } else if (!a.assignee) {
          return 1;
        } else if (!b.assignee) {
          return -1;
        } else {
          cmp =
            userDisplayName(a.assignee).localeCompare(userDisplayName(b.assignee), undefined, {
              sensitivity: "base",
            }) * multiplier;
        }
        break;
      }
      case "dueDate":
        cmp = compareNullableTimestamp(a.dueDate, b.dueDate, direction) ?? 0;
        break;
      case "createdAt": {
        cmp = compareNullableTimestamp(a.createdAt, b.createdAt, direction) ?? 0;
        break;
      }
    }

    return cmp !== 0 ? cmp : compareManualOrder(a, b);
  });
}

/**
 * Reads persisted per-column sort preferences for a board from localStorage.
 */
export function loadBoardColumnSorts(boardId: number): Record<number, ColumnSort> {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${boardId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};

    const result: Record<number, ColumnSort> = {};
    for (const [colIdStr, value] of Object.entries(parsed)) {
      const colId = Number(colIdStr);
      if (!Number.isFinite(colId) || !value || typeof value !== "object") continue;
      const candidate = value as Partial<ColumnSort>;
      if (
        candidate.field &&
        candidate.field in DEFAULT_SORT_DIRECTION &&
        (candidate.direction === "asc" || candidate.direction === "desc")
      ) {
        result[colId] = { field: candidate.field, direction: candidate.direction };
      }
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * Persists per-column sort preferences for a board to localStorage.
 */
export function saveBoardColumnSorts(boardId: number, sorts: Record<number, ColumnSort>): void {
  try {
    if (Object.keys(sorts).length === 0) {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}${boardId}`);
    } else {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${boardId}`, JSON.stringify(sorts));
    }
  } catch {
    // Ignore localStorage errors (e.g. private browsing quota)
  }
}
