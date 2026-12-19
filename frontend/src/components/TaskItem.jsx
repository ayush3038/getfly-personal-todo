import { Link } from "react-router-dom";
import {
  formatDueDate,
  getTaskStatusLabel,
  isTaskOverdue,
} from "../utils/taskHelpers";

export default function TaskItem({
  task,
  onToggleStatus,
  onEdit,
  onDelete,
  busyTaskId,
}) {
  const overdue = isTaskOverdue(task);
  const statusLabel = getTaskStatusLabel(task);
  const isBusy = busyTaskId === task._id;

  return (
    <article
      className={`task-card ${task.completed ? "is-completed" : ""} ${
        overdue ? "is-overdue" : ""
      }`}
    >
      <div className="task-card-main">
        <div className="task-card-header">
          <button
            type="button"
            className={`status-checkbox ${task.completed ? "checked" : ""}`}
            onClick={() => onToggleStatus(task)}
            disabled={isBusy}
            aria-label={
              task.completed
                ? `Reopen task "${task.title}"`
                : `Mark task "${task.title}" complete`
            }
            title={task.completed ? "Reopen task" : "Mark complete"}
          >
            {task.completed && (
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </button>

          <div className="task-card-content">
            <div className="task-title-row">
              <Link to={`/tasks/${task._id}`} className="task-title-link">
                {task.title}
              </Link>
              <div className="task-badges">
                <span
                  className={`badge badge-priority-${task.priority.toLowerCase()}`}
                >
                  <span className="badge-dot" aria-hidden="true" />
                  {task.priority}
                </span>
                <span
                  className={`badge badge-status-${statusLabel.toLowerCase()}`}
                >
                  {statusLabel}
                </span>
              </div>
            </div>

            {task.description && (
              <p className="task-description-preview">{task.description}</p>
            )}

            <div className="task-meta">
              <span className={`task-due ${overdue ? "overdue-text" : ""}`}>
                Due {formatDueDate(task.dueDate)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="task-card-actions">
        <button
          type="button"
          className="btn btn-sm btn-secondary"
          onClick={() => onToggleStatus(task)}
          disabled={isBusy}
        >
          {task.completed ? "Reopen" : "Complete"}
        </button>
        <Link
          to={`/tasks/${task._id}`}
          className="btn btn-sm btn-ghost"
        >
          Details
        </Link>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => onEdit(task)}
          disabled={isBusy}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn btn-sm btn-danger-ghost"
          onClick={() => onDelete(task)}
          disabled={isBusy}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
