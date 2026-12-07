import React from 'react';
import { ERPProvider, useERP } from './context/ERPContext';
import { ShellLayout } from './components/ShellLayout';
import { HomeLaunchpad } from './components/modules/HomeLaunchpad';
import { MasterDataModule } from './components/modules/MasterDataModule';
import { ProcurementModule } from './components/modules/ProcurementModule';
import { InventoryModule } from './components/modules/InventoryModule';
import { WarehouseModule } from './components/modules/WarehouseModule';
import { TransportationModule } from './components/modules/TransportationModule';
import { SalesDistributionModule } from './components/modules/SalesDistributionModule';
import { ProductionPlanningModule } from './components/modules/ProductionPlanningModule';
import { DemandPlanningModule } from './components/modules/DemandPlanningModule';
import { SupplyChainPlanningModule } from './components/modules/SupplyChainPlanningModule';
import { SupplierManagementModule } from './components/modules/SupplierManagementModule';
import { QualityManagementModule } from './components/modules/QualityManagementModule';
import { ReturnsManagementModule } from './components/modules/ReturnsManagementModule';
import { LogisticsExecutionModule } from './components/modules/LogisticsExecutionModule';
import { ControlTowerModule } from './components/modules/ControlTowerModule';
import { FinanceIntegrationModule } from './components/modules/FinanceIntegrationModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { SystemAdminModule } from './components/modules/SystemAdminModule';
import { TransporeonModule } from './components/modules/TransporeonModule';

const ActiveModuleView: React.FC = () => {
  const { activeModule, loading } = useERP();

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-[#556B82] dark:text-slate-400">
        Loading Global Industrial Manufacturing Ltd. (GIM001) ERP workspace...
      </div>
    );
  }

  switch (activeModule) {
    case 'home':
      return <HomeLaunchpad />;
    case 'master-data':
      return <MasterDataModule />;
    case 'procurement':
      return <ProcurementModule />;
    case 'inventory':
      return <InventoryModule />;
    case 'warehouse':
      return <WarehouseModule />;
    case 'transportation':
      return <TransportationModule />;
    case 'transporeon':
      return <TransporeonModule />;
    case 'sales':
      return <SalesDistributionModule />;
    case 'production':
      return <ProductionPlanningModule />;
    case 'demand-planning':
      return <DemandPlanningModule />;
    case 'supply-planning':
      return <SupplyChainPlanningModule />;
    case 'supplier-management':
      return <SupplierManagementModule />;
    case 'quality':
      return <QualityManagementModule />;
    case 'returns':
      return <ReturnsManagementModule />;
    case 'logistics-execution':
      return <LogisticsExecutionModule />;
    case 'analytics':
      return <ControlTowerModule />;
    case 'finance':
      return <FinanceIntegrationModule />;
    case 'reports':
      return <ReportsModule />;
    case 'admin':
      return <SystemAdminModule />;
    default:
      return <HomeLaunchpad />;
  }
};

export default function App() {
  return (
    <ERPProvider>
      <ShellLayout>
        <ActiveModuleView />
      </ShellLayout>
    </ERPProvider>
  );
}
