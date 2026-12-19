import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../components/Alert";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import LoadingSpinner from "../components/LoadingSpinner";
import TaskFormModal from "../components/TaskFormModal";
import TaskItem from "../components/TaskItem";
import { useAuth } from "../context/useAuth";
import { useTaskActions } from "../hooks/useTaskActions";
import { tasksApi } from "../services/api";

const OVERVIEW_TABS = [
  { key: "pending", label: "Pending", hint: "Open tasks" },
  { key: "overdue", label: "Overdue", hint: "Past due date" },
  { key: "upcoming", label: "Upcoming", hint: "Scheduled ahead" },
  { key: "completed", label: "Completed", hint: "Finished tasks" },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [activeStatus, setActiveStatus] = useState("pending");
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    completed: 0,
    overdue: 0,
    upcoming: 0,
  });
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const fetchOverviewCounts = useCallback(async () => {
    const [allRes, pendingRes, completedRes, overdueRes, upcomingRes] =
      await Promise.all([
        tasksApi.list(),
        tasksApi.list({ status: "pending" }),
        tasksApi.list({ status: "completed" }),
        tasksApi.list({ status: "overdue" }),
        tasksApi.list({ status: "upcoming" }),
      ]);

    setCounts({
      total: allRes.tasks.length,
      pending: pendingRes.tasks.length,
      completed: completedRes.tasks.length,
      overdue: overdueRes.tasks.length,
      upcoming: upcomingRes.tasks.length,
    });
  }, []);

  const fetchActiveTasks = useCallback(async (status) => {
    const res = await tasksApi.list({ status });
    setTasks(res.tasks);
  }, []);

  const refreshDashboard = useCallback(
    async (statusToLoad = activeStatus) => {
      setError("");
      try {
        await Promise.all([
          fetchOverviewCounts(),
          fetchActiveTasks(statusToLoad),
        ]);
      } catch (err) {
        setError(err.message || "Failed to load dashboard data.");
      }
    },
    [activeStatus, fetchActiveTasks, fetchOverviewCounts]
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      tasksApi.list(),
      tasksApi.list({ status: "pending" }),
      tasksApi.list({ status: "completed" }),
      tasksApi.list({ status: "overdue" }),
      tasksApi.list({ status: "upcoming" }),
    ])
      .then(([allRes, pendingRes, completedRes, overdueRes, upcomingRes]) => {
        if (!active) return;
        setCounts({
          total: allRes.tasks.length,
          pending: pendingRes.tasks.length,
          completed: completedRes.tasks.length,
          overdue: overdueRes.tasks.length,
          upcoming: upcomingRes.tasks.length,
        });
        setTasks(pendingRes.tasks);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load dashboard data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleTabChange = async (status) => {
    if (status === activeStatus) return;
    setListLoading(true);
    setActiveStatus(status);
    try {
      await fetchActiveTasks(status);
    } catch (err) {
      setError(err.message || "Failed to load tasks.");
    } finally {
      setListLoading(false);
    }
  };

  const taskActions = useTaskActions({
    onAfterChange: () => refreshDashboard(activeStatus),
    onFeedback: setFeedback,
  });

  const completionPercent =
    counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">
            Welcome back, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="page-subtitle">
            Task overview — {counts.total} total{" "}
            {counts.total === 1 ? "task" : "tasks"} ({completionPercent}%
            completed)
          </p>
        </div>
        <div className="page-header-actions">
          <Link to="/tasks" className="btn btn-secondary">
            Search & Filter
          </Link>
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

      <section className="overview-progress-card" aria-label="Completion progress">
        <div className="overview-progress-header">
          <span className="overview-progress-title">Overall Progress</span>
          <span className="overview-progress-meta">
            {counts.completed} of {counts.total} completed ({completionPercent}%)
          </span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={completionPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Task completion percentage"
        >
          <div
            className="progress-fill"
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </section>

      <section className="stats-grid" aria-label="Task overview">
        {OVERVIEW_TABS.map((tab) => {
          const isActive = activeStatus === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              className={`stat-card stat-${tab.key} ${
                isActive ? "is-selected" : ""
              }`}
              onClick={() => handleTabChange(tab.key)}
              aria-pressed={isActive}
            >
              <div className="stat-card-top">
                <span className="stat-label">{tab.label}</span>
                <span className={`stat-dot stat-dot-${tab.key}`} aria-hidden="true" />
              </div>
              <span className="stat-value">{counts[tab.key]}</span>
              <span className="stat-hint">{tab.hint}</span>
            </button>
          );
        })}
      </section>

      <section className="panel" aria-label="Filtered overview tasks">
        <div className="panel-header">
          <div className="tab-bar" role="tablist" aria-label="Task categories">
            {OVERVIEW_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeStatus === tab.key}
                className={`tab-btn ${
                  activeStatus === tab.key ? "is-active" : ""
                }`}
                onClick={() => handleTabChange(tab.key)}
              >
                {tab.label}
                <span className="tab-count">{counts[tab.key]}</span>
              </button>
            ))}
          </div>
          <Link to={`/tasks?status=${activeStatus}`} className="text-link">
            Open in Tasks →
          </Link>
        </div>

        <div className="panel-body">
          {loading || listLoading ? (
            <LoadingSpinner label="Loading tasks..." />
          ) : tasks.length === 0 ? (
            <EmptyState
              title={`No ${activeStatus} tasks`}
              description={
                activeStatus === "completed"
                  ? "Tasks you mark complete will appear here."
                  : activeStatus === "overdue"
                    ? "You have no overdue tasks right now."
                    : "Create a task to get started on your schedule."
              }
              actionLabel={
                activeStatus !== "completed" ? "Create Task" : undefined
              }
              onAction={
                activeStatus !== "completed"
                  ? taskActions.openCreateModal
                  : undefined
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
