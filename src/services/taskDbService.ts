
import { supabase } from './supabaseClient';
import { Task, CreateTaskPayload, UpdateTaskPayload } from '../models/Task';

function toRow(task: Partial<Task>) {
  return {
    title: task.title,
    description: task.description,
    priority: task.priority,
    status: task.status,
    is_completed: task.isCompleted,
    due_date: task.dueDate,
    due_time: task.dueTime,
    location_lat: task.location?.latitude ?? null,
    location_lng: task.location?.longitude ?? null,
    location_address: task.location?.address ?? null,
  };
}

export async function fetchTasks(userId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(row => ({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    isCompleted: row.is_completed,
    dueDate: row.due_date,
    dueTime: row.due_time,
    location: row.location_lat ? {
      latitude: row.location_lat,
      longitude: row.location_lng,
      address: row.location_address,
    } : null,
    notificationId: null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createTask(userId: string, id: string, payload: CreateTaskPayload) {
  const insertData = {
    id,
    user_id: userId,
    ...toRow(payload),
  };


  const { data, error } = await supabase
    .from("tasks")
    .insert([insertData])
    .select();


  if (error) throw error;

  return data;
}

export async function updateTask(id: string, payload: UpdateTaskPayload): Promise<void> {
  const { error } = await supabase.from('tasks').update({ ...toRow(payload), updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw new Error(error.message);
}