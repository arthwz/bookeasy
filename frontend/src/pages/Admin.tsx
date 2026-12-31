import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Calendar, LogOut, Scissors, Store, type LucideIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Logo } from '../components/Brand';
import { BusinessManagement } from '../components/admin/BusinessManagement';
import { ServiceManagement } from '../components/admin/ServiceManagement';
import { AppointmentManagement } from '../components/admin/AppointmentManagement';
import { Analytics } from '../components/admin/Analytics';

type Tab = 'agenda' | 'services' | 'business' | 'analytics';

const TABS: { id: Tab; label: string; short: string; icon: LucideIcon }[] = [
  { id: 'agenda', label: 'Agenda', short: 'Agenda', icon: Calendar },
  { id: 'services', label: 'Serviços', short: 'Serviços', icon: Scissors },
  { id: 'business', label: 'Meu negócio', short: 'Negócio', icon: Store },
  { id: 'analytics', label: 'Análises', short: 'Análises', icon: BarChart3 },
];

/** Painel do negócio: barra lateral no computador; barra no topo e abas fixas no rodapé no celular. */
export function Admin() {
  const [tab, setTab] = useState<Tab>('agenda');
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const out = () => { signOut(); navigate('/login'); };

  return (
    <div className="min-h-screen lg:flex">
      {/* Barra lateral: computador */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 border-r border-linha px-4 py-5 lg:flex">
        <div className="pl-2"><Logo /></div>
        <div className="rounded-[10px] border border-linha bg-cartao px-3 py-2.5">
          <p className="truncate text-sm font-medium text-tinta">{user?.name}</p>
          <p className="text-[13px] text-suave">Painel do negócio</p>
        </div>
        <nav className="flex flex-col gap-0.5" aria-label="Painel">
          {TABS.map(({ id, label, icon: Icon }) => {
            const on = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-current={on ? 'page' : undefined}
                className={`flex h-9 items-center gap-2.5 rounded-lg border px-2.5 text-sm font-medium transition-colors duration-150 ${on ? 'border-linha-forte bg-elevada text-tinta' : 'border-transparent text-secundario hover:bg-elevada/60 hover:text-tinta'}`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} /> {label}
              </button>
            );
          })}
        </nav>
        <button onClick={out} className="mt-auto flex h-9 items-center gap-2.5 px-2.5 text-sm font-medium text-suave transition-colors duration-150 hover:text-tinta">
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.5} /> Sair
        </button>
      </aside>

      {/* Topo: celular e tablet */}
      <header className="flex h-14 items-center justify-between px-5 lg:hidden">
        <div className="flex items-center gap-2.5">
          <Logo size="sm" />
        </div>
        <button onClick={out} aria-label="Sair" className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-linha-forte bg-cartao text-secundario">
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </button>
      </header>

      <main className="min-w-0 flex-1 px-5 pb-28 pt-2 sm:px-8 lg:px-8 lg:pb-8 lg:pt-7">
        <div className="mx-auto max-w-[1180px]">
          {tab === 'agenda' && <AppointmentManagement />}
          {tab === 'services' && <ServiceManagement />}
          {tab === 'business' && <BusinessManagement />}
          {tab === 'analytics' && <Analytics />}
        </div>
      </main>

      {/* Abas fixas: celular e tablet */}
      <nav aria-label="Painel" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-linha bg-cartao px-2 pb-6 pt-2 lg:hidden">
        {TABS.map(({ id, short, icon: Icon }) => {
          const on = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={on ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-1 border-t-2 pb-1 pt-1.5 text-xs font-medium ${on ? 'border-tinta text-tinta' : 'border-transparent text-suave'}`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.5} /> {short}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/** Cabeçalho comum das abas do painel */
export function PanelHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-4 lg:mb-6">
      <div>
        <h1 className="text-2xl font-medium leading-8 text-tinta lg:text-[28px] lg:leading-9">{title}</h1>
        {subtitle && <p className="text-[13px] text-suave lg:text-sm">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
