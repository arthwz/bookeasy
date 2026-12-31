import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../hooks/useToast';
import { Toast } from '../Toast';
import { LoadingSpinner } from '../LoadingSpinner';
import { PanelHeader } from '../../pages/Admin';

interface BusinessProfile {
  id: string;
  name: string;
  email: string;
  description?: string;
  address?: string;
  phone?: string;
}

export function BusinessManagement() {
  const { toast, showToast, hideToast } = useToast();
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', address: '', phone: '' });

  useEffect(() => {
    (async () => {
      try {
        const data = await apiFetch('/auth/me');
        setProfile(data);
        setForm({ name: data.name || '', description: data.description || '', address: data.address || '', phone: data.phone || '' });
      } catch { showToast('Não foi possível carregar os dados', 'error'); }
      setLoading(false);
    })();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      setProfile(await apiFetch('/auth/me', { method: 'PUT', body: JSON.stringify(form) }));
      showToast('Alterações salvas', 'success');
    } catch { showToast('Não foi possível salvar', 'error'); }
    setSaving(false);
  };

  if (loading) return <LoadingSpinner />;

  const field = (key: keyof typeof form, label: string, placeholder: string, multiline = false) => (
    <div>
      <label htmlFor={`biz-${key}`} className="rotulo">{label}</label>
      {multiline ? (
        <textarea id={`biz-${key}`} rows={3} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="campo h-auto py-3" placeholder={placeholder} />
      ) : (
        <input id={`biz-${key}`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="campo" placeholder={placeholder} />
      )}
    </div>
  );

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
      <PanelHeader title="Meu negócio" subtitle="Como o seu negócio aparece para os clientes" />

      <div className="grid gap-6 lg:grid-cols-[1fr_384px]">
        <form onSubmit={save} className="flex flex-col gap-5 lg:cartao lg:p-6">
          <p className="hidden text-[17px] font-medium text-tinta lg:block">Dados do negócio</p>
          {field('name', 'Nome do estabelecimento', 'Ex.: Barbearia do João')}
          {field('description', 'Descrição', 'Ex.: O melhor corte da cidade', true)}
          <div className="grid gap-5 lg:grid-cols-2 lg:gap-3">
            {field('phone', 'Telefone ou WhatsApp', '(11) 99999-9999')}
            {field('address', 'Endereço', 'Rua das Flores, 123')}
          </div>
          <div>
            <label htmlFor="biz-email" className="rotulo">E-mail de acesso</label>
            <input id="biz-email" value={profile?.email ?? ''} readOnly className="campo bg-elevada" />
            <p className="mt-1.5 text-xs text-suave sm:text-[13px]">Usado para entrar no painel</p>
          </div>
          <div className="flex lg:justify-end">
            <button type="submit" disabled={saving} className="btn-tinta h-12 w-full text-[15px] lg:h-10 lg:w-auto lg:text-sm">{saving ? 'Salvando…' : 'Salvar alterações'}</button>
          </div>
        </form>

        {/* Prévia: computador */}
        <aside className="hidden lg:block">
          <p className="mb-3 text-[13px] font-medium text-suave">Prévia nos cards de serviço</p>
          <div className="cartao p-6">
            <p className="flex items-center gap-1.5 text-[13px]">
              <MapPin className="h-4 w-4 shrink-0 text-suave" strokeWidth={1.5} />
              <span className="font-medium text-secundario">{form.name || 'Nome do negócio'}</span>
              {form.address && <span className="truncate text-suave">· {form.address}</span>}
            </p>
            <p className="mt-1.5 text-xl font-medium text-tinta">Nome do serviço</p>
            <p className="mt-1 text-sm text-secundario">{form.description || 'A descrição do negócio ajuda o cliente a escolher.'}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
