import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { formatPrice, formatTime } from '../../lib/format';
import { statusKind } from '../../lib/status';
import { useToast } from '../../hooks/useToast';
import { Toast } from '../Toast';
import { LoadingSpinner } from '../LoadingSpinner';
import { PanelHeader } from '../../pages/Admin';

interface Appointment {
  id: string;
  date: string;
  status: string;
  serviceId: string;
  clientName?: string | null;
  clientEmail?: string | null;
  customer?: { name: string; email: string } | null;
  service: { name: string; price: number };
}

const who = (a: Appointment) => a.customer?.name || a.clientName || 'Cliente';
const key = (a: Appointment) => (a.customer?.email || a.clientEmail || a.id).toLowerCase();

export function Analytics() {
  const { toast, showToast, hideToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [predicting, setPredicting] = useState(false);

  useEffect(() => {
    apiFetch('/appointments')
      .then(setAppointments)
      .catch(() => showToast('Não foi possível carregar as análises', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const notCancelled = appointments.filter((a) => statusKind(a.status) !== 'cancelled');
    const completed = appointments.filter((a) => statusKind(a.status) === 'completed').length;
    const byService = new Map<string, number>();
    notCancelled.forEach((a) => byService.set(a.service.name, (byService.get(a.service.name) ?? 0) + 1));
    const ranking = [...byService.entries()].sort((a, b) => b[1] - a[1]);
    const next = appointments
      .filter((a) => statusKind(a.status) === 'scheduled' && new Date(a.date) >= new Date())
      .sort((a, b) => +new Date(a.date) - +new Date(b.date))[0];
    return {
      total: appointments.length,
      revenue: notCancelled.reduce((sum, a) => sum + (Number(a.service?.price) || 0), 0),
      completed,
      completedPct: appointments.length ? Math.round((completed / appointments.length) * 100) : 0,
      ranking,
      next,
    };
  }, [appointments]);

  // Previsão para o próximo agendamento, com o histórico real desse cliente
  const predict = async () => {
    if (!stats.next) return;
    setPredicting(true);
    const past = appointments.filter((a) => key(a) === key(stats.next!) && new Date(a.date) < new Date());
    try {
      const res = await apiFetch('/predict', {
        method: 'POST',
        body: JSON.stringify({
          date: stats.next.date,
          serviceId: stats.next.serviceId,
          customerHistory: { missed: past.filter((a) => statusKind(a.status) === 'no_show').length, total: past.length },
        }),
      });
      if (res.noShowProbability !== undefined) setPrediction(res.noShowProbability);
    } catch { showToast('Não foi possível gerar a previsão', 'error'); }
    setPredicting(false);
  };

  if (loading) return <LoadingSpinner />;

  const top = stats.ranking[0]?.[1] ?? 1;
  const risk = prediction === null ? '' : prediction >= 0.5 ? 'Risco alto' : prediction >= 0.25 ? 'Risco médio' : 'Risco baixo';

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
      <PanelHeader title="Análises" subtitle="Todos os agendamentos desde o cadastro" />

      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-3">
        <div className="cartao col-span-2 rounded-[14px] px-4 py-3.5 sm:px-5 sm:py-4 lg:order-2 lg:col-span-1">
          <p className="text-[13px] text-secundario">Receita estimada</p>
          <p className="mt-1 text-[28px] font-medium leading-8 text-tinta">{formatPrice(stats.revenue)}</p>
          <p className="mt-0.5 text-xs text-suave sm:text-[13px]">soma dos agendamentos não cancelados</p>
        </div>
        <div className="cartao rounded-[14px] px-4 py-3 sm:px-5 sm:py-4 lg:order-1">
          <p className="text-[13px] text-secundario">Agendamentos</p>
          <p className="mt-1 text-[22px] font-medium leading-7 text-tinta sm:text-[28px] sm:leading-8">{stats.total}</p>
        </div>
        <div className="cartao rounded-[14px] px-4 py-3 sm:px-5 sm:py-4 lg:order-3">
          <p className="text-[13px] text-secundario">Concluídos</p>
          <p className="mt-1 text-[22px] font-medium leading-7 text-tinta sm:text-[28px] sm:leading-8">{stats.completed}</p>
          <p className="mt-0.5 text-xs text-suave sm:text-[13px]">{stats.completedPct}% do total</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:mt-6 lg:grid-cols-[1fr_380px] lg:gap-6">
        <div className="cartao rounded-[14px] p-4 sm:p-6">
          <p className="text-[15px] font-medium text-tinta sm:text-[17px]">Agendamentos por serviço</p>
          {stats.ranking.length === 0 && <p className="mt-4 text-sm text-secundario">Ainda não há agendamentos.</p>}
          <ul className="mt-4 flex flex-col gap-3.5">
            {stats.ranking.map(([name, count], i) => (
              <li key={name} className={i >= 4 ? 'hidden sm:block' : ''}>
                <div className="flex justify-between text-[13px] font-medium sm:text-sm">
                  <span className="text-tinta">{name}</span><span className="text-secundario">{count}</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-elevada">
                  <div className={`h-1.5 rounded-full ${i === 0 ? 'bg-acento' : 'bg-suave'}`} style={{ width: `${Math.max(4, (count / top) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-4 rounded-[14px] bg-elevada p-4 sm:cartao sm:p-6">
          <p className="hidden text-[17px] font-medium text-tinta sm:block">Previsão de faltas</p>
          <p className="hidden text-sm leading-[22px] text-secundario sm:block">Estima a chance de um cliente não comparecer, com base no histórico de agendamentos dele.</p>
          {stats.next ? (
            <>
              <div className="flex flex-col gap-1 sm:rounded-xl sm:bg-elevada sm:px-4 sm:py-3.5">
                <p className="text-xs text-suave sm:text-[13px]">
                  <span className="sm:hidden">Previsão de faltas · </span>Próximo agendamento · {who(stats.next)}, {formatTime(new Date(stats.next.date))}
                </p>
                {prediction === null ? (
                  <p className="text-sm text-secundario">Gere a previsão para ver a chance de falta.</p>
                ) : (
                  <>
                    <p className="text-lg font-medium text-tinta sm:text-xl">{Math.round(prediction * 100)}% de chance de falta</p>
                    <p className="text-[13px] text-secundario">{risk}</p>
                  </>
                )}
              </div>
              <button onClick={predict} disabled={predicting} className="btn-secundario h-10 w-fit px-4 text-sm">
                {predicting ? 'Calculando…' : prediction === null ? 'Gerar previsão' : 'Gerar nova previsão'}
              </button>
            </>
          ) : (
            <p className="text-sm text-secundario">Sem agendamentos futuros para prever.</p>
          )}
        </div>
      </div>
    </div>
  );
}
