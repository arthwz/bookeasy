import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Toast } from '../components/Toast';
import { AccountTypePicker, AuthLayout } from '../components/AuthLayout';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'admin'>('customer');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email, password, role);
    if (error) {
      showToast(error.message || 'Não foi possível entrar', 'error');
      setLoading(false);
      return;
    }
    navigate(role === 'admin' ? '/admin' : '/');
  };

  return (
    <AuthLayout title="Entrar" subtitle="Acesse seus agendamentos ou o painel do seu negócio">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <AccountTypePicker value={role} onChange={setRole} />
        <div>
          <label htmlFor="email" className="rotulo">E-mail</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="campo" placeholder="seu@email.com" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="password" className="rotulo">Senha</label>
          <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="campo" placeholder="••••••••" autoComplete="current-password" />
        </div>
        <button type="submit" disabled={loading} className="btn-acento w-full">{loading ? 'Entrando…' : 'Entrar'}</button>
        <p className="text-center text-sm text-secundario">
          Não tem conta? <Link to="/register" className="font-medium text-tinta underline underline-offset-2">Cadastre-se</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
