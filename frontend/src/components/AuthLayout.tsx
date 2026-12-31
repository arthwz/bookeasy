import { ReactNode } from 'react';
import { PenCircle } from './Brand';

/** Layout de Login e Cadastro: formulário à esquerda e, no computador, o painel de sálvia com uma agenda ilustrativa. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-salvia pt-14 sm:pt-[72px] lg:bg-none">
      <div className="mx-auto grid max-w-[1440px] gap-6 px-5 pb-12 pt-8 sm:px-8 lg:min-h-[calc(100vh-72px)] lg:grid-cols-2 lg:gap-0 lg:px-6 lg:pb-6 lg:pt-0">
        <div className="flex items-center justify-center">
          <div className="flex w-full max-w-[400px] flex-col gap-5">
            <div className="mb-1 flex flex-col gap-1.5 lg:gap-2">
              <h1 className="font-display text-4xl font-normal leading-10 tracking-[-0.02em] text-tinta lg:text-[40px] lg:leading-[44px]">{title}</h1>
              <p className="text-[15px] leading-[22px] text-secundario">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>

        <aside aria-hidden="true" className="hidden flex-col items-center justify-center gap-6 rounded-3xl bg-salvia lg:flex">
          <div className="w-[400px] rounded-[20px] bg-cartao p-6 shadow-flutuante">
            <p className="text-[13px] font-medium text-secundario">Hoje</p>
            <ul className="mt-2">
              {[['13:00', 'Ocupado'], ['14:00', 'Livre'], ['15:30', 'Seu horário'], ['17:00', 'Livre'], ['18:30', 'Ocupado']].map(([t, s]) => {
                const mine = s === 'Seu horário';
                return (
                  <li key={t} className="flex h-11 items-center gap-6 border-t border-linha px-1">
                    <span className={`relative w-12 text-[15px] ${mine ? 'font-semibold text-tinta' : s === 'Livre' ? 'font-medium text-tinta' : 'font-medium text-suave'}`}>
                      {t}
                      {mine && <PenCircle className="-left-4 -top-3 h-[44px] w-[80px]" />}
                    </span>
                    <span className={`text-sm ${mine ? 'font-medium text-tinta' : s === 'Livre' ? 'text-livre' : 'text-suave'}`}>{s}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="text-[15px] text-secundario">Escolha o serviço, veja o horário livre e agende</p>
        </aside>
      </div>
    </div>
  );
}

/** Seletor de tipo de conta usado nas duas telas */
export function AccountTypePicker({ value, onChange }: { value: 'customer' | 'admin'; onChange: (v: 'customer' | 'admin') => void }) {
  const options: ['customer' | 'admin', string, string][] = [
    ['customer', 'Cliente', 'Agendar serviços'],
    ['admin', 'Negócio', 'Gerenciar meu negócio'],
  ];
  return (
    <div>
      <span className="rotulo">Tipo de conta</span>
      <div role="radiogroup" aria-label="Tipo de conta" className="flex gap-1 rounded-xl bg-elevada p-1">
        {options.map(([v, label, hint]) => {
          const on = value === v;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(v)}
              className={`flex flex-1 flex-col items-start rounded-lg px-3.5 py-2 text-left transition-colors duration-150 ${on ? 'bg-cartao shadow-leve' : 'hover:bg-cartao/60'}`}
            >
              <span className={`text-sm font-medium ${on ? 'text-tinta' : 'text-secundario'}`}>{label}</span>
              <span className="text-xs text-suave sm:text-[13px]">{hint}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
