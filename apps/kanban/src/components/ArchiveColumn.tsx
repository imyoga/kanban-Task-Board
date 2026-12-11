import { useState } from "react";
import { Archive } from "lucide-react";
import type { Task } from "@workspace/api-client-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface ArchiveColumnProps {
  tasks: Task[];
  onOpenTask: (task: Task) => void;
}

export default function ArchiveColumn({ tasks, onOpenTask }: ArchiveColumnProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-20 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-border/80 bg-muted/40 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary focus-visible:ring-1 focus-visible:ring-ring"
          aria-label={`Archive (${tasks.length} archived tasks)`}
        >
          <Archive className="size-4" aria-hidden="true" />
          <span>Archive</span>
          <span className="rounded-full bg-background px-2 text-[11px] tabular-nums">{tasks.length}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 max-w-[calc(100vw-2rem)] p-2" aria-label="Archived tasks">
        <h3 className="px-2 pb-2 pt-1 text-sm font-semibold">Archived tasks</h3>
        <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
          {tasks.map((task) => (
            <li key={task.id}>
              <button
                type="button"
                className="flex w-full items-baseline gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                onClick={() => {
                  setOpen(false);
                  onOpenTask(task);
                }}
              >
                {task.taskKey && (
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{task.taskKey}</span>
                )}
                <span className="min-w-0 break-words">{task.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
