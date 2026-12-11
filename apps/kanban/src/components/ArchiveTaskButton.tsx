import { useQueryClient } from "@tanstack/react-query";
import { Archive } from "lucide-react";
import {
  getGetTaskQueryKey,
  getGetTaskStatsQueryKey,
  getListColumnsQueryKey,
  getListTaskActivitiesQueryKey,
  getListTasksQueryKey,
  useArchiveTask,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface ArchiveTaskButtonProps {
  boardId: number;
  taskId: number;
  disabled?: boolean;
  onArchived?: () => void;
}

export default function ArchiveTaskButton({ boardId, taskId, disabled, onArchived }: ArchiveTaskButtonProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const archiveTask = useArchiveTask();

  async function handleArchive() {
    try {
      await archiveTask.mutateAsync({ id: taskId }, {
        onSuccess: () => Promise.all([
          queryClient.invalidateQueries({ queryKey: getListColumnsQueryKey({ boardId }) }),
          queryClient.invalidateQueries({ queryKey: getListTasksQueryKey({ boardId }) }),
          queryClient.invalidateQueries({ queryKey: getGetTaskStatsQueryKey({ boardId }) }),
          queryClient.invalidateQueries({ queryKey: getGetTaskQueryKey(taskId) }),
          queryClient.invalidateQueries({ queryKey: getListTaskActivitiesQueryKey(taskId) }),
        ]),
      });
      toast({ title: "Task archived" });
      onArchived?.();
    } catch {
      toast({ title: "Failed to archive task", variant: "destructive" });
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled || archiveTask.isPending}
      onClick={handleArchive}
      className="h-8 gap-1.5 text-xs text-muted-foreground shadow-2xs enabled:hover:border-border enabled:hover:bg-muted/80 enabled:hover:text-foreground"
      title="Archive task"
    >
      <Archive className="size-3.5" />
      {archiveTask.isPending ? "Archiving?" : "Archive"}
    </Button>
  );
}
