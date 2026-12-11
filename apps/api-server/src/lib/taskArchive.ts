import { columnsTable, db, taskActivitiesTable, tasksTable } from "@workspace/db";
import { and, eq, max, sql } from "drizzle-orm";

const ARCHIVE_TITLE = "Archive";

interface ArchiveOptions {
  boardId: number;
  ownerId: number;
  userId: number;
  source: { taskId: number } | { columnId: number };
}

export async function archiveTasks({ boardId, ownerId, userId, source }: ArchiveOptions) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${boardId})`);

    const sourceFilter = "taskId" in source
      ? eq(tasksTable.id, source.taskId)
      : eq(tasksTable.columnId, source.columnId);

    const [sourceColumn] = await tx
      .select({ id: columnsTable.id, title: columnsTable.title })
      .from(columnsTable)
      .innerJoin(tasksTable, eq(tasksTable.columnId, columnsTable.id))
      .where(and(eq(columnsTable.boardId, boardId), eq(columnsTable.isArchive, false), sourceFilter))
      .limit(1)
      .for("update", { of: columnsTable });
    if (!sourceColumn) return null;

    const [existingArchive] = await tx.select({ id: columnsTable.id }).from(columnsTable)
      .where(and(eq(columnsTable.boardId, boardId), eq(columnsTable.isArchive, true)));
    const [archive] = existingArchive ? [existingArchive] : await tx.insert(columnsTable)
      .values({ boardId, userId: ownerId, title: ARCHIVE_TITLE, isArchive: true })
      .returning({ id: columnsTable.id });

    const [archivePosition] = await tx.select({ last: max(tasksTable.position) }).from(tasksTable)
      .where(eq(tasksTable.columnId, archive.id));
    const nextPosition = (archivePosition.last ?? -1) + 1;

    const moved = await tx.update(tasksTable)
      .set({
        columnId: archive.id,
        position: "taskId" in source ? nextPosition : sql`${tasksTable.position} + ${nextPosition}`,
        updatedAt: new Date(),
      })
      .where(and(eq(tasksTable.columnId, sourceColumn.id), sourceFilter))
      .returning({ id: tasksTable.id });

    for (let start = 0; start < moved.length; start += 1000) {
      await tx.insert(taskActivitiesTable).values(moved.slice(start, start + 1000).map(({ id }) => ({
        taskId: id,
        boardId,
        userId,
        action: "task_moved",
        field: "column",
        oldValue: sourceColumn.title,
        newValue: ARCHIVE_TITLE,
        message: `Archived from "${sourceColumn.title}"`,
      })));
    }

    return moved.length > 0 ? archive.id : null;
  });
}
