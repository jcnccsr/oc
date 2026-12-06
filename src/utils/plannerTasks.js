function addDaysToDate(value, days) {
  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime())
    || date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error(`Invalid event date: ${value}`);
  }

  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function generatePlannerTasks(entries, templates) {
  const idCounts = new Map();

  return entries.flatMap((entry, entryIndex) => {
    const baseId = slugify(
      `${entry.resourceType || "event"}-${entry.id || `${entry.name}-${entry.date}`}`,
    ) || `event-${entryIndex + 1}`;
    const idCount = idCounts.get(baseId) ?? 0;
    idCounts.set(baseId, idCount + 1);
    const entryId = idCount === 0 ? baseId : `${baseId}-${idCount + 1}`;

    return templates.map((template) => {
      if (!Number.isInteger(template.daysBefore) || template.daysBefore < 0) {
        throw new Error(`Invalid task offset for template: ${template.key}`);
      }

      return {
        id: `${entryId}-${template.key}`,
        title: template.title.replaceAll("{{eventName}}", entry.name),
        description: template.description,
        details: template.details,
        dueDate: addDaysToDate(entry.date, template.daysBefore),
        dueTime: template.dueTime,
        status: "todo",
      };
    });
  });
}
