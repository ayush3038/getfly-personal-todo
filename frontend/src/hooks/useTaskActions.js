import { useCallback, useState } from "react";
import { tasksApi } from "../services/api";

export function useTaskActions({ onAfterChange, onFeedback }) {
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState(null);

  const openCreateModal = useCallback(() => {
    setEditingTask(null);
    setFormModalOpen(true);
  }, []);

  const openEditModal = useCallback((task) => {
    setEditingTask(task);
    setFormModalOpen(true);
  }, []);

  const closeFormModal = useCallback(() => {
    setFormModalOpen(false);
    setEditingTask(null);
  }, []);

  const handleFormSubmit = useCallback(
    async (payload) => {
      if (editingTask) {
        await tasksApi.update(editingTask._id, payload);
        onFeedback?.({ type: "success", message: "Task updated successfully." });
      } else {
        await tasksApi.create(payload);
        onFeedback?.({ type: "success", message: "Task created successfully." });
      }
      await onAfterChange?.();
    },
    [editingTask, onAfterChange, onFeedback]
  );

  const handleToggleStatus = useCallback(
    async (task) => {
      setBusyTaskId(task._id);
      try {
        const nextCompleted = !task.completed;
        await tasksApi.updateStatus(task._id, nextCompleted);
        onFeedback?.({
          type: "success",
          message: nextCompleted
            ? "Task marked as completed."
            : "Task reopened.",
        });
        await onAfterChange?.();
      } catch (err) {
        onFeedback?.({
          type: "error",
          message: err.message || "Failed to update task status.",
        });
      } finally {
        setBusyTaskId(null);
      }
    },
    [onAfterChange, onFeedback]
  );

  const requestDelete = useCallback((task) => {
    setDeletingTask(task);
  }, []);

  const cancelDelete = useCallback(() => {
    if (!deleteLoading) {
      setDeletingTask(null);
    }
  }, [deleteLoading]);

  const confirmDelete = useCallback(async () => {
    if (!deletingTask) return;
    setDeleteLoading(true);
    try {
      await tasksApi.remove(deletingTask._id);
      setDeletingTask(null);
      onFeedback?.({ type: "success", message: "Task deleted successfully." });
      await onAfterChange?.();
    } catch (err) {
      onFeedback?.({
        type: "error",
        message: err.message || "Failed to delete task.",
      });
    } finally {
      setDeleteLoading(false);
    }
  }, [deletingTask, onAfterChange, onFeedback]);

  return {
    formModalOpen,
    editingTask,
    deletingTask,
    deleteLoading,
    busyTaskId,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleFormSubmit,
    handleToggleStatus,
    requestDelete,
    cancelDelete,
    confirmDelete,
  };
}
