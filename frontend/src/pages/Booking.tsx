import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { fetchAvailability, Slot } from '../lib/availability';
import { addDays, addMinutes, formatLongDay, formatPrice, isoDate, MONTHS, parseISODate, WEEKDAYS_SHORT } from '../lib/format';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Toast } from '../components/Toast';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PenCircle } from '../components/Brand';

interface Service {
  id: string;
  name: string;
  description: string | null;
  durationMin: number;
  price: number;
  businessId: string;
  business: { id: string; name: string; address?: string | null };
}

export interface ConfirmationState {
  serviceName: string;
  businessName: string;
  businessAddress?: string | null;
  durationMin: number;
  price: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  clientName: string;
  clientEmail: string;
}

const MAX_DAYS_AHEAD = 90;

export function Booking() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();

  const today = useMemo(() => parseISODate(isoDate(new Date())), []);
  const initialDate = params.get('data') && parseISODate(params.get('data')!) >= today ? parseISODate(params.get('data')!) : today;

  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [weekStart, setWeekStart] = useState<Date>(initialDate);
  const [date, setDate] = useState<Date>(initialDate);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [time, setTime] = useState<string>(params.get('hora') ?? '');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (user) { setName(user.name); setEmail(user.email); }
  }, [user]);

  useEffect(() => {
    if (!serviceId) return;
    apiFetch(`/services/${serviceId}`)
      .then((data) => setService(data as Service))
      .catch(() => { showToast('Serviço não encontrado', 'error'); navigate('/'); })
      .finally(() => setLoading(false));
  }, [serviceId]);

  const loadSlots = async (d: Date, keepTime?: string) => {
    if (!serviceId) return;
    setSlots(null);
    const s = await fetchAvailability(serviceId, isoDate(d)).catch(() => []);
    setSlots(s);
    // Mantém o horário só se ele ainda estiver livre neste dia
    setTime((t) => {
      const wanted = keepTime ?? t;
      return s.some((x) => x.time === wanted && x.available) ? wanted : '';
    });
  };

  useEffect(() => { loadSlots(date, params.get('hora') ?? undefined); }, [serviceId, date]);

  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const canGoBack = weekStart > today;
  const canGoForward = addDays(weekStart, 7) <= addDays(today, MAX_DAYS_AHEAD);
  const monthLabel = `${MONTHS[date.getMonth()][0].toUpperCase()}${MONTHS[date.getMonth()].slice(1)} ${date.getFullYear()}`;

  const moveWeek = (dir: 1 | -1) => {
    const next = addDays(weekStart, dir * 7);
    const start = next < today ? today : next;
    setWeekStart(start);
    setDate(start);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!service) return;
    if (!time) { showToast('Escolha um horário livre', 'error'); return; }
    if (!name.trim() || !email.trim()) { showToast('Preencha nome e e-mail', 'error'); return; }

    setSubmitting(true);
    const day = isoDate(date);
    try {
      await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          businessId: service.businessId,
          serviceId: service.id,
          clientName: name.trim(),
          clientEmail: email.trim(),
          date: `${day}T${time}:00`,
          notes: notes.trim() || undefined,
        }),
      });
      const state: ConfirmationState = {
        serviceName: service.name,
        businessName: service.business.name,
        businessAddress: service.business.address,
        durationMin: service.durationMin,
        price: service.price,
        date: day,
        time,
        clientName: name.trim(),
        clientEmail: email.trim(),
      };
      navigate('/confirmacao', { state });
    } catch (error: any) {
      const taken = error?.status === 409;
      showToast(taken ? 'Esse horário acabou de ser reservado. Escolha outro.' : 'Não foi possível agendar agora. Tente de novo.', 'error');
      if (taken) loadSlots(date);
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!service) return null;

  const endTime = time ? addMinutes(time, service.durationMin) : '';

  return (
    <div className="min-h-screen pb-44 lg:pb-24">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 pt-4 sm:px-8 lg:grid-cols-[1fr_400px] lg:px-[120px] lg:pt-10">
        <form id="agendamento" onSubmit={handleSubmit} className="flex flex-col gap-8 lg:gap-10">
          {/* Serviço */}
          <div className="flex flex-col gap-2.5 lg:gap-3">
            <Link to="/" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-secundario hover:text-tinta">
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} /> Serviços
            </Link>
            <p className="flex items-center gap-1.5 text-[13px] lg:text-sm">
              <MapPin className="h-4 w-4 text-suave" strokeWidth={1.5} />
              <span className="font-medium text-secundario">{service.business.name}</span>
              {service.business.address && <span className="text-suave">· {service.business.address}</span>}
            </p>
            <h1 className="font-display text-4xl font-normal leading-10 tracking-[-0.02em] text-tinta lg:text-5xl lg:leading-[52px]">{service.name}</h1>
            <p className="flex items-center gap-4 text-[15px]">
              <span className="inline-flex items-center gap-1.5 text-secundario"><Clock className="h-4 w-4 text-suave" strokeWidth={1.5} /> {service.durationMin} min</span>
              <span className="font-semibold text-tinta">{formatPrice(service.price)}</span>
            </p>
            {service.description && <p className="text-[15px] leading-6 text-secundario">{service.description}</p>}
          </div>

          {/* Dia */}
          <section className="border-t border-linha pt-6 lg:pt-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-tinta lg:text-[17px]">Escolha o dia</h2>
              <div className="flex items-center gap-2 text-sm font-medium text-secundario">
                <button type="button" onClick={() => moveWeek(-1)} disabled={!canGoBack} aria-label="Semana anterior" className="rounded-md p-1 text-tinta disabled:text-linha-forte">
                  <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.5} />
                </button>
                <span className="min-w-[110px] text-center">{monthLabel}</span>
                <button type="button" onClick={() => moveWeek(1)} disabled={!canGoForward} aria-label="Próxima semana" className="rounded-md p-1 text-tinta disabled:text-linha-forte">
                  <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.5} />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 lg:gap-2">
              {week.map((d) => {
                const active = isoDate(d) === isoDate(date);
                return (
                  <button
                    key={isoDate(d)}
                    type="button"
                    onClick={() => setDate(d)}
                    aria-pressed={active}
                    className={`flex flex-col items-center rounded-[10px] border py-2 transition-colors duration-150 lg:py-2.5 ${active ? 'border-linha-forte bg-elevada' : 'border-linha bg-cartao hover:bg-elevada'}`}
                  >
                    <span className={`text-[11px] font-medium lg:text-xs ${active ? 'text-secundario' : 'text-suave'}`}>{WEEKDAYS_SHORT[d.getDay()]}</span>
                    <span className={`text-base lg:text-[17px] ${active ? 'font-semibold text-tinta' : 'font-medium text-secundario'}`}>{d.getDate()}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Horário */}
          <section className="border-t border-linha pt-6 lg:pt-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-tinta lg:text-[17px]">Escolha o horário</h2>
              <span className="text-[13px] text-suave lg:text-sm">{formatLongDay(date)}</span>
            </div>
            {slots === null ? (
              <div className="grid grid-cols-4 gap-2 lg:grid-cols-6" aria-hidden="true">
                {Array.from({ length: 12 }).map((_, i) => <span key={i} className="h-11 rounded-lg bg-elevada" />)}
              </div>
            ) : slots.some((s) => s.available) ? (
              <>
                <div className="grid grid-cols-4 gap-2 lg:grid-cols-6">
                  {slots.map((s) => {
                    const mine = s.time === time;
                    return (
                      <button
                        key={s.time}
                        type="button"
                        disabled={!s.available}
                        onClick={() => setTime(s.time)}
                        aria-pressed={mine}
                        className={`relative h-11 rounded-lg border text-[15px] transition-colors duration-150 ${
                          mine ? 'border-linha-forte bg-elevada font-semibold text-tinta'
                          : s.available ? 'border-linha bg-cartao font-medium text-tinta hover:bg-elevada'
                          : 'cursor-not-allowed border-linha font-medium text-suave line-through'
                        }`}
                      >
                        {s.time}
                        {mine && <PenCircle className="left-1/2 top-0.5 h-10 w-[78px] -translate-x-1/2" />}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-[13px] text-suave">Riscado: horário já reservado</p>
              </>
            ) : (
              <p className="rounded-xl bg-elevada px-4 py-3 text-sm text-secundario">Não há horários livres neste dia. Escolha outro dia.</p>
            )}
          </section>

          {/* Dados */}
          <section className="border-t border-linha pt-6 lg:pt-8">
            <h2 className="mb-4 text-base font-semibold text-tinta lg:text-[17px]">Seus dados</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="rotulo">Nome completo</label>
                <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="campo" placeholder="João Silva" autoComplete="name" />
              </div>
              <div>
                <label htmlFor="email" className="rotulo">E-mail</label>
                <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="campo" placeholder="seu@email.com" autoComplete="email" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="notes" className="rotulo">Observações (opcional)</label>
                <textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="campo h-auto py-3" placeholder="Algo que o profissional precise saber" />
              </div>
            </div>
          </section>
        </form>

        {/* Resumo: computador */}
        <aside className="hidden lg:block">
          <div className="cartao sticky top-6 flex flex-col gap-5 rounded-[20px] p-6 shadow-cartao">
            <p className="text-[17px] font-semibold text-tinta">Resumo</p>
            <dl className="flex flex-col gap-3.5 text-[15px]">
              <SummaryRow label="Serviço" value={service.name} />
              <SummaryRow label="Dia" value={formatLongDay(date)} />
              <SummaryRow label="Horário" value={time ? `${time} às ${endTime}` : 'Escolha um horário'} muted={!time} />
              <SummaryRow label="Local" value={[service.business.name, service.business.address].filter(Boolean).join('\n')} />
            </dl>
            <div className="flex items-center justify-between border-t border-linha pt-5">
              <span className="text-[15px] font-medium text-tinta">Total</span>
              <span className="text-[22px] font-semibold text-tinta">{formatPrice(service.price)}</span>
            </div>
            <button type="submit" form="agendamento" disabled={submitting || !time} className="btn-acento w-full">
              {submitting ? 'Confirmando…' : 'Confirmar agendamento'}
            </button>
          </div>
        </aside>
      </div>

      {/* Barra fixa: celular e tablet */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-linha bg-cartao px-5 pb-7 pt-3 lg:hidden">
        <div className="shrink-0">
          <p className="text-[13px] font-medium text-secundario">
            {time ? `${WEEKDAYS_SHORT[date.getDay()]}, ${date.getDate()} · ${time}` : 'Escolha um horário'}
          </p>
          <p className="text-lg font-semibold text-tinta">{formatPrice(service.price)}</p>
        </div>
        <button type="submit" form="agendamento" disabled={submitting || !time} className="btn-acento flex-1">
          {submitting ? 'Confirmando…' : 'Confirmar agendamento'}
        </button>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="text-secundario">{label}</dt>
      <dd className={`whitespace-pre-line text-right font-medium ${muted ? 'text-suave' : 'text-tinta'}`}>{value}</dd>
    </div>
  );
}
