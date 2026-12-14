import { integer, pgTable, serial, uniqueIndex, boolean } from "drizzle-orm/pg-core";
import { boardsTable } from "./boards";
import { usersTable } from "./users";

export const boardFilterPreferencesTable = pgTable(
  "board_filter_preferences",
  {
    id: serial("id").primaryKey(),
    boardId: integer("board_id").notNull().references(() => boardsTable.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    assigneeIds: integer("assignee_ids").array().notNull().default([]),
    includeUnassigned: boolean("include_unassigned").notNull().default(false),
  },
  (table) => [uniqueIndex("board_filter_preferences_board_user_idx").on(table.boardId, table.userId)],
);

export type BoardFilterPreference = typeof boardFilterPreferencesTable.$inferSelect;
