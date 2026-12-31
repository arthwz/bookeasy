import { apiFetch } from './api';

export interface Slot {
  time: string;      // HH:mm
  available: boolean;
}

/** Horários de um serviço em um dia (YYYY-MM-DD). Sem data, a API usa hoje. */
export async function fetchAvailability(serviceId: string, date?: string): Promise<Slot[]> {
  const query = date ? `?date=${date}` : '';
  const data = await apiFetch(`/services/${serviceId}/availability${query}`);
  return (data?.slots ?? []) as Slot[];
}
