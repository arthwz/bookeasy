import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatPrice, formatTime, MONTHS_SHORT, WEEKDAYS_SHORT } from '../lib/format';
import { STATUS_DOT, STATUS_LABEL, statusKind } from '../lib/status';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Toast } from '../components/Toast';
import { LoadingSpinner } from '../components/LoadingSpinner';

interface Appointment {
  id: string;
  date: string; // ISO
  status: string;
  notes: string | null;
  service: { name: string; durationMin: number; price: number };
  business: { name: string; address?: string | null };
}

type Filter = 'upcoming' | 'past' | 'all';
const FILTERS: [Filter, string][] = [['upcoming', 'Próximos'], ['past', 'Passados'], ['all', 'Todos']];

export function MyAppointments() {
  const { user } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [confirming, setConfirming] = useState<string | null>(null);

  const load = async () => {
    try {
      setAppointments((await apiFetch('/my-appointments')) as Appointment[]);
    } catch (error: any) {
      showToast('Não foi possível carregar seus agendamentos. ' + (error?.message ?? ''), 'error');
    }
    setLoading(false);
  };

  useEffect(() => { if (user) load(); else setLoading(false); }, [user]);

  const cancel = async (id: string) => {
    try {
      await apiFetch(`/my-appointments/${id}/cancel`, { method: 'PUT' });
      showToast('Agendamento cancelado', 'success');
      setConfirming(null);
      load();
    } catch (error: any) {
      showToast('Não foi possível cancelar. ' + (error?.message ?? ''), 'error');
    }
  };

  const { list, next } = useMemo(() => {
    const now = new Date();
    const sorted = [...appointments].sort((a, b) => +new Date(a.date) - +new Date(b.date));
    const upcoming = sorted.filter((a) => new Date(a.date) >= now && statusKind(a.status) === 'scheduled');
    if (filter === 'upcoming') return { next: upcoming[0], list: upcoming.slice(1) };
    if (filter === 'past') return { next: undefined, list: sorted.filter((a) => new Date(a.date) < now || statusKind(a.status) !== 'scheduled').reverse() };
    return { next: undefined, list: sorted.reverse() };
  }, [appointments, filter]);

  if (loading) return <LoadingSpinner />;

  const marked = appointments.filter((a) => statusKind(a.status) === 'scheduled' && new Date(a.date) >= new Date()).length;
  const empty = !next && list.length === 0;

  return (
    <div className="min-h-screen pb-24">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

      <div className="mx-auto flex max-w-[800px] flex-col gap-5 px-5 pt-6 sm:gap-8 sm:px-8 sm:pt-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-[32px] font-normal leading-9 tracking-[-0.02em] text-tinta sm:text-[44px] sm:leading-[48px]">Meus agendamentos</h1>
            <p className="mt-1 text-sm text-suave sm:mt-2 sm:text-[15px]">
              {marked === 1 ? '1 horário marcado' : `${marked} horários marcados`}
            </p>
          </div>
          <div role="tablist" aria-label="Filtrar agendamentos" className="flex gap-1 rounded-xl bg-elevada p-1">
            {FILTERS.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={filter === id}
                onClick={() => setFilter(id)}
                className={`h-8 flex-1 rounded-lg px-3.5 text-sm font-medium transition-colors duration-150 sm:flex-none ${filter === id ? 'bg-cartao text-tinta shadow-leve' : 'text-secundario hover:text-tinta'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {empty && (
          <div className="cartao flex flex-col items-center px-6 py-14 text-center">
            <p className="text-[17px] font-medium text-tinta">
              {filter === 'upcoming' ? 'Você não tem horários marcados' : 'Nenhum agendamento por aqui'}
            </p>
            <p className="mt-1 text-sm text-secundario">Escolha um serviço e marque o próximo horário.</p>
            <Link to="/" className="btn-tinta mt-6">Ver serviços</Link>
          </div>
        )}

        {next && (
          <section className="flex flex-col gap-3">
            <p className="text-[13px] font-medium text-suave">Próximo</p>
            <NextCard a={next} confirming={confirming === next.id} onAsk={() => setConfirming(next.id)} onKeep={() => setConfirming(null)} onCancel={() => cancel(next.id)} />
          </section>
        )}

        {list.length > 0 && (
          <section className="flex flex-col gap-1">
            {filter === 'upcoming' && <p className="mb-2 text-[13px] font-medium text-suave">Depois</p>}
            <ul className="border-b border-linha">
              {list.map((a) => (
                <Row key={a.id} a={a} confirming={confirming === a.id} onAsk={() => setConfirming(a.id)} onKeep={() => setConfirming(null)} onCancel={() => cancel(a.id)} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

interface ItemProps { a: Appointment; confirming: boolean; onAsk: () => void; onKeep: () => void; onCancel: () => void }

function DayBlock({ d, big }: { d: Date; big?: boolean }) {
  return (
    <div className={`flex shrink-0 flex-col items-center rounded-xl bg-elevada py-2 ${big ? 'w-14 sm:w-16' : 'w-12 sm:w-14'}`}>
      <span className="text-xs font-medium text-secundario sm:text-[13px]">{WEEKDAYS_SHORT[d.getDay()]}</span>
      <span className={`font-semibold leading-7 text-tinta ${big ? 'text-[22px] sm:text-2xl' : 'text-lg sm:text-xl'}`}>{d.getDate()}</span>
      <span className="text-xs font-medium text-secundario sm:text-[13px]">{MONTHS_SHORT[d.getMonth()]}</span>
    </div>
  );
}

function Status({ status }: { status: string }) {
  const k = statusKind(status);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-secundario">
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[k]}`} />
      {STATUS_LABEL[k]}
    </span>
  );
}

function CancelControls({ confirming, onAsk, onKeep, onCancel, full }: Omit<ItemProps, 'a'> & { full?: boolean }) {
  if (!confirming) {
    return full
      ? <button onClick={onAsk} className="btn-secundario h-11 w-full sm:h-9 sm:w-auto sm:px-3.5 sm:text-sm">Cancelar</button>
      : <button onClick={onAsk} className="text-[13px] font-medium text-secundario underline-offset-2 hover:text-tinta hover:underline sm:text-sm">Cancelar</button>;
  }
  return (
    <div className={`flex items-center gap-2 ${full ? 'w-full sm:w-auto' : ''}`}>
      <button onClick={onKeep} className={`btn-secundario h-9 px-3.5 text-sm ${full ? 'flex-1 sm:flex-none' : ''}`}>Manter</button>
      <button onClick={onCancel} className={`btn h-9 bg-red-700 px-3.5 text-sm text-white hover:bg-red-800 ${full ? 'flex-1 sm:flex-none' : ''}`}>Cancelar horário</button>
    </div>
  );
}

function NextCard({ a, ...controls }: ItemProps) {
  const d = new Date(a.date);
  return (
    <article className="flex flex-col gap-4 rounded-[20px] border border-linha bg-cartao p-5 shadow-cartao sm:flex-row sm:items-center sm:gap-6 sm:p-7">
      <div className="flex items-center gap-4 sm:flex-1 sm:gap-6">
        <DayBlock d={d} big />
        <div className="flex flex-col gap-1">
          <p className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
            <span className="font-display text-[32px] leading-9 text-tinta sm:text-4xl sm:leading-10">{formatTime(d)}</span>
            <span className="text-[15px] font-medium text-tinta sm:text-base">{a.service.name} · {a.service.durationMin} min</span>
          </p>
          <p className="hidden items-center gap-1.5 text-sm text-secundario sm:flex">
            <MapPin className="h-4 w-4 text-suave" strokeWidth={1.5} />
            {[a.business.name, a.business.address].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
      <p className="flex items-center gap-1.5 text-[13px] text-secundario sm:hidden">
        <MapPin className="h-4 w-4 text-suave" strokeWidth={1.5} />
        {[a.business.name, a.business.address].filter(Boolean).join(' · ')}
      </p>
      <div className="flex items-center justify-between sm:flex-col sm:items-end sm:gap-3">
        <Status status={a.status} />
        <span className="text-base font-semibold text-tinta">{formatPrice(a.service.price)}</span>
      </div>
      <div className="sm:self-end"><CancelControls {...controls} full /></div>
    </article>
  );
}

function Row({ a, ...controls }: ItemProps) {
  const d = new Date(a.date);
  const k = statusKind(a.status);
  const canCancel = k === 'scheduled' && d >= new Date();
  return (
    <li className="flex items-center gap-4 border-t border-linha py-3.5 sm:gap-5 sm:px-1 sm:py-4">
      <DayBlock d={d} />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[15px] font-medium sm:text-base ${k === 'cancelled' ? 'text-suave line-through' : 'text-tinta'}`}>
          {formatTime(d)} · {a.service.name}
        </p>
        <p className="truncate text-[13px] text-suave sm:text-sm">{a.business.name} · {formatPrice(a.service.price)}</p>
        {canCancel && <div className="mt-1 sm:hidden"><CancelControls {...controls} /></div>}
      </div>
      <Status status={a.status} />
      {canCancel && <div className="hidden sm:block"><CancelControls {...controls} /></div>}
    </li>
  );
}
