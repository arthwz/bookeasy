import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, ChevronDown, Clock, MapPin, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { fetchAvailability, Slot } from '../lib/availability';
import { addDays, formatLongDay, formatPrice, isoDate, WEEKDAYS_SHORT } from '../lib/format';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PenCircle } from '../components/Brand';

interface Business {
  id: string;
  name: string;
  address?: string | null;
}

interface Service {
  id: string;
  name: string;
  description: string | null;
  durationMin: number;
  price: number;
  businessId: string;
  business: Business;
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const bookingLink = (id: string, date?: string, time?: string) =>
  `/booking/${id}${date && time ? `?data=${date}&hora=${time}` : ''}`;

export function Home() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState('all');
  const [slotsToday, setSlotsToday] = useState<Record<string, Slot[]>>({});

  useEffect(() => {
    (async () => {
      try {
        const data = (await apiFetch('/services')) as Service[];
        setServices(data);
        // Horários livres de hoje de cada serviço, para os cards
        const entries = await Promise.all(
          data.map(async (s) => [s.id, await fetchAvailability(s.id).catch(() => [])] as const),
        );
        setSlotsToday(Object.fromEntries(entries));
      } catch (error) {
        console.error('Erro ao buscar serviços:', error);
      }
      setLoading(false);
    })();
  }, []);

