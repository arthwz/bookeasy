import { useEffect } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
  onClose: () => void;
  duration?: number;
}

const icons = {
  success: <CheckCircle2 className="h-5 w-5 text-positivo" strokeWidth={1.5} />,
  error: <XCircle className="h-5 w-5 text-red-600" strokeWidth={1.5} />,
  info: <Info className="h-5 w-5 text-secundario" strokeWidth={1.5} />,
};

export function Toast({ message, type, onClose, duration = 5000 }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div role="status" className="fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-md animate-slide-in items-start gap-3 rounded-2xl border border-linha bg-cartao p-4 shadow-cartao">
      {icons[type]}
      <p className="flex-1 text-sm text-tinta">{message}</p>
      <button onClick={onClose} aria-label="Fechar aviso" className="text-suave transition-colors duration-150 hover:text-tinta">
        <X className="h-5 w-5" strokeWidth={1.5} />
      </button>
    </div>
  );
}
