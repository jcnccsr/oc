# OCDesk

A small helper app to remind me of task at work.

The calendar, event, and planner content is managed in `src/data/contents.json`.
Add any number of event objects to the `events` array. Each event or retreat has
a `title`, `date`, `time`, `facilitator`, and optional `tasks` array. The four
standard tasks are generated automatically. A task entry with a `template` key
can override that task's title, details, or status; missing entries still use
generated defaults. Extra tasks use `type: "custom"` with a `title`,
`daysBefore`, `details`, and optional `status`.
Event-specific message overrides live in that event's `messages` object, keyed
by message type; events without overrides use the calendar's default messages.

The event announcement and personal invitation are scheduled on the
least-loaded day from 10 to 5 days before the event. Other standard tasks are
due 2 and 1 day before. Ties use the earliest day in the range, and new tasks
start as To do. Custom-task dates are calculated from their `daysBefore` value.
Task dots appear in a separate column on their date card; hover, focus, or tap
a dot to view its details.
