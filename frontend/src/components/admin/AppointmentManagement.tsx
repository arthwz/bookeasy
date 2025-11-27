import { useEffect, useState } from 'react';
import { Calendar, CheckCircle, XCircle, Clock, User } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../hooks/useToast';
import { Toast } from '../Toast';
import { LoadingSpinner } from '../LoadingSpinner';

interface Appointment {
  id: string;
  date: string;
  status: string;
  clientName?: string; // Caso tenha salvo o nome direto
  clientEmail?: string;
  customer?: { name: string; email: string }; // Caso venha via relação
  service: {
    name: string;
    durationMin: number;
    price: number;
  };
}

export function AppointmentManagement() {
  const { toast, showToast, hideToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const data = await apiFetch('/appointments');
      setAppointments(data);
    } catch (error) {
      showToast('Erro ao carregar agendamentos', 'error');
    }
    setLoading(false);
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await apiFetch(`/appointments/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });
      showToast(`Agendamento ${newStatus}`, 'success');
      fetchAppointments(); // Recarrega a lista
    } catch (error) {
      showToast('Erro ao atualizar status', 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
      
      <h2 className="text-xl font-bold text-gray-800 flex items-center">
        <Calendar className="mr-2 h-6 w-6 text-blue-600" />
        Agenda de Atendimentos
      </h2>

      {appointments.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center text-gray-500">
          Nenhum agendamento encontrado.
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg border border-gray-200">
          <ul className="divide-y divide-gray-200">
            {appointments.map((appt) => {
              const date = new Date(appt.date);
              const clientName = appt.clientName || appt.customer?.name || 'Cliente';
              
              return (
                <li key={appt.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex-1 min-w-[200px]">
                      <div className="flex items-center mb-1">
                        <span className="font-bold text-lg text-gray-900 mr-3">
                          {date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                          {date.toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <div className="text-gray-700 font-medium flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {clientName}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center mt-1">
                        <Clock className="h-3 w-3 mr-1" />
                        {appt.service.name} ({appt.service.durationMin} min) - R$ {appt.service.price}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 rounded-full text-sm font-bold capitalize mr-4 
                        ${appt.status === 'confirmed' ? 'bg-green-100 text-green-800' : 
                          appt.status === 'cancelled' ? 'bg-red-100 text-red-800' : 
                          'bg-gray-100 text-gray-800'}`}>
                        {appt.status}
                      </span>

                      <button
                        onClick={() => handleStatusChange(appt.id, 'completed')}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-full"
                        title="Marcar como Concluído"
                      >
                        <CheckCircle className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleStatusChange(appt.id, 'cancelled')}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-full"
                        title="Cancelar"
                      >
                        <XCircle className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}