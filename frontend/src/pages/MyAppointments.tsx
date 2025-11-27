import { apiFetch } from '../lib/api';
import { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, X, CheckCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Toast } from '../components/Toast';
import { LoadingSpinner } from '../components/LoadingSpinner';

interface Appointment {
  id: string; // MODIFICADO: agora é number
  date: string; // Vem como string ISO do backend
  status: string;
  notes: string;
  service: {
    name: string;
    durationMin: number;
    price: number;
  };
  business: {
    name: string;
  };
}

export function MyAppointments() {
  const { user } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    if (user) {
      fetchAppointments();
    } else {
      setLoading(false); // Garante que o loading pare se não houver usuário
    }
  }, [user]);

  const fetchAppointments = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const data = await apiFetch('/my-appointments');
      setAppointments(data as Appointment[]);
    } catch (error: any) {
      const msg = (error && error.message) ? error.message : String(error);
      showToast('Erro ao carregar agendamentos: ' + msg, 'error');

      // Mensagem adicional para o erro P1001 / conexão ao DB
      if (msg.includes('P1001') || msg.includes("Can't reach database") || msg.includes('localhost:5432')) {
        showToast('Erro de conexão ao banco de dados. Verifique se o PostgreSQL está rodando em localhost:5432.', 'error');
      }
    }
    setLoading(false);
  };

  const handleCancelAppointment = async (id: string) => { // MODIFICADO: id é number
    if (!confirm('Tem certeza que deseja cancelar este agendamento?')) {
      return;
    }

    try {
      await apiFetch(`/my-appointments/${id}/cancel`, {
        method: 'PUT'
      });
      showToast('Agendamento cancelado com sucesso', 'success');
      fetchAppointments(); // Recarrega a lista
    } catch (error: any) {
      showToast('Erro ao cancelar agendamento: ' + (error?.message || String(error)), 'error');
    }
  };

  const getFilteredAppointments = () => {
    const now = new Date();
    return appointments.filter((apt) => {
      if (filter === 'all') return true;
      const aptDate = new Date(apt.date);
      const isPast = aptDate < now;
      return filter === 'past' ? isPast : !isPast;
    });
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      agendado: 'bg-green-100 text-green-800',
      cancelado: 'bg-red-100 text-red-800',
      completed: 'bg-blue-100 text-blue-800',
      no_show: 'bg-gray-100 text-gray-800',
    };
    const labels: Record<string, string> = {
      agendado: 'Agendado',
      cancelado: 'Cancelado',
      completed: 'Concluído',
      no_show: 'Não compareceu',
    };
    const style = styles[status] || 'bg-gray-100 text-gray-800';
    const label = labels[status] || status;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${style}`}>
        {label}
      </span>
    );
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const filteredAppointments = getFilteredAppointments();

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Meus Agendamentos</h1>
          <p className="text-gray-600">Gerencie todos os seus agendamentos em um só lugar</p>
        </div>

        <div className="mb-6 flex space-x-2">
          <button onClick={() => setFilter('upcoming')} className={`px-4 py-2 rounded-lg font-medium transition-colors ${filter === 'upcoming' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}>
            Próximos
          </button>
          <button onClick={() => setFilter('past')} className={`px-4 py-2 rounded-lg font-medium transition-colors ${filter === 'past' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}>
            Passados
          </button>
          <button onClick={() => setFilter('all')} className={`px-4 py-2 rounded-lg font-medium transition-colors ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}>
            Todos
          </button>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Nenhum agendamento encontrado
            </h3>
            <p className="text-gray-600">
              {filter === 'upcoming' ? 'Você não tem agendamentos futuros.' : 'Nenhum agendamento nesta categoria.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAppointments.map((appointment) => {
              const aptDate = new Date(appointment.date);
              const aptTime = aptDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
              return (
                <div key={appointment.id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow overflow-hidden">
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 mb-1">
                          {appointment.service.name}
                        </h3>
                        <p className="text-gray-600">{appointment.business.name}</p>
                      </div>
                      {getStatusBadge(appointment.status)}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="flex items-center text-gray-700">
                        <Calendar className="h-5 w-5 mr-2 text-blue-600" />
                        <span>
                          {aptDate.toLocaleDateString('pt-BR', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center text-gray-700">
                        <Clock className="h-5 w-5 mr-2 text-blue-600" />
                        <span>
                          {aptTime} ({appointment.service.durationMin} min)
                        </span>
                      </div>
                    </div>
                    {appointment.notes && (
                      <div className="bg-gray-50 rounded-lg p-3 mb-4">
                        <p className="text-sm text-gray-700">
                          <span className="font-semibold">Observações:</span> {appointment.notes}
                        </p>
                      </div>
                    )}
                    {appointment.status === 'agendado' && (
                      <button
                        onClick={() => handleCancelAppointment(appointment.id)}
                        className="flex items-center space-x-2 text-red-600 hover:text-red-700 font-medium transition-colors"
                      >
                        <X className="h-5 w-5" />
                        <span>Cancelar Agendamento</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
