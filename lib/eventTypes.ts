import { EVENT_TYPES } from '../constants/config';
import { EventType } from '../types/database';

export function eventTypeLabel(type: EventType): string {
  return EVENT_TYPES.find((e) => e.value === type)?.label ?? 'Event';
}

/** "Majlis ID" for Majalis, plain "ID" for Jashan, Nazar and Others. */
export function idLabel(type: EventType): string {
  return type === 'majlis' ? 'Majlis ID' : 'ID';
}
