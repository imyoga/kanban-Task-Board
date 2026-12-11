import { Router, type RequestHandler } from "express";
import { ArchiveColumnTasksParams, ArchiveTaskParams } from "@workspace/api-zod";
import { columnsTable, db, tasksTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { archiveTasks } from "../lib/taskArchive";
import { getBoardAccess } from "../lib/boardAccess";
import { broadcastBoardEvent } from "../lib/boardEvents";

const router = Router();

function archiveHandler(isTask: boolean): RequestHandler<{ id: string }> {
  return async (req, res) => {
    const params = isTask ? ArchiveTaskParams : ArchiveColumnTasksParams;
    const parsed = params.safeParse({ id: Number(req.params.id) });
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const { id } = parsed.data;
    const [source] = isTask
      ? await db.select({ boardId: tasksTable.boardId }).from(tasksTable).where(eq(tasksTable.id, id))
      : await db.select({ boardId: columnsTable.boardId }).from(columnsTable).where(eq(columnsTable.id, id));
    if (!source) {
      res.status(404).json({ error: isTask ? "Task not found" : "Column not found" });
      return;
    }

    const userId = req.session.userId!;
    const access = await getBoardAccess(source.boardId, userId);
    if (!access?.canEdit) {
      res.status(access ? 403 : 404).json({ error: access ? "Forbidden" : "Board not found" });
      return;
    }

    const archiveId = await archiveTasks({
      boardId: source.boardId,
      ownerId: access.board.ownerId,
      userId,
      source: isTask ? { taskId: id } : { columnId: id },
    });
    if (archiveId !== null) {
      broadcastBoardEvent(source.boardId, {
        type: "tasks:changed",
        actorId: userId,
        action: "move",
        taskId: isTask ? id : undefined,
        columnId: archiveId,
      });
    }

    res.status(204).send();
  };
}

router.post("/columns/:id/archive", archiveHandler(false));
router.post("/tasks/:id/archive", archiveHandler(true));

export default router;
