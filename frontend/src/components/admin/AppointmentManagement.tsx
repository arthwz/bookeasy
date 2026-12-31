import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Mail } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { addDays, addMinutes, formatLongDay, formatPrice, formatPriceShort, formatTime, isoDate } from '../../lib/format';
import { STATUS_DOT, STATUS_LABEL, statusKind } from '../../lib/status';
import { useToast } from '../../hooks/useToast';
import { Toast } from '../Toast';
import { LoadingSpinner } from '../LoadingSpinner';
import { PanelHeader } from '../../pages/Admin';

interface Appointment {
  id: string;
  date: string;
  status: string;
  notes?: string | null;
  clientName?: string | null;
  clientEmail?: string | null;
  customer?: { name: string; email: string } | null;
  service: { name: string; durationMin: number; price: number };
}

const OPEN = '09:00';
const CLOSE = '18:00';
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** Agenda do dia do negócio */
export function AppointmentManagement() {
  const { toast, showToast, hideToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [day, setDay] = useState(() => new Date());
  const [selected, setSelected] = useState<string | null>(null);

  const load = async () => {
    try { setAppointments(await apiFetch('/appointments')); }
    catch { showToast('Não foi possível carregar a agenda', 'error'); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const setStatus = async (id: string, status: 'completed' | 'cancelled') => {
    try {
      await apiFetch(`/appointments/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      showToast(status === 'completed' ? 'Marcado como concluído' : 'Agendamento cancelado', 'success');
      load();
    } catch { showToast('Não foi possível atualizar', 'error'); }
  };

  const dayList = useMemo(
    () => appointments.filter((a) => isoDate(new Date(a.date)) === isoDate(day)).sort((a, b) => +new Date(a.date) - +new Date(b.date)),
    [appointments, day],
  );

  // Selecionado padrão: o próximo agendamento ativo do dia
  useEffect(() => {
    if (selected && dayList.some((a) => a.id === selected)) return;
    const next = dayList.find((a) => statusKind(a.status) === 'scheduled' && new Date(a.date) >= new Date()) ?? dayList[0];
    setSelected(next?.id ?? null);
  }, [dayList]);

  if (loading) return <LoadingSpinner />;

  const active = dayList.filter((a) => statusKind(a.status) !== 'cancelled');
  const revenue = active.reduce((sum, a) => sum + (Number(a.service?.price) || 0), 0);
  const done = active.filter((a) => statusKind(a.status) === 'completed').length;
  const current = dayList.find((a) => a.id === selected);

  // Linhas do dia: agendamentos e intervalos livres entre eles
  type Line = { kind: 'appt'; a: Appointment } | { kind: 'free'; from: string; to: string };
  const lines: Line[] = [];
  let cursor = OPEN;
  for (const a of dayList) {
    const start = formatTime(new Date(a.date));
    if (statusKind(a.status) !== 'cancelled' && toMin(start) - toMin(cursor) >= 30) lines.push({ kind: 'free', from: cursor, to: start });
    lines.push({ kind: 'appt', a });
    if (statusKind(a.status) !== 'cancelled') {
      const end = addMinutes(start, a.service.durationMin);
      if (toMin(end) > toMin(cursor)) cursor = end;
    }
  }
  if (toMin(CLOSE) - toMin(cursor) >= 30) lines.push({ kind: 'free', from: cursor, to: CLOSE });

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
      <PanelHeader
        title="Agenda"
        subtitle={formatLongDay(day) + (isoDate(day) === isoDate(new Date()) ? ' · hoje' : '')}
        action={
          <div className="flex items-center gap-2">
            <SquareButton label="Dia anterior" onClick={() => setDay(addDays(day, -1))}><ChevronLeft className="h-4 w-4" strokeWidth={1.5} /></SquareButton>
            <button onClick={() => setDay(new Date())} className="hidden h-9 rounded-lg border border-linha-forte bg-cartao px-3.5 text-sm font-medium text-tinta hover:bg-elevada sm:block">Hoje</button>
            <SquareButton label="Próximo dia" onClick={() => setDay(addDays(day, 1))}><ChevronRight className="h-4 w-4" strokeWidth={1.5} /></SquareButton>
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <Stat label="Horários" long="Horários do dia" value={String(active.length)} />
        <Stat label="Previsto" long="Receita prevista" value={formatPrice(revenue)} short={formatPriceShort(revenue)} />
        <Stat label="Concluídos" long="Concluídos" value={`${done} de ${active.length}`} />
      </div>

      <div className="mt-5 grid gap-6 lg:mt-6 lg:grid-cols-[1fr_320px]">
        <div className="cartao p-1 lg:p-2">
          {lines.length === 0 && <p className="px-4 py-10 text-center text-sm text-secundario">Nenhum agendamento neste dia.</p>}
          {lines.map((l, i) =>
            l.kind === 'free' ? (
              <p key={`f${i}`} className="flex h-9 items-center gap-4 px-3 text-[13px] text-suave">
                <span>Livre</span><span>{l.from} – {l.to}</span>
              </p>
            ) : (
              <AppointmentRow
                key={l.a.id}
                a={l.a}
                selected={l.a.id === selected}
                onSelect={() => setSelected(l.a.id)}
                onComplete={() => setStatus(l.a.id, 'completed')}
                onCancel={() => setStatus(l.a.id, 'cancelled')}
              />
            ),
          )}
        </div>

        {/* Detalhe: computador */}
        <aside className="cartao hidden flex-col gap-5 p-6 lg:flex">
          {current ? <Detail a={current} onComplete={() => setStatus(current.id, 'completed')} onCancel={() => setStatus(current.id, 'cancelled')} />
            : <p className="text-sm text-secundario">Escolha um agendamento para ver os detalhes.</p>}
        </aside>
      </div>
    </div>
  );
}

function SquareButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-linha-forte bg-cartao text-tinta hover:bg-elevada">
      {children}
    </button>
  );
}

function Stat({ label, long, value, short }: { label: string; long: string; value: string; short?: string }) {
  return (
    <div className="cartao rounded-[14px] px-3 py-2.5 sm:px-5 sm:py-4">
      <p className="text-xs text-secundario sm:text-[13px]"><span className="sm:hidden">{label}</span><span className="hidden sm:inline">{long}</span></p>
      <p className="truncate text-lg font-medium text-tinta sm:mt-1 sm:text-[26px] sm:leading-8"><span className="sm:hidden">{short ?? value}</span><span className="hidden sm:inline">{value}</span></p>
    </div>
  );
}

function StatusTag({ status }: { status: string }) {
  const k = statusKind(status);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-secundario sm:text-[13px]">
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[k]}`} /> {STATUS_LABEL[k]}
    </span>
  );
}

const who = (a: Appointment) => a.customer?.name || a.clientName || 'Cliente';
const whoEmail = (a: Appointment) => a.customer?.email || a.clientEmail || '';

interface RowProps { a: Appointment; selected: boolean; onSelect: () => void; onComplete: () => void; onCancel: () => void }

function AppointmentRow({ a, selected, onSelect, onComplete, onCancel }: RowProps) {
  const k = statusKind(a.status);
  const start = formatTime(new Date(a.date));
  const bar = k === 'cancelled' ? 'bg-linha-forte' : k === 'completed' ? 'bg-positivo' : 'bg-tinta';
  return (
    <div className={`rounded-[10px] border ${selected ? 'border-linha-forte bg-elevada' : 'border-transparent'}`}>
      <button onClick={onSelect} className="flex w-full items-center gap-3 px-3 py-3 text-left sm:gap-4">
        <span className="w-11 shrink-0 sm:w-14">
          <span className={`block text-[15px] font-semibold ${k === 'cancelled' ? 'text-suave' : 'text-tinta'}`}>{start}</span>
          <span className="hidden text-[13px] text-suave sm:block">{addMinutes(start, a.service.durationMin)}</span>
        </span>
        <span className={`h-8 w-[3px] shrink-0 rounded-full sm:h-9 ${bar}`} />
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[15px] font-medium ${k === 'cancelled' ? 'text-suave line-through' : 'text-tinta'}`}>{who(a)}</span>
          <span className="block truncate text-[13px] text-secundario">{a.service.name}</span>
        </span>
        <StatusTag status={a.status} />
      </button>
      {/* Ações inline: celular */}
      {selected && k === 'scheduled' && (
        <div className="flex gap-2 px-3 pb-3 lg:hidden">
          <button onClick={onComplete} className="btn-tinta h-10 flex-1 text-sm"><Check className="h-4 w-4" strokeWidth={1.5} /> Concluir</button>
          <button onClick={onCancel} className="btn-secundario h-10 flex-1 text-sm">Cancelar</button>
        </div>
      )}
    </div>
  );
}

function Detail({ a, onComplete, onCancel }: { a: Appointment; onComplete: () => void; onCancel: () => void }) {
  const start = formatTime(new Date(a.date));
  const k = statusKind(a.status);
  return (
    <>
      <div className="flex flex-col gap-1">
        <StatusTag status={a.status} />
        <p className="text-xl font-medium text-tinta">{who(a)}</p>
        {whoEmail(a) && <p className="flex items-center gap-1.5 text-[13px] text-suave"><Mail className="h-4 w-4" strokeWidth={1.5} /> {whoEmail(a)}</p>}
      </div>
      <dl className="flex flex-col gap-3">
        {[['Serviço', a.service.name], ['Horário', `${start} às ${addMinutes(start, a.service.durationMin)}`], ['Valor', formatPrice(a.service.price)], ['Observações', a.notes || 'Nenhuma']].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-suave">{label}</dt>
            <dd className="text-[15px] font-medium text-tinta">{value}</dd>
          </div>
        ))}
      </dl>
      {k === 'scheduled' && (
        <div className="mt-auto flex flex-col gap-2 pt-4">
          <button onClick={onComplete} className="btn-tinta h-11 text-sm"><Check className="h-4 w-4" strokeWidth={1.5} /> Marcar como concluído</button>
          <button onClick={onCancel} className="btn-secundario h-11 text-sm">Cancelar agendamento</button>
        </div>
      )}
    </>
  );
}
