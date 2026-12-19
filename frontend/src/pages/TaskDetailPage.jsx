import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alert from "../components/Alert";
import ConfirmModal from "../components/ConfirmModal";
import LoadingSpinner from "../components/LoadingSpinner";
import TaskFormModal from "../components/TaskFormModal";
import { tasksApi } from "../services/api";
import {
  formatDueDate,
  formatTimestamp,
  getTaskStatusLabel,
  isTaskOverdue,
} from "../utils/taskHelpers";

export default function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let active = true;
    tasksApi
      .get(id)
      .then((res) => {
        if (!active) return;
        setTask(res.task);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to load task details.");
        setTask(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleToggleStatus = async () => {
    if (!task) return;
    setStatusBusy(true);
    setFeedback(null);
    try {
      const nextCompleted = !task.completed;
      const res = await tasksApi.updateStatus(task._id, nextCompleted);
      setTask(res.task);
      setFeedback({
        type: "success",
        message: nextCompleted
          ? "Task marked as completed."
          : "Task reopened.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Failed to update task status.",
      });
    } finally {
      setStatusBusy(false);
    }
  };

  const handleEditSubmit = async (payload) => {
    const res = await tasksApi.update(task._id, payload);
    setTask(res.task);
    setFeedback({
      type: "success",
      message: "Task updated successfully.",
    });
  };

  const handleConfirmDelete = async () => {
    if (!task) return;
    setDeleteBusy(true);
    try {
      await tasksApi.remove(task._id);
      navigate("/tasks", { replace: true });
    } catch (err) {
      setDeleteOpen(false);
      setFeedback({
        type: "error",
        message: err.message || "Failed to delete task.",
      });
    } finally {
      setDeleteBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <LoadingSpinner label="Loading task details..." />
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="page">
        <div className="breadcrumb-row">
          <Link to="/tasks" className="text-link">
            ← Back to Tasks
          </Link>
        </div>
        <Alert type="error" message={error || "Task not found."} />
      </div>
    );
  }

  const overdue = isTaskOverdue(task);
  const statusLabel = getTaskStatusLabel(task);

  return (
    <div className="page">
      <div className="breadcrumb-row">
        <Link to="/tasks" className="text-link">
          ← Back to Tasks
        </Link>
      </div>

      {feedback && (
        <Alert
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <article className="panel detail-panel">
        <div className="detail-header">
          <div className="detail-title-group">
            <div className="task-badges">
              <span
                className={`badge badge-priority-${task.priority.toLowerCase()}`}
              >
                {task.priority} Priority
              </span>
              <span
                className={`badge badge-status-${statusLabel.toLowerCase()}`}
              >
                {statusLabel}
              </span>
            </div>
            <h1 className="detail-title">{task.title}</h1>
          </div>

          <div className="detail-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleToggleStatus}
              disabled={statusBusy}
            >
              {statusBusy
                ? "Updating..."
                : task.completed
                  ? "Reopen Task"
                  : "Mark Complete"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditOpen(true)}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </button>
          </div>
        </div>

        <div className="detail-body">
          <div className="detail-section">
            <h2 className="detail-section-label">Description</h2>
            {task.description ? (
              <p className="detail-description">{task.description}</p>
            ) : (
              <p className="detail-empty">No description provided.</p>
            )}
          </div>

          <dl className="detail-meta-grid">
            <div className="detail-meta-item">
              <dt>Due Date & Time</dt>
              <dd className={overdue ? "overdue-text" : ""}>
                {formatDueDate(task.dueDate)}
              </dd>
            </div>
            <div className="detail-meta-item">
              <dt>Status</dt>
              <dd>{statusLabel}</dd>
            </div>
            <div className="detail-meta-item">
              <dt>Created</dt>
              <dd>{formatTimestamp(task.createdAt)}</dd>
            </div>
            <div className="detail-meta-item">
              <dt>Last Updated</dt>
              <dd>{formatTimestamp(task.updatedAt)}</dd>
            </div>
          </dl>
        </div>
      </article>

      <TaskFormModal
        isOpen={editOpen}
        task={task}
        onSubmit={handleEditSubmit}
        onClose={() => setEditOpen(false)}
      />

      <ConfirmModal
        isOpen={deleteOpen}
        title="Delete Task"
        message={`Are you sure you want to delete "${task.title}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        loading={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleteBusy) setDeleteOpen(false);
        }}
      />
    </div>
  );
}
