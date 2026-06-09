import { supabase } from './supabaseClient';
import { CalendarEvent, CreateEventPayload, UpdateEventPayload } from '../models/Event';

function toRow(event: Partial<CalendarEvent>) {
  return {
    title: event.title,
    description: event.description,
    event_date: event.date,
    start_time: event.startTime,
    end_time: event.endTime,
    color: event.color,
    is_all_day: event.isAllDay,
    location_lat: event.location?.latitude ?? null,
    location_lng: event.location?.longitude ?? null,
    location_address: event.location?.address ?? null,
  };
}

export async function fetchEvents(userId: string): Promise<CalendarEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('user_id', userId)
    .order('event_date', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map(row => ({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    date: row.event_date,
    startTime: row.start_time,
    endTime: row.end_time,
    color: row.color,
    isAllDay: row.is_all_day,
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

export async function createEvent(userId: string, id: string, payload: CreateEventPayload): Promise<void> {
  const { error } = await supabase.from('events').insert([{
    id,
    user_id: userId,
    ...toRow(payload),
  }]);
  if (error) throw new Error(error.message);
}

export async function updateEvent(id: string, payload: UpdateEventPayload): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({ ...toRow(payload), updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw new Error(error.message);
}