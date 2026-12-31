/**
 * Status de agendamento.
 *
 * O backend grava "scheduled" por padrão, o painel do negócio usa "confirmed", "completed" e "cancelled",
 * e versões antigas do front esperavam "agendado" e "cancelado". Antes, a tela do cliente só reconhecia
 * "agendado": por isso o status aparecia em inglês e o botão de cancelar nunca era mostrado.
 * Toda tela deve ler o status por aqui.
 */
export type StatusKind = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

const MAP: Record<string, StatusKind> = {
  scheduled: 'scheduled',
  agendado: 'scheduled',
  confirmed: 'scheduled',
  confirmado: 'scheduled',
  completed: 'completed',
  concluido: 'completed',
  'concluído': 'completed',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  cancelado: 'cancelled',
  no_show: 'no_show',
};

export const STATUS_LABEL: Record<StatusKind, string> = {
  scheduled: 'Agendado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
  no_show: 'Não compareceu',
};

export function statusKind(status: string | null | undefined): StatusKind {
  return MAP[(status ?? '').toLowerCase()] ?? 'scheduled';
}

/** Ponto colorido + texto, como no Figma */
export const STATUS_DOT: Record<StatusKind, string> = {
  scheduled: 'bg-secundario',
  completed: 'bg-positivo',
  cancelled: 'bg-suave',
  no_show: 'bg-suave',
};
