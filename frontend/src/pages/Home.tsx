import { apiFetch } from '../lib/api';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, DollarSign, Calendar } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';

interface Business {
  id: string;
  name: string;
}

interface Service {
  id: string;
  name: string;
  description: string;
  durationMin: number; // Corresponde ao schema.prisma
  price: number;
  businessId: string;
  business: Business; // Corresponde ao include
}

export function Home() {
  const [services, setServices] = useState<Service[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const serviceData = await apiFetch('/services');
      setServices(serviceData as Service[]);

      const uniqueBusinesses = serviceData.reduce((acc: any, service: Service) => {
        if (service.business && !acc[service.business.id]) {
          acc[service.business.id] = service.business;
        }
        return acc;
      }, {});
      setBusinesses(Object.values(uniqueBusinesses));

    } catch (error) {
      console.error("Erro ao buscar dados:", error);
    }
    setLoading(false);
  };

  const filteredServices = selectedBusiness === 'all'
    ? services
    : services.filter(s => s.businessId.toString() === selectedBusiness);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold mb-4">Agende seus serviços com facilidade</h1>
          <p className="text-xl text-blue-100">
            Encontre os melhores profissionais e agende horários de forma rápida e prática
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <label htmlFor="business-filter" className="block text-sm font-medium text-gray-700 mb-2">
            Filtrar por negócio
          </label>
          <select
            id="business-filter"
            value={selectedBusiness}
            onChange={(e) => setSelectedBusiness(e.target.value)}
            className="w-full md:w-64 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Todos os negócios</option>
            {businesses.map(business => (
              <option key={business.id} value={business.id}>
                {business.name}
              </option>
            ))}
          </select>
        </div>

        {filteredServices.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Nenhum serviço disponível
            </h3>
            <p className="text-gray-600">
              Novos serviços serão adicionados em breve.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => (
              <div
                key={service.id}
                className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow overflow-hidden"
              >
                <div className="p-6">
                  <div className="mb-4">
                    <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide">
                      {service.business.name}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    {service.name}
                  </h3>

                  <p className="text-gray-600 mb-4 line-clamp-2">
                    {service.description || 'Serviço profissional de qualidade'}
                  </p>

                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center text-gray-700">
                      <Clock className="h-5 w-5 mr-2 text-blue-600" />
                      <span className="text-sm">{service.durationMin} min</span>
                    </div>
                    <div className="flex items-center text-gray-900 font-bold">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      <span>R$ {service.price.toFixed(2)}</span>
                    </div>
                  </div>

                  <Link
                    to={`/booking/${service.id}`}
                    className="block w-full bg-blue-600 text-white text-center py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                  >
                    Agendar Agora
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
