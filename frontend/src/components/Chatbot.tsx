import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { apiFetch } from '../lib/api';

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
}

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, text: 'Olá. Posso ajudar com horários, serviços e agendamentos.', sender: 'bot' },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  // No agendamento, sobe acima da barra fixa de confirmação (celular e tablet)
  const lifted = pathname.startsWith('/booking');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = { id: Date.now(), text: input, sender: 'user' };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const data = await apiFetch('/chat', {
        method: 'POST',
        body: JSON.stringify({ message: userMessage.text }),
      });
      setMessages((prev) => [...prev, { id: Date.now() + 1, text: data.reply || 'Desculpe, não entendi.', sender: 'bot' }]);
    } catch {
      setMessages((prev) => [...prev, { id: Date.now() + 1, text: 'Não consegui falar com o assistente agora. Tente de novo em instantes.', sender: 'bot' }]);
    }
    setIsLoading(false);
  };

  // O assistente é para clientes: não aparece no painel do negócio
  if (pathname.startsWith('/admin')) return null;

  return (
    <div className={`fixed right-5 z-50 flex flex-col items-end sm:right-6 ${lifted ? 'bottom-28 lg:bottom-6' : 'bottom-5 sm:bottom-6'}`}>
      {isOpen && (
        <div className="mb-3 flex h-[520px] max-h-[calc(100vh-7rem)] w-[calc(100vw-2.5rem)] animate-slide-in flex-col overflow-hidden rounded-2xl border border-linha bg-cartao shadow-flutuante sm:w-96">
          <div className="flex items-center justify-between border-b border-linha px-5 py-4">
            <div>
              <p className="text-[15px] font-semibold text-tinta">Assistente BookEasy</p>
              <p className="text-[13px] text-suave">Dúvidas sobre horários, serviços e agendamentos</p>
            </div>
            <button onClick={() => setIsOpen(false)} aria-label="Fechar assistente" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-secundario transition-colors duration-150 hover:bg-elevada">
              <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-3.5 py-2.5 text-sm leading-5 ${
                  msg.sender === 'user'
                    ? 'rounded-xl rounded-tr bg-tinta text-white'
                    : 'rounded-xl rounded-tl bg-elevada text-tinta'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-xl rounded-tl bg-elevada px-3.5 py-2.5 text-sm text-suave">Digitando…</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSend} className="flex gap-2 border-t border-linha p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Digite sua dúvida"
              maxLength={500}
              aria-label="Mensagem para o assistente"
              className="h-10 flex-1 rounded-[10px] border border-linha-forte bg-pagina px-3.5 text-sm text-tinta placeholder:text-suave focus:border-acento focus:outline-none"
            />
            <button type="submit" disabled={isLoading} aria-label="Enviar" className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-tinta text-white transition-colors duration-150 hover:bg-black disabled:opacity-50">
              <Send className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Fechar assistente' : 'Abrir assistente'}
        className="inline-flex h-12 items-center gap-2 rounded-3xl bg-tinta pl-4 pr-[18px] text-sm font-medium text-white shadow-flutuante transition-colors duration-150 hover:bg-black active:scale-[0.98]"
      >
        {isOpen ? <X className="h-[18px] w-[18px]" strokeWidth={1.5} /> : <MessageCircle className="h-[18px] w-[18px]" strokeWidth={1.5} />}
        {isOpen ? 'Fechar' : 'Ajuda'}
      </button>
    </div>
  );
}
