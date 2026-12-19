import { useEffect, useState } from "react";
import Alert from "./Alert";
import {
  getDefaultDueDateValue,
  toDateTimeLocalValue,
} from "../utils/taskHelpers";

function TaskFormDialog({ task, onSubmit, onClose }) {
  const isEditing = Boolean(task);

  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [priority, setPriority] = useState(task?.priority || "Medium");
  const [dueDate, setDueDate] = useState(() =>
    task ? toDateTimeLocalValue(task.dueDate) : getDefaultDueDateValue()
  );
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [submitting, onClose]);

  const validate = () => {
    const nextErrors = {};
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      nextErrors.title = "Title is required.";
    } else if (trimmedTitle.length > 120) {
      nextErrors.title = "Title must be 120 characters or fewer.";
    }

    if (description.length > 2000) {
      nextErrors.description = "Description must be 2000 characters or fewer.";
    }

    if (!["Low", "Medium", "High"].includes(priority)) {
      nextErrors.priority = "Please select a valid priority.";
    }

    if (!dueDate || Number.isNaN(Date.parse(dueDate))) {
      nextErrors.dueDate = "A valid due date and time is required.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: new Date(dueDate).toISOString(),
      });
      onClose();
    } catch (err) {
      setServerError(err.message || "Failed to save task.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="task-modal-title" className="modal-title">
            {isEditing ? "Edit Task" : "New Task"}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <Alert
              type="error"
              message={serverError}
              onDismiss={() => setServerError("")}
            />

            <div className="form-group">
              <label htmlFor="task-title" className="form-label">
                Title <span className="required-mark">*</span>
              </label>
              <input
                id="task-title"
                type="text"
                className={`form-input ${errors.title ? "is-invalid" : ""}`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Prepare sprint review notes"
                maxLength={120}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "task-title-error" : undefined}
                disabled={submitting}
                autoFocus
              />
              {errors.title && (
                <p id="task-title-error" className="form-error">
                  {errors.title}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="task-description" className="form-label">
                Description
              </label>
              <textarea
                id="task-description"
                className={`form-textarea ${errors.description ? "is-invalid" : ""}`}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add context, links, or acceptance notes..."
                maxLength={2000}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? "task-description-error" : undefined
                }
                disabled={submitting}
              />
              <div className="form-hint">{description.length}/2000</div>
              {errors.description && (
                <p id="task-description-error" className="form-error">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="task-priority" className="form-label">
                  Priority <span className="required-mark">*</span>
                </label>
                <select
                  id="task-priority"
                  className={`form-select ${errors.priority ? "is-invalid" : ""}`}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  aria-invalid={Boolean(errors.priority)}
                  disabled={submitting}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
                {errors.priority && (
                  <p className="form-error">{errors.priority}</p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="task-due-date" className="form-label">
                  Due Date & Time <span className="required-mark">*</span>
                </label>
                <input
                  id="task-due-date"
                  type="datetime-local"
                  className={`form-input ${errors.dueDate ? "is-invalid" : ""}`}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  aria-invalid={Boolean(errors.dueDate)}
                  aria-describedby={
                    errors.dueDate ? "task-due-date-error" : undefined
                  }
                  disabled={submitting}
                />
                {errors.dueDate && (
                  <p id="task-due-date-error" className="form-error">
                    {errors.dueDate}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? isEditing
                  ? "Saving..."
                  : "Creating..."
                : isEditing
                  ? "Save Changes"
                  : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TaskFormModal({
  isOpen,
  task = null,
  onSubmit,
  onClose,
}) {
  if (!isOpen) return null;

  return (
    <TaskFormDialog
      key={task?._id || "new"}
      task={task}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  );
}
