import { useState } from 'react';
import { Store, Package, Calendar, BarChart3 } from 'lucide-react';
import { BusinessManagement } from '../components/admin/BusinessManagement';
import { ServiceManagement } from '../components/admin/ServiceManagement';
import { AppointmentManagement } from '../components/admin/AppointmentManagement';
import { Analytics } from '../components/admin/Analytics';

type Tab = 'business' | 'services' | 'appointments' | 'analytics';

export function Admin() {
  const [activeTab, setActiveTab] = useState<Tab>('business');

  const tabs = [
    { id: 'business' as Tab, label: 'Negócio', icon: Store },
    { id: 'services' as Tab, label: 'Serviços', icon: Package },
    { id: 'appointments' as Tab, label: 'Agendamentos', icon: Calendar },
    { id: 'analytics' as Tab, label: 'Análises', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-3xl font-bold text-gray-900">Painel Administrativo</h1>
            <p className="mt-1 text-sm text-gray-600">
              Gerencie seu negócio, serviços e agendamentos
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 px-6 py-4 border-b-2 font-medium text-sm transition-colors ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'business' && <BusinessManagement />}
            {activeTab === 'services' && <ServiceManagement />}
            {activeTab === 'appointments' && <AppointmentManagement />}
            {activeTab === 'analytics' && <Analytics />}
          </div>
        </div>
      </div>
    </div>
  );
}
