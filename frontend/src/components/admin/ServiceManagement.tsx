import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Toast } from '../Toast';
import { LoadingSpinner } from '../LoadingSpinner';
import { PanelHeader } from '../../pages/Admin';

interface Service {
  id: string;
  name: string;
  description: string | null;
  price: number;
  durationMin: number;
  businessId: string;
}

const DURATIONS: [string, string][] = [['15', '15 min'], ['30', '30 min'], ['45', '45 min'], ['60', '1 hora'], ['90', '1h 30min'], ['120', '2 horas']];

export function ServiceManagement() {
  const { user } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false); // celular: formulário em tela cheia
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', duration: '30' });

  const load = async () => {
    try {
      const data = (await apiFetch('/services')) as Service[];
      setServices(data.filter((s) => String(s.businessId) === String(user?.id)));
    } catch { showToast('Não foi possível carregar os serviços', 'error'); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/services', {
        method: 'POST',
        body: JSON.stringify({ name: form.name, description: form.description, price: Number(form.price.replace(',', '.')), durationMin: Number(form.duration) }),
      });
      showToast('Serviço criado', 'success');
      setForm({ name: '', description: '', price: '', duration: '30' });
      setFormOpen(false);
      load();
    } catch (error: any) { showToast(error.message || 'Não foi possível criar o serviço', 'error'); }
    setSaving(false);
  };

  const remove = async (id: string) => {
    try {
      await apiFetch(`/services/${id}`, { method: 'DELETE' });
      showToast('Serviço excluído', 'success');
      setServices((list) => list.filter((s) => s.id !== id));
    } catch { showToast('Não foi possível excluir. O serviço pode ter agendamentos.', 'error'); }
    setConfirmDelete(null);
  };

  if (loading) return <LoadingSpinner />;

  const formFields = (
    <form onSubmit={create} className="flex flex-col gap-4">
      <div>
        <label htmlFor="svc-name" className="rotulo">Nome do serviço</label>
        <input id="svc-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="campo" placeholder="Ex.: Corte infantil" />
      </div>
      <div>
        <label htmlFor="svc-desc" className="rotulo">Descrição (opcional)</label>
        <textarea id="svc-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="campo h-auto py-3" placeholder="O que está incluído" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="svc-price" className="rotulo">Preço (R$)</label>
          <input id="svc-price" required inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="campo" placeholder="0,00" />
        </div>
        <div>
          <label htmlFor="svc-dur" className="rotulo">Duração</label>
          <select id="svc-dur" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className="campo">
            {DURATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>
      <button type="submit" disabled={saving} className="btn-tinta mt-1 h-11 text-sm">{saving ? 'Salvando…' : 'Salvar serviço'}</button>
    </form>
  );

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
      <PanelHeader
        title="Serviços"
        subtitle={services.length === 1 ? '1 serviço ativo' : `${services.length} serviços ativos`}
        action={
          <button onClick={() => setFormOpen(true)} className="btn-tinta h-10 px-3.5 text-sm lg:hidden">
            <Plus className="h-4 w-4" strokeWidth={1.5} /> Novo
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="cartao px-4 lg:px-2 lg:py-1">
          <div className="hidden h-10 items-center gap-4 px-3 text-[13px] font-medium text-suave lg:flex">
            <span className="flex-1">Serviço</span><span className="w-20">Duração</span><span className="w-24 text-right">Preço</span><span className="w-8" />
          </div>
          {services.length === 0 && <p className="py-10 text-center text-sm text-secundario">Você ainda não tem serviços. Crie o primeiro para começar a receber agendamentos.</p>}
          <ul>
            {services.map((s, i) => (
              <li key={s.id} className={`flex min-h-16 items-center gap-3 border-linha py-3.5 lg:gap-4 lg:px-3 ${i ? 'border-t' : 'lg:border-t'}`}>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-tinta">{s.name}</p>
                  <p className="truncate text-[13px] text-suave lg:text-secundario">
                    <span className="lg:hidden">{s.durationMin} min</span>
                    <span className="hidden lg:inline">{s.description || 'Sem descrição'}</span>
                  </p>
                </div>
                <span className="hidden w-20 text-sm text-secundario lg:block">{s.durationMin} min</span>
                <span className="w-24 text-right text-[15px] font-medium text-tinta">{formatPrice(s.price)}</span>
                {confirmDelete === s.id ? (
                  <span className="flex gap-1.5">
                    <button onClick={() => setConfirmDelete(null)} className="h-8 rounded-lg border border-linha-forte bg-cartao px-2.5 text-[13px] font-medium text-tinta">Manter</button>
                    <button onClick={() => remove(s.id)} className="h-8 rounded-lg bg-red-700 px-2.5 text-[13px] font-medium text-white">Excluir</button>
                  </span>
                ) : (
                  <button onClick={() => setConfirmDelete(s.id)} aria-label={`Excluir ${s.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-suave hover:bg-elevada hover:text-tinta">
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Formulário: computador */}
        <aside className="cartao hidden self-start p-6 lg:block">
          <p className="mb-4 text-[17px] font-medium text-tinta">Novo serviço</p>
          {formFields}
        </aside>
      </div>

      {/* Formulário em tela cheia: celular */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-pagina lg:hidden">
          <div className="flex h-14 items-center justify-between px-5">
            <p className="text-[17px] font-semibold text-tinta">Novo serviço</p>
            <button onClick={() => setFormOpen(false)} aria-label="Fechar" className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-linha-forte bg-cartao">
              <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pb-8 pt-2">{formFields}</div>
        </div>
      )}
    </div>
  );
}
