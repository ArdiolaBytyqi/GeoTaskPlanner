import { useState, useEffect, useCallback, useMemo } from 'react';
import { CalendarEvent, CreateEventPayload, UpdateEventPayload, MarkedDates } from '../models/Event';
import { fetchEvents, createEvent, updateEvent, deleteEvent } from '../services/eventDbService';
import { scheduleEventReminder, cancelNotification } from '../services/notificationService';

export interface CalendarViewModel {
  events: CalendarEvent[];
  allEvents: CalendarEvent[];
  isLoading: boolean;
  error: string | null;
  selectedDate: string;
  eventsForSelectedDate: CalendarEvent[];
  markedDates: MarkedDates;
  setSelectedDate: (date: string) => void;
  createEvent: (payload: CreateEventPayload) => Promise<CalendarEvent>;
  updateEvent: (id: string, payload: UpdateEventPayload) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  getEventById: (id: string) => CalendarEvent | undefined;
  clearError: () => void;
  reload: () => Promise<void>;
}

function generateId(): string {
  return `event_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function todayString(): string {
  return new Date().toISOString().split('T')[0];
}

export function useCalendarViewModel(userId: string): CalendarViewModel {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(todayString());

  const reload = useCallback(async () => {
    if (!userId) return;
    try {
      setIsLoading(true);
      const data = await fetchEvents(userId);
      setEvents(data);
    } catch {
      setError('Failed to load events.');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => { reload(); }, [reload]);

  const markedDates: MarkedDates = useMemo(() => {
    const map: MarkedDates = {};
    for (const event of events) {
      if (!map[event.date]) {
        map[event.date] = { marked: true, dotColor: event.color, events: [] };
      }
      map[event.date].events.push(event);
    }
    if (map[selectedDate]) {
      map[selectedDate] = { ...map[selectedDate], selected: true, selectedColor: '#6C63FF33' } as any;
    } else {
      map[selectedDate] = { selected: true, selectedColor: '#6C63FF33' } as any;
    }
    return map;
  }, [events, selectedDate]);

  const eventsForSelectedDate = useMemo(() =>
    events.filter(e => e.date === selectedDate).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [events, selectedDate]
  );

  const handleCreateEvent = useCallback(async (payload: CreateEventPayload): Promise<CalendarEvent> => {
    const now = new Date().toISOString();
    const id = generateId();
    let notificationId: string | null = null;

    if (!payload.isAllDay) {
      notificationId = await scheduleEventReminder(payload.title, payload.date, payload.startTime);
    }

    const event: CalendarEvent = { ...payload, id, userId, notificationId, createdAt: now, updatedAt: now };

    await createEvent(userId, id, payload);  // 👈 saves to Supabase
    setEvents(prev => [...prev, event]);
    return event;
  }, [userId]);

  const handleUpdateEvent = useCallback(async (id: string, payload: UpdateEventPayload): Promise<void> => {
    await updateEvent(id, payload);  // 👈 updates in Supabase
    setEvents(prev => prev.map(e =>
      e.id === id ? { ...e, ...payload, updatedAt: new Date().toISOString() } : e
    ));
  }, []);

  const handleDeleteEvent = useCallback(async (id: string): Promise<void> => {
    const event = events.find(e => e.id === id);
    if (event?.notificationId) await cancelNotification(event.notificationId);
    await deleteEvent(id);  // 👈 deletes from Supabase
    setEvents(prev => prev.filter(e => e.id !== id));
  }, [events]);

  return {
    events,
    allEvents: events,
    isLoading,
    error,
    selectedDate,
    eventsForSelectedDate,
    markedDates,
    setSelectedDate,
    createEvent: handleCreateEvent,
    updateEvent: handleUpdateEvent,
    deleteEvent: handleDeleteEvent,
    getEventById: (id) => events.find(e => e.id === id),
    clearError: () => setError(null),
    reload,
  };
}