import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "../components/Alert";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import LoadingSpinner from "../components/LoadingSpinner";
import TaskFormModal from "../components/TaskFormModal";
import TaskItem from "../components/TaskItem";
import { useTaskActions } from "../hooks/useTaskActions";
import { tasksApi } from "../services/api";

export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || ""
  );
  const [priorityFilter, setPriorityFilter] = useState(
    searchParams.get("priority") || ""
  );
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [debouncedQuery, setDebouncedQuery] = useState(
    searchParams.get("q") || ""
  );

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (statusFilter) nextParams.set("status", statusFilter);
    if (priorityFilter) nextParams.set("priority", priorityFilter);
    if (debouncedQuery.trim()) nextParams.set("q", debouncedQuery.trim());
    setSearchParams(nextParams, { replace: true });
  }, [statusFilter, priorityFilter, debouncedQuery, setSearchParams]);

  const fetchTasks = useCallback(async () => {
    setError("");
    try {
      const res = await tasksApi.list({
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        q: debouncedQuery || undefined,
      });
      setTasks(res.tasks);
    } catch (err) {
      setError(err.message || "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, debouncedQuery]);

  useEffect(() => {
    let active = true;
    tasksApi
      .list({
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        q: debouncedQuery || undefined,
      })
      .then((res) => {
        if (!active) return;
        setTasks(res.tasks);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load tasks.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, priorityFilter, debouncedQuery]);

  const taskActions = useTaskActions({
    onAfterChange: fetchTasks,
    onFeedback: setFeedback,
  });

  const hasActiveFilters = Boolean(
    statusFilter || priorityFilter || searchInput.trim()
  );

  const clearFilters = () => {
    setStatusFilter("");
    setPriorityFilter("");
    setSearchInput("");
    setDebouncedQuery("");
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">All Tasks</h1>
          <p className="page-subtitle">
            Search by title or description, filter by status and priority, and
            manage your tasks.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={taskActions.openCreateModal}
          >
            + New Task
          </button>
        </div>
      </header>

      {feedback && (
        <Alert
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {error && (
        <Alert type="error" message={error} onDismiss={() => setError("")} />
      )}

      <section className="filter-bar" aria-label="Search and filter tasks">
        <div className="filter-search">
          <label htmlFor="task-search" className="sr-only">
            Search tasks
          </label>
          <input
            id="task-search"
            type="search"
            className="form-input"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title or description..."
          />
        </div>

        <div className="filter-selects">
          <div>
            <label htmlFor="filter-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="filter-status"
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="overdue">Overdue</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-priority" className="sr-only">
              Filter by priority
            </label>
            <select
              id="filter-priority"
              className="form-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={clearFilters}
            >
              Clear
            </button>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            {loading
              ? "Tasks"
              : `${tasks.length} ${tasks.length === 1 ? "Task" : "Tasks"}`}
          </h2>
        </div>

        <div className="panel-body">
          {loading ? (
            <LoadingSpinner label="Loading tasks..." />
          ) : tasks.length === 0 ? (
            <EmptyState
              title={
                hasActiveFilters
                  ? "No matching tasks found"
                  : "You don't have any tasks yet"
              }
              description={
                hasActiveFilters
                  ? "Try adjusting your search term or filter criteria."
                  : "Create your first task to start tracking deadlines."
              }
              actionLabel={
                hasActiveFilters ? "Clear Filters" : "Create Task"
              }
              onAction={
                hasActiveFilters ? clearFilters : taskActions.openCreateModal
              }
            />
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <TaskItem
                  key={task._id}
                  task={task}
                  onToggleStatus={taskActions.handleToggleStatus}
                  onEdit={taskActions.openEditModal}
                  onDelete={taskActions.requestDelete}
                  busyTaskId={taskActions.busyTaskId}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <TaskFormModal
        isOpen={taskActions.formModalOpen}
        task={taskActions.editingTask}
        onSubmit={taskActions.handleFormSubmit}
        onClose={taskActions.closeFormModal}
      />

      <ConfirmModal
        isOpen={Boolean(taskActions.deletingTask)}
        title="Delete Task"
        message={
          taskActions.deletingTask
            ? `Are you sure you want to delete "${taskActions.deletingTask.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Task"
        loading={taskActions.deleteLoading}
        onConfirm={taskActions.confirmDelete}
        onCancel={taskActions.cancelDelete}
      />
    </div>
  );
}
