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

export function generatePlannerTasks(entries, templates, statuses) {
  const idCounts = new Map();
  const taskCountsByDate = new Map();
  const flexibleTasks = [];
  const templateKeys = new Set(templates.map((template) => template.key));

  const tasks = entries.flatMap((entry, entryIndex) => {
    if (typeof entry.title !== "string" || !entry.title.trim()) {
      throw new Error("Every event must have a title.");
    }

    const eventTaskConfigurations = entry.tasks ?? [];
    if (!Array.isArray(eventTaskConfigurations)) {
      throw new Error(`Tasks must be an array for event: ${entry.title}`);
    }

    const baseId = slugify(
      `${entry.resourceType || "event"}-${entry.id || `${entry.title}-${entry.date}`}`,
    ) || `event-${entryIndex + 1}`;
    const idCount = idCounts.get(baseId) ?? 0;
    idCounts.set(baseId, idCount + 1);
    const entryId = idCount === 0 ? baseId : `${baseId}-${idCount + 1}`;
    const templateOverrides = new Map();
    const customTasks = [];

    eventTaskConfigurations.forEach((task) => {
      if (!task || typeof task !== "object") {
        throw new Error(`Invalid task configuration for event: ${entry.title}`);
      }

      if (task.type === "custom") {
        customTasks.push(task);
        return;
      }

      if (!templateKeys.has(task.template)) {
        throw new Error(`Unknown task template for event ${entry.title}: ${task.template}`);
      }
      if (templateOverrides.has(task.template)) {
        throw new Error(`Duplicate ${task.template} task for event: ${entry.title}`);
      }
      templateOverrides.set(task.template, task);
    });

    const generatedTasks = templates.map((template) => {
      const taskOverride = templateOverrides.get(template.key) ?? {};
      const title = taskOverride.title ?? template.title;
      const details = taskOverride.details ?? template.details;
      const status = taskOverride.status ?? "todo";

      if (typeof title !== "string" || !title.trim()) {
        throw new Error(`Invalid task title for template: ${template.key}`);
      }
      if (typeof details !== "string") {
        throw new Error(`Invalid task details for template: ${template.key}`);
      }
      if (!statuses.some((item) => item.value === status)) {
        throw new Error(`Invalid task status for ${template.key}: ${status}`);
      }

      const task = {
        id: `${entryId}-${template.key}`,
        title: title.replaceAll("{{eventTitle}}", entry.title),
        description: taskOverride.description ?? template.description,
        details,
        dueTime: template.dueTime,
        status,
      };

      if (template.daysBeforeOptions !== undefined) {
        const { daysBeforeOptions } = template;
        if (
          !Array.isArray(daysBeforeOptions)
          || daysBeforeOptions.length === 0
          || daysBeforeOptions.some((days) => !Number.isInteger(days) || days < 0)
        ) {
          throw new Error(`Invalid task offsets for template: ${template.key}`);
        }

        flexibleTasks.push({ task, daysBeforeOptions, eventDate: entry.date });
      } else {
        if (!Number.isInteger(template.daysBefore) || template.daysBefore < 0) {
          throw new Error(`Invalid task offset for template: ${template.key}`);
        }

        task.dueDate = addDaysToDate(entry.date, template.daysBefore);
        taskCountsByDate.set(
          task.dueDate,
          (taskCountsByDate.get(task.dueDate) ?? 0) + 1,
        );
      }

      return task;
    });

    const additionalTasks = customTasks.map((task, taskIndex) => {
      if (typeof task.title !== "string" || !task.title.trim()) {
        throw new Error(`Custom tasks require a title for event: ${entry.title}`);
      }
      if (!Number.isInteger(task.daysBefore) || task.daysBefore < 0) {
        throw new Error(`Custom task daysBefore must be a non-negative integer: ${task.title}`);
      }
      if (task.details !== undefined && typeof task.details !== "string") {
        throw new Error(`Invalid custom task details for event: ${entry.title}`);
      }
      if (!statuses.some((item) => item.value === (task.status ?? "todo"))) {
        throw new Error(`Invalid custom task status for event: ${entry.title}`);
      }

      const customTask = {
        id: `${entryId}-custom-${taskIndex + 1}-${slugify(task.title)}`,
        title: task.title.replaceAll("{{eventTitle}}", entry.title),
        description: task.description ?? "",
        details: task.details ?? "",
        dueDate: addDaysToDate(entry.date, task.daysBefore),
        dueTime: task.dueTime ?? "12:00",
        status: task.status ?? "todo",
      };

      taskCountsByDate.set(
        customTask.dueDate,
        (taskCountsByDate.get(customTask.dueDate) ?? 0) + 1,
      );
      return customTask;
    });

    return [...generatedTasks, ...additionalTasks];
  });

  flexibleTasks.sort(
    (first, second) =>
      first.eventDate.localeCompare(second.eventDate)
      || first.task.id.localeCompare(second.task.id),
  );

  flexibleTasks.forEach(({ task, daysBeforeOptions, eventDate }) => {
    const candidateDates = daysBeforeOptions
      .map((days) => addDaysToDate(eventDate, days))
      .sort();
    let selectedDate = candidateDates[0];

    candidateDates.slice(1).forEach((candidateDate) => {
      if (
        (taskCountsByDate.get(candidateDate) ?? 0)
        < (taskCountsByDate.get(selectedDate) ?? 0)
      ) {
        selectedDate = candidateDate;
      }
    });

    task.dueDate = selectedDate;
    taskCountsByDate.set(
      selectedDate,
      (taskCountsByDate.get(selectedDate) ?? 0) + 1,
    );
  });

  return tasks;
}
