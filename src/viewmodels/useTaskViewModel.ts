import { useState, useEffect, useCallback } from 'react';
import { Task, CreateTaskPayload, UpdateTaskPayload } from '../models/Task';
import { fetchTasks, createTask, updateTask, deleteTask } from '../services/taskDbService';
import { scheduleTaskReminder, cancelNotification } from '../services/notificationService';

export interface TaskViewModel {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  pendingTasks: Task[];
  completedTasks: Task[];
  overdueTasks: Task[];
  createTask: (payload: CreateTaskPayload) => Promise<Task>;
  updateTask: (id: string, payload: UpdateTaskPayload) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleComplete: (id: string) => Promise<void>;
  getTaskById: (id: string) => Task | undefined;
  clearError: () => void;
  reload: () => Promise<void>;
}

function generateId(): string {
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function isOverdue(task: Task): boolean {
  if (!task.dueDate || task.isCompleted) return false;
  const due = new Date(task.dueDate);
  due.setHours(23, 59, 59);
  return due < new Date();
}

export function useTaskViewModel(userId: string): TaskViewModel {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId) return;
    try {
      setIsLoading(true);
      const data = await fetchTasks(userId);
      setTasks(data);
    } catch (e: any) {
      setError('Failed to load tasks.');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => { reload(); }, [reload]);

  const handleCreateTask = useCallback(async (payload: CreateTaskPayload): Promise<Task> => {
    const now = new Date().toISOString();
    const id = generateId();
    let notificationId: string | null = null;

    if (payload.dueDate && payload.dueTime) {
      notificationId = await scheduleTaskReminder(payload.title, payload.dueDate, payload.dueTime);
    }

    const task: Task = { ...payload, id, userId, notificationId, createdAt: now, updatedAt: now };

    await createTask(userId, id, payload);  // 👈 saves to Supabase
    setTasks(prev => [task, ...prev]);
    return task;
  }, [userId]);

  const handleUpdateTask = useCallback(async (id: string, payload: UpdateTaskPayload): Promise<void> => {
    await updateTask(id, payload);  // 👈 updates in Supabase
    setTasks(prev => prev.map(t =>
      t.id === id ? { ...t, ...payload, updatedAt: new Date().toISOString() } : t
    ));
  }, []);

  const handleDeleteTask = useCallback(async (id: string): Promise<void> => {
    const task = tasks.find(t => t.id === id);
    if (task?.notificationId) await cancelNotification(task.notificationId);
    await deleteTask(id);  // 👈 deletes from Supabase
    setTasks(prev => prev.filter(t => t.id !== id));
  }, [tasks]);

  const toggleComplete = useCallback(async (id: string): Promise<void> => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const payload: UpdateTaskPayload = {
      isCompleted: !task.isCompleted,
      status: (!task.isCompleted ? 'completed' : 'pending') as Task['status'],
    };
    await updateTask(id, payload);  // 👈 updates in Supabase
    setTasks(prev => prev.map(t =>
      t.id === id ? { ...t, ...payload, updatedAt: new Date().toISOString() } : t
    ));
  }, [tasks]);

  return {
    tasks,
    isLoading,
    error,
    pendingTasks: tasks.filter(t => !t.isCompleted && !isOverdue(t)),
    completedTasks: tasks.filter(t => t.isCompleted),
    overdueTasks: tasks.filter(t => isOverdue(t)),
    createTask: handleCreateTask,
    updateTask: handleUpdateTask,
    deleteTask: handleDeleteTask,
    toggleComplete,
    getTaskById: (id) => tasks.find(t => t.id === id),
    clearError: () => setError(null),
    reload,
  };
}