import { useState, useEffect } from 'react';
import { Plus, Trash2, Clock, DollarSign } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Toast } from '../Toast';
import { LoadingSpinner } from '../LoadingSpinner';

interface Service {
  id: string;
  name: string;
  description?: string;
  price: number;
  durationMin: number;
  businessId: string;
}

export function ServiceManagement() {
  const { user } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  // Estado do formulário
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDuration, setNewDuration] = useState('30');

  useEffect(() => {
    if (user) {
      fetchServices();
    }
  }, [user]);

  const fetchServices = async () => {
    try {
      const data = await apiFetch('/services');
      // Filtra apenas os serviços do negócio logado
      // Nota: O backend retorna todos os serviços na rota pública, então filtramos aqui.
      // Em produção, seria ideal ter uma rota /services/me ou /my-services.
      const myServices = data.filter((s: any) => s.businessId === user?.id);
      setServices(myServices);
    } catch (error) {
      console.error(error);
      showToast('Erro ao carregar serviços', 'error');
    }
    setLoading(false);
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);

    try {
      await apiFetch('/services', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          description: newDescription,
          price: Number(newPrice),
          durationMin: Number(newDuration)
        })
      });
      
      showToast('Serviço criado com sucesso!', 'success');
      setNewName('');
      setNewDescription('');
      setNewPrice('');
      setNewDuration('30');
      fetchServices(); 
    } catch (error: any) {
      console.error("Erro detalhado:", error);
      // AQUI: Mostra a mensagem real do erro no Toast
      showToast(error.message || 'Erro desconhecido ao criar serviço', 'error');
    }
    setIsCreating(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este serviço?')) return;

    try {
      await apiFetch(`/services/${id}`, { method: 'DELETE' });
      showToast('Serviço excluído', 'success');
      setServices(services.filter(s => s.id !== id));
    } catch (error) {
      showToast('Erro ao excluir', 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
      
      {/* Formulário de Criação */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
          <Plus className="h-5 w-5 mr-2 text-blue-600" />
          Adicionar Novo Serviço
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Serviço</label>
            <input
              type="text"
              required
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Ex: Corte de Cabelo"
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Descrição (Opcional)</label>
            <input
              type="text"
              value={newDescription}
              onChange={e => setNewDescription(e.target.value)}
              placeholder="Detalhes do serviço..."
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Preço (R$)</label>
            <input
              type="number"
              required
              step="0.01"
              value={newPrice}
              onChange={e => setNewPrice(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duração</label>
            <select
              value={newDuration}
              onChange={e => setNewDuration(e.target.value)}
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="15">15 min</option>
              <option value="30">30 min</option>
              <option value="45">45 min</option>
              <option value="60">1 hora</option>
              <option value="90">1h 30min</option>
              <option value="120">2 horas</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="md:col-span-2 bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 font-medium transition-colors disabled:opacity-50 mt-2"
          >
            {isCreating ? 'Salvando...' : 'Salvar Serviço'}
          </button>
        </form>
      </div>

      {/* Lista de Serviços */}
      <div>
        <h3 className="text-xl font-bold text-gray-800 mb-4">Seus Serviços Ativos</h3>
        
        {services.length === 0 ? (
          <p className="text-gray-500 text-center py-8 bg-gray-50 rounded-lg">
            Você ainda não cadastrou nenhum serviço.
          </p>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <div key={service.id} className="bg-white p-5 rounded-lg shadow-sm border hover:shadow-md transition-shadow relative group">
                <button 
                  onClick={() => handleDelete(service.id)}
                  className="absolute top-3 right-3 p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                  title="Excluir serviço"
                >
                  <Trash2 className="h-4 w-4" />
                </button>

                <h4 className="font-bold text-lg text-gray-900 mb-1">{service.name}</h4>
                {service.description && <p className="text-sm text-gray-500 mb-3">{service.description}</p>}
                
                <div className="flex items-center space-x-4 text-sm text-gray-600 mt-auto">
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-1 text-blue-500" />
                    {service.durationMin} min
                  </div>
                  <div className="flex items-center font-medium text-green-700">
                    <DollarSign className="h-4 w-4 mr-1" />
                    R$ {Number(service.price).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}