import { apiFetch } from '../lib/api';
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, Clock, DollarSign, User, Mail, Phone, MessageSquare } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Toast } from '../components/Toast';
import { LoadingSpinner } from '../components/LoadingSpinner';

interface Service {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  price: number;
  businessId: string;
  business: {
    id: string;
    name: string;
  };
}

export function Booking() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const { user } = useAuth(); // 'profile' removido
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();

  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState(''); // Mantido para o form
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');

  const [availableTimes, setAvailableTimes] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      setCustomerName(user.name);
      setCustomerEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    fetchService();
  }, [serviceId]);

  useEffect(() => {
    if (selectedDate && service) {
      generateAvailableTimes();
    }
  }, [selectedDate, service]);

  const fetchService = async () => {
    if (!serviceId) return;
    try {
      const data = await apiFetch(`/services/${serviceId}`);
      setService(data as Service);
      setLoading(false);
    } catch (error) {
      showToast('Serviço não encontrado', 'error');
      navigate('/');
    }
  };

  // Lógica de horários simplificada
  const generateAvailableTimes = () => {
    const times: string[] = [];
    for (let hour = 9; hour < 18; hour++) {
      times.push(`${hour.toString().padStart(2, '0')}:00`);
      times.push(`${hour.toString().padStart(2, '0')}:30`);
    }
    setAvailableTimes(times);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!service || !selectedDate || !selectedTime) {
      showToast('Por favor, preencha todos os campos obrigatórios', 'error');
      return;
    }

    setSubmitting(true);

    try {
      await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          businessId: service.businessId,
          serviceId: service.id,
          customerId: user?.id || null, // Envia o ID do cliente logado
          clientName: customerName,
          clientEmail: customerEmail,
          date: `${selectedDate}T${selectedTime}:00`, // Formato ISO simplificado
          notes: notes,
        })
      });

      showToast('Agendamento realizado com sucesso!', 'success');
      setTimeout(() => {
        navigate(user ? '/my-appointments' : '/');
      }, 1500);

    } catch (error: any) {
      showToast('Erro ao criar agendamento: ' + error.message, 'error');
      setSubmitting(false);
    }
  };

  const minDate = new Date().toISOString().split('T')[0];
  const maxDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!service) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-8">
            <div className="mb-4">
              <span className="text-sm font-semibold uppercase tracking-wide text-blue-100">
                {service.business.name}
              </span>
            </div>
            <h1 className="text-3xl font-bold mb-2">{service.name}</h1>
            <p className="text-blue-100">{service.description}</p>

            <div className="mt-6 flex flex-wrap gap-4">
              <div className="flex items-center bg-blue-700 bg-opacity-50 rounded-lg px-4 py-2">
                <Clock className="h-5 w-5 mr-2" />
                <span>{service.durationMin} minutos</span>
              </div>
              <div className="flex items-center bg-blue-700 bg-opacity-50 rounded-lg px-4 py-2">
                <DollarSign className="h-5 w-5 mr-2" />
                <span>R$ {service.price.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">Nome Completo</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input id="name" type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="pl-10 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="João Silva" />
                </div>
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input id="email" type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="pl-10 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="joao@email.com" />
                </div>
              </div>
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">Telefone</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input id="phone" type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="pl-10 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="(11) 98765-4321" />
                </div>
              </div>
              <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">Data</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input id="date" type="date" required min={minDate} max={maxDate} value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="pl-10 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
              </div>
            </div>

            {selectedDate && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Horário Disponível</label>
                {availableTimes.length === 0 ? (
                  <p className="text-red-600 text-sm">Nenhum horário disponível para esta data.</p>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {availableTimes.map((time) => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => setSelectedTime(time)}
                        className={`py-2 px-3 rounded-lg border-2 text-sm font-medium transition-all ${
                          selectedTime === time
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-gray-300 hover:border-blue-400 text-gray-700'
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">Observações</label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} className="pl-10 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="Alguma informação adicional?" />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || availableTimes.length === 0}
              className="w-full bg-blue-600 text-white py-4 rounded-lg font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Confirmando...' : 'Confirmar Agendamento'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
