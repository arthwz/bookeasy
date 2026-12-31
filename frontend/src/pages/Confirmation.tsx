import { Link, useLocation } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { addMinutes, formatPrice, MONTHS_SHORT, parseISODate, WEEKDAYS_SHORT } from '../lib/format';
import { PenCircle } from '../components/Brand';
import type { ConfirmationState } from './Booking';

/** Tela nova: mostrada depois de um agendamento feito com sucesso. */
export function Confirmation() {
  const { state } = useLocation() as { state: ConfirmationState | null };
  const { userType } = useAuth();

  return (
    <div className="min-h-screen bg-salvia">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-6 px-5 pb-16 pt-24 sm:gap-8 sm:pt-[136px]">
        <div className="flex flex-col items-center gap-2.5 text-center sm:gap-3">
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-secundario">
            <Check className="h-4 w-4" strokeWidth={1.5} /> Agendamento confirmado
          </p>
          <h1 className="font-display text-[32px] font-normal leading-9 tracking-[-0.02em] text-tinta sm:text-[44px] sm:leading-[48px]">
            Seu horário está marcado
          </h1>
        </div>

        {state ? <Receipt s={state} /> : (
          <p className="max-w-md text-center text-[15px] text-secundario">
            Os detalhes do agendamento ficam guardados em Meus agendamentos.
          </p>
        )}

        <div className="flex w-full max-w-[520px] flex-col gap-2.5 sm:w-auto sm:flex-row sm:gap-3">
          {userType === 'customer' && <Link to="/my-appointments" className="btn-tinta">Ver meus agendamentos</Link>}
          <Link to="/" className="btn-secundario">Agendar outro serviço</Link>
        </div>
      </div>
    </div>
  );
}

function Receipt({ s }: { s: ConfirmationState }) {
  const d = parseISODate(s.date);
  const rows: [string, string, string?][] = [
    ['Serviço', s.serviceName],
    ['Local', s.businessName, s.businessAddress ?? undefined],
    ['Cliente', s.clientName, s.clientEmail],
    ['Valor', formatPrice(s.price)],
  ];

  return (
    <div className="w-full max-w-[520px] rounded-[20px] bg-cartao shadow-flutuante">
      <div className="flex items-center gap-5 px-6 py-6 sm:gap-6 sm:px-8 sm:py-7">
        <div className="flex w-14 flex-col items-center rounded-xl bg-elevada py-2 sm:w-16 sm:py-2.5">
          <span className="text-xs font-medium text-secundario sm:text-[13px]">{WEEKDAYS_SHORT[d.getDay()]}</span>
          <span className="text-[22px] font-semibold leading-7 text-tinta sm:text-2xl">{d.getDate()}</span>
          <span className="text-xs font-medium text-secundario sm:text-[13px]">{MONTHS_SHORT[d.getMonth()]}</span>
        </div>
        <div className="flex flex-col gap-4 sm:gap-5">
          <span className="relative w-fit font-display text-[44px] leading-[48px] text-tinta sm:text-[56px] sm:leading-[60px]">
            {s.time}
            <PenCircle className="-left-9 -top-3.5 h-[78px] w-[188px] sm:-left-11 sm:-top-5 sm:h-24 sm:w-[226px]" />
          </span>
          <span className="text-sm text-secundario sm:text-[15px]">até {addMinutes(s.time, s.durationMin)} · {s.durationMin} min</span>
        </div>
      </div>
      <dl className="px-6 pb-2 sm:px-8">
        {rows.map(([k, v, sub]) => (
          <div key={k} className="flex justify-between gap-6 border-t border-linha py-3.5 sm:py-4">
            <dt className="text-sm text-secundario sm:text-[15px]">{k}</dt>
            <dd className="text-right">
              <span className={`block text-sm text-tinta sm:text-[15px] ${k === 'Valor' ? 'font-semibold' : 'font-medium'}`}>{v}</span>
              {sub && <span className="block text-[13px] text-suave sm:text-sm">{sub}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
