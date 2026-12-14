import { memo, useState, useMemo, useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import {
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  GripVertical,
  Archive,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Check,
  Hash,
  Flag,
  User,
  Calendar,
  Clock,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useArchiveColumnTasks,
  useDeleteColumn,
  useUpdateColumn,
  getListColumnsQueryKey,
  getListTasksQueryKey,
  getGetTaskStatsQueryKey,
} from "@workspace/api-client-react";
import type { Column, Task } from "@workspace/api-client-react";
import TaskCard from "@/components/TaskCard";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { columnDndId, taskDndId } from "@/lib/dnd";
import {
  type ColumnSort,
  type ColumnSortField,
  DEFAULT_SORT_DIRECTION,
  SORT_FIELD_LABELS,
} from "@/lib/columnSort";

interface Props {
  column: Column;
  boardId: number;
  tasks: Task[];
  hasTasks: boolean;
  sort: ColumnSort | null;
  onSortChange: (columnId: number, sort: ColumnSort | null) => void;
  onAddTask: (columnId: number) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: number) => void;
  columns: Column[];
  onMoveTask: (task: Task, columnId: number) => void;
}

const SORT_OPTIONS: { field: ColumnSortField; label: string; icon: typeof Hash }[] = [
  { field: "key", label: SORT_FIELD_LABELS.key, icon: Hash },
  { field: "priority", label: SORT_FIELD_LABELS.priority, icon: Flag },
  { field: "assignee", label: SORT_FIELD_LABELS.assignee, icon: User },
  { field: "dueDate", label: SORT_FIELD_LABELS.dueDate, icon: Calendar },
  { field: "createdAt", label: SORT_FIELD_LABELS.createdAt, icon: Clock },
];

const PRESET_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f59e0b", "#10b981", "#06b6d4", "#3b82f6",
];

