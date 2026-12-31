import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Toast } from '../components/Toast';
import { AccountTypePicker, AuthLayout } from '../components/AuthLayout';

export function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'admin'>('customer');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) { showToast('As senhas não são iguais', 'error'); return; }
    if (password.length < 6) { showToast('A senha precisa ter pelo menos 6 caracteres', 'error'); return; }

    setLoading(true);
    const { error } = await signUp(fullName, email, password, role);
    if (error) {
      showToast(error.message || 'Não foi possível criar a conta', 'error');
      setLoading(false);
      return;
    }
    showToast('Conta criada. Agora é só entrar.', 'success');
    setTimeout(() => navigate('/login'), 1200);
  };

  return (
    <AuthLayout title="Criar conta" subtitle="Para agendar serviços ou cadastrar o seu negócio">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <AccountTypePicker value={role} onChange={setRole} />
        <div>
          <label htmlFor="fullName" className="rotulo">{role === 'admin' ? 'Nome do negócio' : 'Nome completo'}</label>
          <input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="campo" placeholder={role === 'admin' ? 'Ex.: Barbearia do João' : 'João Silva'} autoComplete={role === 'admin' ? 'organization' : 'name'} />
        </div>
        <div>
          <label htmlFor="email" className="rotulo">E-mail</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="campo" placeholder="seu@email.com" autoComplete="email" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
          <div>
            <label htmlFor="password" className="rotulo">Senha</label>
            <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="campo" placeholder="••••••••" autoComplete="new-password" />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="rotulo">Confirmar senha</label>
            <input id="confirmPassword" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="campo" placeholder="••••••••" autoComplete="new-password" />
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-acento w-full">{loading ? 'Criando…' : 'Criar conta'}</button>
        <p className="text-center text-sm text-secundario">
          Já tem conta? <Link to="/login" className="font-medium text-tinta underline underline-offset-2">Entrar</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
