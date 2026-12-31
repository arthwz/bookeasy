import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Logo } from './Brand';

// Telas em que o menu fica sobre o degradê de sálvia do topo.
const OVERLAY_ROUTES = ['/', '/confirmacao', '/login', '/register'];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `text-[15px] font-medium transition-colors duration-150 ${isActive ? 'text-tinta' : 'text-secundario hover:text-tinta'}`;

export function Navbar() {
  const { user, userType, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

  // O painel do negócio tem a própria navegação
  if (pathname.startsWith('/admin')) return null;

  const overlay = OVERLAY_ROUTES.some((r) => (r === '/' ? pathname === '/' : pathname.startsWith(r)));

  const links = !user ? (
    <>
      <NavLink to="/login" className={linkClass}>Entrar</NavLink>
      <Link to="/register" className="inline-flex h-9 items-center rounded-lg bg-tinta px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-black">
        Cadastrar
      </Link>
    </>
  ) : (
    <>
      <NavLink to="/" end className={linkClass}>Serviços</NavLink>
      {userType === 'customer' && <NavLink to="/my-appointments" className={linkClass}>Meus agendamentos</NavLink>}
      {userType === 'admin' && <NavLink to="/admin" className={linkClass}>Painel do negócio</NavLink>}
      <button onClick={handleSignOut} className="inline-flex items-center gap-1.5 text-[15px] font-medium text-secundario transition-colors duration-150 hover:text-tinta">
        <LogOut className="h-4 w-4" strokeWidth={1.5} />
        Sair
      </button>
    </>
  );

  return (
    <header className={overlay ? 'absolute inset-x-0 top-0 z-30' : 'relative z-30'}>
      <nav className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 sm:h-[72px] sm:px-8 lg:px-[120px]">
        <Link to="/" aria-label="BookEasy, início"><Logo /></Link>

        <div className="hidden items-center gap-6 sm:flex">{links}</div>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-linha-forte bg-cartao text-tinta sm:hidden"
        >
          {open ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
        </button>
      </nav>

      {open && (
        <div className="mx-5 flex animate-slide-in flex-col items-start gap-4 rounded-2xl border border-linha bg-cartao p-5 shadow-cartao sm:hidden">
          {links}
        </div>
      )}
    </header>
  );
}