function KanbanColumn({
  column,
  boardId,
  tasks,
  hasTasks,
  sort,
  onSortChange,
  onAddTask,
  onEditTask,
  onDeleteTask,
  columns,
  onMoveTask,
}: Props) {
  const colData = useMemo(() => ({ type: "column" as const, column }), [column]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({
    id: columnDndId(column.id),
    data: colData,
  });

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(column.title);

  const qc = useQueryClient();
  const { toast } = useToast();
  const archiveColumnTasks = useArchiveColumnTasks();
  const deleteColumn = useDeleteColumn();
  const updateColumn = useUpdateColumn();

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  function handleArchiveTasks() {
    if (!confirm(`Archive all tasks in "${column.title}"?`)) return;
    archiveColumnTasks.mutate(
      { id: column.id },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListColumnsQueryKey({ boardId }) });
          qc.invalidateQueries({ queryKey: getListTasksQueryKey({ boardId }) });
          qc.invalidateQueries({ queryKey: getGetTaskStatsQueryKey({ boardId }) });
          toast({ title: "Column tasks archived" });
        },
        onError: () => toast({ title: "Failed to archive column tasks", variant: "destructive" }),
      },
    );
  }

  function handleDelete() {
    if (!confirm(`Delete column "${column.title}"? All tasks in this column will be removed.`)) return;
    deleteColumn.mutate(
      { id: column.id },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListColumnsQueryKey({ boardId }) });
          qc.invalidateQueries({ queryKey: getListTasksQueryKey({ boardId }) });
          qc.invalidateQueries({ queryKey: getGetTaskStatsQueryKey({ boardId }) });
          toast({ title: "Column deleted" });
        },
        onError: () => toast({ title: "Failed to delete column", variant: "destructive" }),
      }
    );
  }

  function handleRenameSubmit() {
    if (!titleValue.trim() || titleValue === column.title) {
      setEditingTitle(false);
      setTitleValue(column.title);
      return;
    }
    updateColumn.mutate(
      { id: column.id, data: { title: titleValue.trim() } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListColumnsQueryKey({ boardId }) });
          setEditingTitle(false);
        },
        onError: () => {
          toast({ title: "Failed to rename column", variant: "destructive" });
          setTitleValue(column.title);
          setEditingTitle(false);
        },
      }
    );
  }

  function handleChangeColor(color: string) {
    updateColumn.mutate(
      { id: column.id, data: { color } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListColumnsQueryKey({ boardId }) });
        },
      }
    );
  }

  function handleSelectSort(field: ColumnSortField) {
    if (sort?.field === field) {
      onSortChange(column.id, {
        field,
        direction: sort.direction === "asc" ? "desc" : "asc",
      });
      return;
    }
    onSortChange(column.id, {
      field,
      direction: DEFAULT_SORT_DIRECTION[field],
    });
  }

  function handleToggleSortDirection() {
    if (!sort) return;
    onSortChange(column.id, {
      field: sort.field,
      direction: sort.direction === "asc" ? "desc" : "asc",
    });
  }

  const accentColor = column.color ?? "#6366f1";

  const taskIds = useMemo(() => tasks.map((t) => taskDndId(t.id)), [tasks]);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col w-[225px] sm:w-[235px] md:w-[245px] xl:w-[260px] 2xl:w-[275px] flex-shrink-0 rounded-xl border border-border/80 bg-muted/40 backdrop-blur-xs transition-all",
        isOver && "bg-primary/10 border-primary/40 ring-2 ring-primary/20",
        isDragging && "opacity-40 shadow-2xl scale-[0.98] ring-2 ring-primary/40"
      )}
    >
      {/* Column top color bar */}
      <div
        className="h-1.5 w-full rounded-t-xl transition-colors"
        style={{ backgroundColor: accentColor }}
      />

      {/* Column header */}
      <div className="flex items-center justify-between gap-1.5 px-3 pt-2.5 pb-2">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <button
            {...attributes}
            {...listeners}
            className="p-0.5 -ml-0.5 text-muted-foreground/40 hover:text-foreground cursor-grab active:cursor-grabbing rounded transition-colors"
            aria-label="Drag column"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>

          {editingTitle ? (
            <Input
              className="h-7 text-sm font-semibold py-0 px-1.5 border-primary shadow-xs bg-background focus-visible:ring-1"
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onBlur={handleRenameSubmit}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleRenameSubmit();
                if (e.key === "Escape") {
                  setEditingTitle(false);
                  setTitleValue(column.title);
                }
              }}
              autoFocus
            />
          ) : (
            <h3
              className="font-semibold text-sm text-foreground truncate cursor-pointer hover:text-primary transition-colors flex-1"
              onDoubleClick={() => setEditingTitle(true)}
              title="Double click to rename"
            >
              {column.title}
            </h3>
          )}

          <span className="text-xs font-semibold text-muted-foreground bg-background/80 border border-border/60 rounded-full px-2 py-0.5 shadow-2xs">
            {tasks.length}
          </span>
        </div>

        <div className="flex items-center gap-0.5">
          {sort && (
            <button
              type="button"
              onClick={handleToggleSortDirection}
              aria-label={`Sorted by ${SORT_FIELD_LABELS[sort.field]} (${sort.direction === "asc" ? "ascending" : "descending"}). Click to reverse.`}
              title={`Sorted by ${SORT_FIELD_LABELS[sort.field]} (${sort.direction === "asc" ? "ascending" : "descending"}) — click to reverse`}
              className="p-1 rounded-md text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
            >
              {sort.direction === "asc" ? (
                <ArrowUp className="w-3.5 h-3.5" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors"
            title="Add task to column"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Settings for ${column.title}`}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => setEditingTitle(true)}>
                <Pencil className="w-3.5 h-3.5 mr-2" /> Rename column
              </DropdownMenuItem>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <ArrowUpDown className="w-3.5 h-3.5 mr-2" />
                  <span>Sort tasks</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-48">
                  <DropdownMenuItem onClick={() => onSortChange(column.id, null)}>
                    <Check className={cn("w-3.5 h-3.5 mr-2", !sort ? "opacity-100" : "opacity-0")} />
                    <span>Default (Manual)</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {SORT_OPTIONS.map(({ field, label, icon: Icon }) => {
                    const isActive = sort?.field === field;
                    return (
                      <DropdownMenuItem key={field} onClick={() => handleSelectSort(field)}>
                        <Icon className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                        <span className="flex-1">{label}</span>
                        {isActive && (
                          sort.direction === "asc" ? (
                            <ArrowUp className="w-3.5 h-3.5 ml-2 text-primary" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 ml-2 text-primary" />
                          )
                        )}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              <DropdownMenuSeparator />

              <div className="p-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Change color
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleChangeColor(c)}
                      className="w-5 h-5 rounded-full border transition-transform hover:scale-110"
                      style={{
                        backgroundColor: c,
                        borderColor: accentColor === c ? "#fff" : "transparent",
                        boxShadow: accentColor === c ? `0 0 0 2px ${c}` : "none",
                      }}
                    />
                  ))}
                </div>
              </div>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                disabled={!hasTasks || archiveColumnTasks.isPending}
                onSelect={handleArchiveTasks}
                className="hover:bg-accent hover:text-accent-foreground"
              >
                <Archive className="w-3.5 h-3.5 mr-2" /> Archive all tasks
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={handleDelete}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete column
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Tasks container */}
      <div className="flex-1 px-2 pb-2 overflow-y-auto max-h-[calc(100svh-210px)] sm:max-h-[calc(100vh-175px)] min-h-[110px] space-y-2">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                boardId={boardId}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
                columns={columns}
                onMove={onMoveTask}
              />
            ))}
          </div>
        </SortableContext>

        {tasks.length === 0 && (
          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            className="w-full flex flex-col items-center justify-center h-24 text-xs text-muted-foreground/60 hover:text-foreground border-2 border-dashed border-border/80 hover:border-primary/40 rounded-xl transition-all group"
          >
            <Plus className="w-4 h-4 mb-1 text-muted-foreground/40 group-hover:text-primary transition-colors" />
            <span>Drop tasks or click to add</span>
          </button>
        )}
      </div>

      {/* Add task footer */}
      {tasks.length > 0 && (
        <div className="px-2 pb-2">
          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-background/80 border border-transparent hover:border-border/60 rounded-xl transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add task</span>
          </button>
        </div>
      )}
    </div>
  );
}

function areTaskListsEqual(prevTasks: Task[], nextTasks: Task[]) {
  if (prevTasks.length !== nextTasks.length) return false;

  for (let index = 0; index < prevTasks.length; index += 1) {
    const prevTask = prevTasks[index];
    const nextTask = nextTasks[index];

    if (
      prevTask.id !== nextTask.id ||
      prevTask.title !== nextTask.title ||
      prevTask.description !== nextTask.description ||
      prevTask.columnId !== nextTask.columnId ||
      prevTask.priority !== nextTask.priority ||
      prevTask.position !== nextTask.position ||
      prevTask.dueDate !== nextTask.dueDate ||
      prevTask.assigneeId !== nextTask.assigneeId ||
      prevTask.assignee?.id !== nextTask.assignee?.id ||
      prevTask.assignee?.firstName !== nextTask.assignee?.firstName ||
      prevTask.assignee?.lastName !== nextTask.assignee?.lastName
    ) {
      return false;
    }
  }

  return true;
}

export default memo(KanbanColumn, (prev, next) => {
  return (
    prev.boardId === next.boardId &&
    prev.hasTasks === next.hasTasks &&
    prev.sort?.field === next.sort?.field &&
    prev.sort?.direction === next.sort?.direction &&
    prev.onSortChange === next.onSortChange &&
    prev.onAddTask === next.onAddTask &&
    prev.onEditTask === next.onEditTask &&
    prev.onDeleteTask === next.onDeleteTask &&
    prev.onMoveTask === next.onMoveTask &&
    prev.columns === next.columns &&
    prev.column.id === next.column.id &&
    prev.column.title === next.column.title &&
    prev.column.color === next.column.color &&
    prev.column.position === next.column.position &&
    areTaskListsEqual(prev.tasks, next.tasks)
  );
});
