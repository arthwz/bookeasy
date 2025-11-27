import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Users, DollarSign, Sparkles, AlertTriangle, Send } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../hooks/useToast';
import { Toast } from '../Toast';
import { LoadingSpinner } from '../LoadingSpinner';

export function Analytics() {
  const { toast, showToast, hideToast } = useToast();
  const [stats, setStats] = useState({
    totalAppointments: 0,
    totalRevenue: 0,
    completedCount: 0
  });
  const [prediction, setPrediction] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const appointments = await apiFetch('/appointments');
        
        const total = appointments.length;
        const revenue = appointments.reduce((acc: number, curr: any) => {
          return acc + (Number(curr.service?.price) || 0);
        }, 0);
        
        const completed = appointments.filter((a: any) => 
          a.status === 'completed' || a.status === 'concluido'
        ).length;

        setStats({ totalAppointments: total, totalRevenue: revenue, completedCount: completed });
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
      }
      setLoading(false);
    }
    loadData();
  }, []);

  const handlePredict = async () => {
    setPredicting(true);
    setPrediction(null);

    try {
      // DICA: Aumentei o número de 'missed' para 4 para aumentar a chance 
      // de dar "Risco Alto" e você conseguir testar o botão de confirmação.
      const res = await apiFetch('/predict', { 
        method: 'POST',
        body: JSON.stringify({ 
          date: new Date().toISOString(), 
          serviceId: "dummy-service-id",
          customerHistory: { missed: 5, total: 10 } 
        }) 
      });

      if (res.noShowProbability !== undefined) {
        setPrediction(res.noShowProbability);
      }

    } catch (error) {
      console.error("Erro na previsão", error);
      showToast("Erro ao gerar previsão", "error");
    }
    setPredicting(false);
  };

  const handleSendReminder = async () => {
    setSendingReminder(true);
    
    // Simulação de envio de lembrete (aqui você chamaria uma API real de WhatsApp/SMS)
    setTimeout(() => {
      showToast("Lembrete de confirmação enviado com sucesso!", "success");
      setSendingReminder(false);
    }, 1500);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
        <BarChart3 className="mr-2 h-6 w-6 text-blue-600" />
        Painel de Análises
      </h2>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 font-medium">Total Agendamentos</h3>
            <Users className="h-5 w-5 text-blue-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.totalAppointments}</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 font-medium">Receita Estimada</h3>
            <DollarSign className="h-5 w-5 text-green-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">R$ {stats.totalRevenue.toFixed(2)}</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 font-medium">Concluídos</h3>
            <TrendingUp className="h-5 w-5 text-purple-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.completedCount}</p>
        </div>
      </div>

      {/* Seção de IA */}
      <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-8 rounded-xl border border-indigo-100">
        <div className="flex items-center space-x-3 mb-4">
          <Sparkles className="h-6 w-6 text-indigo-600" />
          <h3 className="text-xl font-bold text-indigo-900">Inteligência Artificial</h3>
        </div>
        <p className="text-indigo-700 mb-6">
          Utilize nosso modelo para prever a taxa de cancelamentos ("No-Show") baseada no histórico.
        </p>
        
        <div className="flex flex-wrap items-center gap-6">
          <button 
            onClick={handlePredict}
            disabled={predicting}
            className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-md disabled:opacity-70"
          >
            {predicting ? 'Calculando...' : 'Gerar Previsão'}
          </button>

          {prediction !== null && (
            <div className="flex items-center animate-fade-in">
              <div className="bg-white px-6 py-3 rounded-lg shadow-sm border border-indigo-100 mr-4">
                <span className="text-gray-600 mr-2">Probabilidade de No-Show:</span>
                <span className={`text-xl font-bold ${prediction > 0.5 ? 'text-red-600' : 'text-green-600'}`}>
                  {(prediction * 100).toFixed(1)}%
                </span>
              </div>

              {/* Bloco Condicional: Aparece apenas se o risco for alto (> 50%) */}
              {prediction > 0.5 && (
                <div className="flex items-center bg-red-50 border border-red-200 px-4 py-2 rounded-lg animate-pulse">
                  <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
                  <span className="text-sm text-red-700 font-medium mr-3">Risco Alto Detectado!</span>
                  <button
                    onClick={handleSendReminder}
                    disabled={sendingReminder}
                    className="flex items-center bg-red-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    <Send className="h-3 w-3 mr-1" />
                    {sendingReminder ? 'Enviando...' : 'Solicitar Confirmação'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}