  const businesses = useMemo(() => {
    const map = new Map<string, Business>();
    services.forEach((s) => s.business && map.set(s.business.id, s.business));
    return [...map.values()];
  }, [services]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return services.filter(
      (s) =>
        (selectedBusiness === 'all' || s.businessId === selectedBusiness) &&
        (!q || normalize(`${s.name} ${s.description ?? ''}`).includes(q)),
    );
  }, [services, query, selectedBusiness]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen">
      <Hero
        featured={services[0]}
        businesses={businesses}
        query={query}
        onQuery={setQuery}
        selectedBusiness={selectedBusiness}
        onBusiness={setSelectedBusiness}
      />
      <ServicesSection
        services={filtered}
        total={services.length}
        businesses={businesses}
        selectedBusiness={selectedBusiness}
        onBusiness={setSelectedBusiness}
        slotsToday={slotsToday}
        hasFilter={!!query.trim() || selectedBusiness !== 'all'}
        onClear={() => { setQuery(''); setSelectedBusiness('all'); }}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- Topo */

interface HeroProps {
  featured?: Service;
  businesses: Business[];
  query: string;
  onQuery: (v: string) => void;
  selectedBusiness: string;
  onBusiness: (v: string) => void;
}

function Hero({ featured, businesses, query, onQuery, selectedBusiness, onBusiness }: HeroProps) {
  const goToServices = (e: React.FormEvent) => {
    e.preventDefault();
    document.getElementById('servicos')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="bg-salvia">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 pb-12 pt-[88px] sm:px-8 sm:pb-20 sm:pt-[128px] lg:min-h-[900px] lg:grid-cols-2 lg:gap-20 lg:px-[120px] lg:pb-[72px] lg:pt-[72px]">
        <div className="flex flex-col gap-6 lg:gap-10">
          <div className="flex flex-col gap-3 lg:gap-5">
            <h1 className="font-display text-[40px] font-normal leading-[44px] tracking-[-0.02em] text-tinta lg:max-w-[560px] lg:text-[64px] lg:leading-[68px] lg:tracking-[-0.03em]">
              Escolha o serviço, veja o horário livre e agende
            </h1>
            <p className="max-w-[460px] text-base leading-6 text-secundario lg:text-lg lg:leading-7">
              Cada negócio mostra seus serviços, preços e duração. Você escolhe o horário que cabe no seu dia e confirma na hora.
            </p>
          </div>

          <form
            onSubmit={goToServices}
            className="flex flex-col rounded-[14px] bg-cartao p-1.5 shadow-flutuante sm:flex-row sm:items-center sm:gap-3 sm:pl-5"
            role="search"
          >
            <label className="flex h-14 flex-1 items-center gap-3 border-b border-linha px-3 sm:h-auto sm:border-0 sm:px-0">
              <Search className="h-[18px] w-[18px] shrink-0 text-suave" strokeWidth={1.5} />
              <span className="flex flex-1 flex-col">
                <span className="text-xs font-medium leading-4 text-secundario">Serviço</span>
                <input
                  value={query}
                  onChange={(e) => onQuery(e.target.value)}
                  placeholder="Buscar serviço"
                  className="bg-transparent text-[15px] leading-5 text-tinta placeholder:text-suave focus:outline-none"
                />
              </span>
            </label>
            <span className="hidden h-8 w-px bg-linha sm:block" />
            <label className="relative flex h-14 items-center gap-3 px-3 sm:h-auto sm:w-48 sm:px-0">
              <Briefcase className="h-[18px] w-[18px] shrink-0 text-suave" strokeWidth={1.5} />
              <span className="flex flex-1 flex-col">
                <span className="text-xs font-medium leading-4 text-secundario">Negócio</span>
                <select
                  value={selectedBusiness}
                  onChange={(e) => onBusiness(e.target.value)}
                  className="appearance-none bg-transparent pr-6 text-[15px] leading-5 text-tinta focus:outline-none"
                >
                  <option value="all">Todos</option>
                  {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </span>
              <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-suave sm:right-2" strokeWidth={1.5} />
            </label>
            <button type="submit" className="btn-acento rounded-lg">Buscar</button>
          </form>
        </div>

        {featured && <AgendaPreview service={featured} />}
      </div>
    </section>
  );
}

/** A agenda do dia de um serviço real: o "momento" da página. */
function AgendaPreview({ service }: { service: Service }) {
  const navigate = useNavigate();
  const [day, setDay] = useState<Date>(() => new Date());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      // Hoje; se não sobrar horário livre, amanhã.
      for (const offset of [0, 1]) {
        const d = addDays(new Date(), offset);
        const s = await fetchAvailability(service.id, isoDate(d)).catch(() => []);
        if (!alive) return;
        if (s.some((x) => x.available) || offset === 1) {
          setDay(d);
          setSlots(s);
          setSelected(s.find((x) => x.available)?.time ?? null);
          return;
        }
      }
    })();
    return () => { alive = false; };
  }, [service.id]);

  const firstFree = Math.max(0, slots.findIndex((s) => s.available));
  const windowSlots = slots.slice(Math.max(0, firstFree - 1), Math.max(0, firstFree - 1) + 5);
  const freeChips = slots.filter((s) => s.available).slice(0, 3);
  const week = Array.from({ length: 5 }, (_, i) => addDays(day, i));
  const dayISO = isoDate(day);
  const dayName = formatLongDay(day).split(',')[0].toLowerCase();

  return (
    <div className="rounded-[20px] bg-cartao p-5 shadow-flutuante sm:p-6 lg:ml-auto lg:w-full lg:max-w-[560px]">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium leading-5 text-secundario">{service.business?.name}</p>
          <p className="font-display text-2xl leading-8 text-tinta sm:text-[28px]">{service.name}</p>
        </div>
        <div className="text-right">
          <p className="text-base font-semibold leading-6 text-tinta sm:text-lg">{formatPrice(service.price)}</p>
          <p className="inline-flex items-center gap-1.5 text-[13px] text-suave">
            <Clock className="h-4 w-4" strokeWidth={1.5} /> {service.durationMin} min
          </p>
        </div>
      </div>

      {/* Semana: só no computador */}
      <div className="mt-5 hidden grid-cols-5 gap-2 sm:grid">
        {week.map((d, i) => (
          <div key={i} className={`flex flex-col items-center rounded-[10px] py-2 ${i === 0 ? 'border border-linha-forte bg-elevada' : ''}`}>
            <span className={`text-xs font-medium ${i === 0 ? 'text-secundario' : 'text-suave'}`}>{WEEKDAYS_SHORT[d.getDay()]}</span>
            <span className={`text-base ${i === 0 ? 'font-semibold text-tinta' : 'font-medium text-secundario'}`}>{d.getDate()}</span>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[13px] font-medium leading-5 text-secundario sm:mt-5">{formatLongDay(day)}</p>

      {/* Lista de horários: computador */}
      <ul className="mt-2 hidden sm:block">
        {windowSlots.map((s) => {
          const mine = s.time === selected;
          return (
            <li key={s.time} className="border-t border-linha">
              <button
                type="button"
                disabled={!s.available}
                onClick={() => setSelected(s.time)}
                className="flex h-11 w-full items-center gap-6 px-1 text-left disabled:cursor-default"
              >
                <span className={`relative w-12 text-[15px] ${mine ? 'font-semibold text-tinta' : s.available ? 'font-medium text-tinta' : 'font-medium text-suave'}`}>
                  {s.time}
                  {mine && <PenCircle className="-left-4 -top-3 h-[44px] w-[80px]" />}
                </span>
                <span className={`text-sm ${mine ? 'font-medium text-tinta' : s.available ? 'text-livre' : 'text-suave'}`}>
                  {mine ? 'Seu horário' : s.available ? 'Livre' : 'Ocupado'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Horários em linha: celular */}
      <div className="mt-2 grid grid-cols-3 gap-2 sm:hidden">
        {freeChips.map((s) => {
          const mine = s.time === selected;
          return (
            <button
              key={s.time}
              type="button"
              onClick={() => setSelected(s.time)}
              className={`relative h-11 rounded-lg border text-[15px] text-tinta ${mine ? 'border-linha-forte bg-elevada font-semibold' : 'border-linha bg-pagina font-medium'}`}
            >
              {s.time}
              {mine && <PenCircle className="left-1/2 top-0.5 h-[38px] w-[76px] -translate-x-1/2" />}
            </button>
          );
        })}
      </div>

      {selected ? (
        <button
          type="button"
          onClick={() => navigate(bookingLink(service.id, dayISO, selected))}
          className="btn-tinta mt-5 w-full"
        >
          Confirmar {dayName}, {selected}
        </button>
      ) : (
        <Link to={bookingLink(service.id)} className="btn-tinta mt-5 w-full">Ver agenda completa</Link>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Serviços */

interface ServicesSectionProps {
  services: Service[];
  total: number;
  businesses: Business[];
  selectedBusiness: string;
  onBusiness: (v: string) => void;
  slotsToday: Record<string, Slot[]>;
  hasFilter: boolean;
  onClear: () => void;
}

function ServicesSection({ services, total, businesses, selectedBusiness, onBusiness, slotsToday, hasFilter, onClear }: ServicesSectionProps) {
  const [showAll, setShowAll] = useState(false);
  const tabs = [{ id: 'all', name: 'Todos' }, ...businesses];
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const hiddenOnMobile = Math.max(0, services.length - 3);

  return (
    <section id="servicos" className="mx-auto max-w-[1440px] px-5 pb-16 pt-12 sm:px-8 lg:px-[120px] lg:pb-32 lg:pt-24">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-[28px] font-normal leading-8 text-tinta lg:text-[40px] lg:leading-[44px]">Serviços disponíveis</h2>
          <p className="mt-1 text-sm text-suave lg:mt-2 lg:text-[15px]">
            {plural(total, 'serviço', 'serviços')} · {plural(businesses.length, 'negócio', 'negócios')}
          </p>
        </div>

        {businesses.length > 0 && (
          <div role="tablist" aria-label="Filtrar por negócio" className="flex gap-1 overflow-x-auto rounded-xl bg-elevada p-1">
            {tabs.map((t) => {
              const active = selectedBusiness === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => onBusiness(t.id)}
                  className={`h-8 flex-1 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition-colors duration-150 sm:flex-none ${active ? 'bg-cartao text-tinta shadow-leve' : 'text-secundario hover:text-tinta'}`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {services.length === 0 ? (
        <div className="cartao mt-8 flex flex-col items-center px-6 py-16 text-center">
          <p className="text-[17px] font-medium text-tinta">{hasFilter ? 'Nenhum serviço encontrado' : 'Ainda não há serviços cadastrados'}</p>
          <p className="mt-1 text-sm text-secundario">{hasFilter ? 'Tente outro nome ou veja todos os negócios.' : 'Novos serviços aparecem aqui assim que um negócio se cadastra.'}</p>
          {hasFilter && <button onClick={onClear} className="btn-secundario mt-6">Limpar busca</button>}
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3 lg:gap-6">
            {services.map((s, i) => (
              <ServiceCard key={s.id} service={s} slots={slotsToday[s.id]} className={!showAll && i >= 3 ? 'hidden sm:flex' : 'flex'} />
            ))}
          </div>
          {!showAll && hiddenOnMobile > 0 && (
            <button onClick={() => setShowAll(true)} className="btn-secundario mt-4 w-full sm:hidden">
              Ver mais {plural(hiddenOnMobile, 'serviço', 'serviços')}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function ServiceCard({ service, slots, className }: { service: Service; slots?: Slot[]; className: string }) {
  const today = isoDate(new Date());
  const free = (slots ?? []).filter((s) => s.available).slice(0, 3);

  return (
    <article className={`cartao flex-col gap-4 p-6 ${className}`}>
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-1.5 truncate text-[13px] leading-5">
          <MapPin className="h-4 w-4 shrink-0 text-suave" strokeWidth={1.5} />
          <span className="font-medium text-secundario">{service.business?.name}</span>
          {service.business?.address && <span className="truncate text-suave">· {service.business.address}</span>}
        </p>
        <h3 className="text-xl font-medium leading-7 text-tinta">{service.name}</h3>
        <p className="line-clamp-2 min-h-10 text-sm leading-5 text-secundario">{service.description || 'Sem descrição'}</p>
      </div>

      <div className="flex items-center justify-between border-b border-linha pb-4">
        <span className="inline-flex items-center gap-1.5 text-sm text-suave">
          <Clock className="h-4 w-4" strokeWidth={1.5} /> {service.durationMin} min
        </span>
        <span className="text-lg font-semibold text-tinta">{formatPrice(service.price)}</span>
      </div>

      <div>
        <p className="text-[13px] font-medium text-livre">Livres hoje</p>
        {slots === undefined ? (
          <div className="mt-2.5 grid grid-cols-3 gap-2" aria-hidden="true">
            {[0, 1, 2].map((i) => <span key={i} className="h-9 rounded-lg bg-elevada" />)}
          </div>
        ) : free.length ? (
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {free.map((s) => (
              <Link
                key={s.time}
                to={bookingLink(service.id, today, s.time)}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-linha-forte bg-pagina text-sm font-medium text-tinta transition-colors duration-150 hover:bg-elevada"
              >
                {s.time}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-2.5 text-sm text-suave">Sem horários livres hoje</p>
        )}
      </div>

      <Link to={bookingLink(service.id)} className="inline-flex items-center gap-1.5 text-sm font-medium text-tinta hover:underline">
        Ver agenda completa <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
      </Link>
    </article>
  );
}
