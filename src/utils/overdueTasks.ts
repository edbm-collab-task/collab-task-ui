import type { TaskRes } from "@/types/task";

export function isCompletedTask(task: TaskRes): boolean {
    const statusName = task.statusName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

    return ["termine", "done", "complete"].some((status) =>
        statusName.includes(status)
    );
}

export function getOverdueTasks(tasks: TaskRes[], now = new Date()): TaskRes[] {
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    return tasks.filter((task) => {
        if (!task.dueDate) return false;
        return !isCompletedTask(task) && task.dueDate.slice(0, 10) < today;
    });
}
