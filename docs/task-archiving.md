# Task Archiving

## What it does

- Choose **Archive all tasks** from a column's three-dot menu to move every task in that column, including tasks hidden by filters.
- Choose **Archive** next to **Delete** on the dedicated task page, or below **Comments** and **History** in the board task modal.
- The board shows a narrow **Archive** column at the far right while it contains tasks. Click it to browse and open archived tasks.
- To return a task to the board, open it from **Archive** and choose an active column in its column selector.

## Implementation

- The first archive operation creates a system column for the board. A partial unique index on `columns.is_archive` allows one system archive per board.
- Archive requests require board edit access. Task moves and history entries commit in one transaction. The move preserves task keys, comments, and attachments.
- A board WebSocket event refreshes tasks, columns, and statistics in connected clients.

## API

| Method | Route | Action |
|---|---|---|
| POST | `/api/columns/:id/archive` | Archive all tasks in the column |
| POST | `/api/tasks/:id/archive` | Archive an individual task |
