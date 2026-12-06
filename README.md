# OCDesk

A small helper app to remind me of task at work.

The calendar, event, and planner content is managed in `src/data/contents.json`.
Planner tasks are generated from `planner.taskTemplates` for every event and
retreat: an announcement 10 days before, a reminder 2 days before, a personal
invitation 9 days before, and a personal message 1 day before. New tasks start
as To do. Task dots appear in a separate column on their date card; hover,
focus, or tap a dot to view its details.
