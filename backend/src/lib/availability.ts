/**
 * Horários livres de um serviço em um dia.
 *
 * Usa a mesma grade que a página de agendamento já usava (das 9:00 às 17:30, de 30 em 30 minutos)
 * e marca como ocupado todo horário que se sobrepõe a um agendamento não cancelado do mesmo negócio,
 * levando em conta a duração de cada serviço.
 */
import prisma from "../prismaClient";

export const OPEN_HOUR = 9;
export const CLOSE_HOUR = 18; // último início às 17:30
export const SLOT_MIN = 30;

const CANCELLED = ["cancelled", "cancelado"];

export interface Slot {
  time: string; // "HH:mm"
  available: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Grade de horários do dia, no formato HH:mm. */
export function dayGrid(): string[] {
  const times: string[] = [];
  for (let m = OPEN_HOUR * 60; m < CLOSE_HOUR * 60; m += SLOT_MIN) {
    times.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  }
  return times;
}

/** Data local no formato YYYY-MM-DD. */
export function todayISO(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Calcula os horários de um serviço em uma data (YYYY-MM-DD).
 * Horários que já passaram (quando a data é hoje) também ficam indisponíveis.
 */
export async function getAvailability(serviceId: string, date: string): Promise<Slot[] | null> {
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service) return null;

  // Os agendamentos são gravados como "YYYY-MM-DDTHH:mm:00" (hora local do servidor).
  const dayStart = new Date(`${date}T00:00:00`);
  const dayEnd = new Date(`${date}T23:59:59`);

  const appointments = await prisma.appointment.findMany({
    where: {
      businessId: service.businessId,
      date: { gte: dayStart, lte: dayEnd },
      status: { notIn: CANCELLED },
    },
    include: { service: { select: { durationMin: true } } },
  });

  const busy: { start: number; end: number }[] = appointments.map((a: { date: Date; service: { durationMin: number } }) => {
    const start = a.date.getTime();
    return { start, end: start + a.service.durationMin * 60_000 };
  });

  const now = Date.now();
  return dayGrid().map((time) => {
    const start = new Date(`${date}T${time}:00`).getTime();
    const end = start + service.durationMin * 60_000;
    const overlaps = busy.some((b) => start < b.end && end > b.start);
    return { time, available: !overlaps && start > now };
  });
}
