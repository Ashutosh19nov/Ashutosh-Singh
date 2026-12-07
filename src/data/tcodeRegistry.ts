import { ModuleId, RoleDefinition, RoleId, TCodeDefinition } from '../types/erp';

export const TCODE_REGISTRY: TCodeDefinition[] = [
  // PROCUREMENT
  { code: 'ME51N', title: 'Create Purchase Requisition', module: 'procurement', subTab: 'pr', mode: 'create', category: 'Procurement', description: 'Create new Purchase Requisition for stock, cost centre, or production' },
  { code: 'ME52N', title: 'Change Purchase Requisition', module: 'procurement', subTab: 'pr', mode: 'change', category: 'Procurement', description: 'Modify existing Purchase Requisition quantities, dates, or status' },
  { code: 'ME53N', title: 'Display Purchase Requisition', module: 'procurement', subTab: 'pr', mode: 'display', category: 'Procurement', description: 'View Purchase Requisition details and downstream RFQ/PO links' },
  { code: 'ME41', title: 'Create Request for Quotation', module: 'procurement', subTab: 'rfq', mode: 'create', category: 'Procurement', description: 'Create RFQ and invite multiple vendors to quote' },
  { code: 'ME47', title: 'Maintain Vendor Quotation', module: 'procurement', subTab: 'rfq', mode: 'change', category: 'Procurement', description: 'Record and maintain received vendor quotation prices & terms' },
  { code: 'ME49', title: 'Price Comparison List', module: 'procurement', subTab: 'comparison', mode: 'report', category: 'Procurement', description: 'Compare vendor quotations on total procurement cost and reliability' },
  { code: 'ME21N', title: 'Create Purchase Order', module: 'procurement', subTab: 'po', mode: 'create', category: 'Procurement', description: 'Create Purchase Order referencing PR or RFQ' },
  { code: 'ME22N', title: 'Change Purchase Order', module: 'procurement', subTab: 'po', mode: 'change', category: 'Procurement', description: 'Edit Purchase Order quantities, delivery dates, or release status' },
  { code: 'ME23N', title: 'Display Purchase Order', module: 'procurement', subTab: 'po', mode: 'display', category: 'Procurement', description: 'Display Purchase Order document and receipt/invoice history' },
  { code: 'ME2N', title: 'Purchase Orders by PO Number', module: 'reports', subTab: 'po-report', mode: 'report', category: 'Procurement', description: 'Analytical Purchase Order status & open commitment report' },

  // INVENTORY
  { code: 'MIGO', title: 'Goods Movement (GR / GI / Transfer)', module: 'procurement', subTab: 'migo', mode: 'create', category: 'Inventory', description: 'Post Goods Receipt against PO (101), Reversal (102), or stock movements' },
  { code: 'MIRO', title: 'Enter Incoming Invoice (3-Way Match)', module: 'procurement', subTab: 'miro', mode: 'create', category: 'Inventory', description: 'Verify vendor invoice against PO and Goods Receipt (3-way matching)' },
  { code: 'MB51', title: 'Material Document List', module: 'inventory', subTab: 'documents', mode: 'report', category: 'Inventory', description: 'Audit all posted material movements (101, 102, 201, 261, 301, 311, 551)' },
  { code: 'MMBE', title: 'Stock Overview', module: 'inventory', subTab: 'overview', mode: 'display', category: 'Inventory', description: 'View unrestricted, QI, blocked, reserved, and in-transit stock by plant' },
  { code: 'MB52', title: 'List of Warehouse Stocks on Hand', module: 'inventory', subTab: 'mb52', mode: 'report', category: 'Inventory', description: 'Detailed storage-location level stock valuation and batch listing' },
  { code: 'MB5B', title: 'Stocks for Posting Date', module: 'inventory', subTab: 'mb5b', mode: 'report', category: 'Inventory', description: 'Historical stock balance reconstruction by posting date' },
  { code: 'MM01', title: 'Create Material Master', module: 'master-data', subTab: 'materials', mode: 'create', category: 'Inventory', description: 'Create new Material Master record across plant and valuation views' },
  { code: 'MM02', title: 'Change Material Master', module: 'master-data', subTab: 'materials', mode: 'change', category: 'Inventory', description: 'Modify material master pricing, safety stock, and classifications' },
  { code: 'MM03', title: 'Display Material Master', module: 'master-data', subTab: 'materials', mode: 'display', category: 'Inventory', description: 'Display material master technical, MRP, and valuation attributes' },

  // SALES AND DISTRIBUTION
  { code: 'VA01', title: 'Create Sales Order', module: 'sales', subTab: 'orders', mode: 'create', category: 'Sales & Distribution', description: 'Create customer Sales Order with ATP availability check' },
  { code: 'VA02', title: 'Change Sales Order', module: 'sales', subTab: 'orders', mode: 'change', category: 'Sales & Distribution', description: 'Modify Sales Order quantities, delivery date, or inventory reservation' },
  { code: 'VA03', title: 'Display Sales Order', module: 'sales', subTab: 'orders', mode: 'display', category: 'Sales & Distribution', description: 'Display Sales Order and linked Delivery/Billing status' },
  { code: 'VL01N', title: 'Create Outbound Delivery', module: 'sales', subTab: 'deliveries', mode: 'create', category: 'Sales & Distribution', description: 'Create Outbound Delivery with reference to Sales Order' },
  { code: 'VL02N', title: 'Change Outbound Delivery (Pick/Pack/PGI)', module: 'sales', subTab: 'deliveries', mode: 'change', category: 'Sales & Distribution', description: 'Execute Picking, Packing, and Post Goods Issue on delivery' },
  { code: 'VL03N', title: 'Display Outbound Delivery', module: 'sales', subTab: 'deliveries', mode: 'display', category: 'Sales & Distribution', description: 'Display Outbound Delivery and TMS shipment linkage' },
  { code: 'VF01', title: 'Create Billing Document', module: 'sales', subTab: 'billing', mode: 'create', category: 'Sales & Distribution', description: 'Generate customer GST invoice from PGI-posted delivery' },
  { code: 'VF03', title: 'Display Billing Document', module: 'sales', subTab: 'billing', mode: 'display', category: 'Sales & Distribution', description: 'Display customer invoice, tax breakdown, and payment status' },

  // PRODUCTION & MRP
  { code: 'MD01', title: 'Total Planning / Plant MRP Run', module: 'supply-planning', subTab: 'mrp', mode: 'create', category: 'Production & MRP', description: 'Execute plant-wide MRP to identify shortages and generate PRs/Planned Orders' },
  { code: 'MD02', title: 'Single-Item Multi-Level MRP', module: 'supply-planning', subTab: 'mrp', mode: 'create', category: 'Production & MRP', description: 'Run single-material net requirements and BOM explosion calculation' },
  { code: 'CO01', title: 'Create Production Order', module: 'production', subTab: 'orders', mode: 'create', category: 'Production & MRP', description: 'Create Production Order with automated BOM component calculation' },
  { code: 'CO02', title: 'Change Production Order', module: 'production', subTab: 'orders', mode: 'change', category: 'Production & MRP', description: 'Release order, issue components (261), confirm, or post GR (101)' },
  { code: 'CO03', title: 'Display Production Order', module: 'production', subTab: 'orders', mode: 'display', category: 'Production & MRP', description: 'Display Production Order routing, components, and confirmations' },
  { code: 'TP01', title: 'Transporeon API Dashboard & Sync', module: 'transporeon', subTab: 'dashboard', mode: 'report', category: 'Sales & Distribution', description: 'Transporeon Carrier & Visibility API orchestration cockpit' },
  { code: 'TP02', title: 'Transporeon NTO Transport Orders', module: 'transporeon', subTab: 'orders', mode: 'display', category: 'Sales & Distribution', description: 'Retrieve, accept, or decline Transporeon transport offers' },
  { code: 'TP03', title: 'Transporeon Vehicle Allocation', module: 'transporeon', subTab: 'allocation', mode: 'create', category: 'Sales & Distribution', description: 'Allocate or deallocate fleet vehicles via Transporeon RTV API' },
  { code: 'TP04', title: 'Transporeon Real-Time Visibility', module: 'transporeon', subTab: 'visibility', mode: 'display', category: 'Sales & Distribution', description: 'Monitor and publish live GPS shipment milestones via RTV' },
];

export const ALL_MODULES: { id: ModuleId; label: string; group: string; tcodes?: string }[] = [
  { id: 'home', label: 'Home', group: 'Workspace' },
  { id: 'master-data', label: 'Master Data', group: 'Core Data', tcodes: 'MM01 · MM02 · MM03' },
  { id: 'procurement', label: 'Procurement Management', group: 'Source to Pay', tcodes: 'ME51N · ME41 · ME21N · MIGO · MIRO' },
  { id: 'supplier-management', label: 'Supplier Management', group: 'Source to Pay' },
  { id: 'inventory', label: 'Inventory Management', group: 'Inventory & Warehouse', tcodes: 'MMBE · MB51 · MB52 · MB5B' },
  { id: 'warehouse', label: 'Warehouse Management', group: 'Inventory & Warehouse', tcodes: 'EWM' },
  { id: 'quality', label: 'Quality Management', group: 'Inventory & Warehouse', tcodes: 'QM' },
  { id: 'production', label: 'Production Planning', group: 'Plan to Produce', tcodes: 'CO01 · CO02 · CO03' },
  { id: 'demand-planning', label: 'Demand Planning', group: 'Plan to Produce' },
  { id: 'supply-planning', label: 'Supply Chain Planning', group: 'Plan to Produce', tcodes: 'MD01 · MD02' },
  { id: 'sales', label: 'Sales and Distribution', group: 'Order to Cash', tcodes: 'VA01 · VL01N · VF01' },
  { id: 'transportation', label: 'Transportation Management', group: 'Order to Cash', tcodes: 'TMS' },
  { id: 'transporeon', label: 'Transporeon Integration', group: 'Order to Cash', tcodes: 'CARRIER · RTV' },
  { id: 'logistics-execution', label: 'Logistics Execution', group: 'Order to Cash' },
  { id: 'returns', label: 'Returns Management', group: 'Order to Cash', tcodes: 'RMA' },
  { id: 'analytics', label: 'Supply Chain Analytics', group: 'Intelligence & Finance' },
  { id: 'finance', label: 'Finance Integration', group: 'Intelligence & Finance', tcodes: 'FI-MM / FI-SD' },
  { id: 'reports', label: 'Reports', group: 'Intelligence & Finance', tcodes: 'ME2N' },
  { id: 'admin', label: 'System Administration', group: 'Governance' },
];

const ALL_MODULE_IDS: ModuleId[] = ALL_MODULES.map((m) => m.id);

export const ROLE_DEFINITIONS: Record<RoleId, RoleDefinition> = {
  SYS_ADMIN: {
    id: 'SYS_ADMIN',
    name: 'System Administrator',
    description: 'Full access to all modules, organizational configuration, RBAC, workflows, and demo reset.',
    allowedModules: ALL_MODULE_IDS,
    permissions: {
      createPR: true, approvePR: true, createRFQ: true, createPO: true, approvePO: true,
      postGoodsMovement: true, reverseGoodsMovement: true, verifyInvoice: true, approveInvoice: true,
      manageWarehouse: true, manageTransport: true, manageSales: true, manageProduction: true,
      runMRP: true, manageQuality: true, manageReturns: true, manageMasterData: true, administerSystem: true,
    },
  },
  PROC_MGR: {
    id: 'PROC_MGR',
    name: 'Procurement Manager',
    description: 'Approves PRs and POs, manages RFQs, vendor evaluations, and procurement analytics.',
    allowedModules: ['home', 'master-data', 'procurement', 'supplier-management', 'inventory', 'analytics', 'reports', 'admin'],
    permissions: {
      createPR: true, approvePR: true, createRFQ: true, createPO: true, approvePO: true,
      postGoodsMovement: false, reverseGoodsMovement: false, verifyInvoice: true, approveInvoice: false,
      manageWarehouse: false, manageTransport: false, manageSales: false, manageProduction: false,
      runMRP: false, manageQuality: false, manageReturns: true, manageMasterData: true, administerSystem: false,
    },
  },
  PURCH_EXEC: {
    id: 'PURCH_EXEC',
    name: 'Purchase Executive',
    description: 'Creates Purchase Requisitions, RFQs, compares quotations, and issues Purchase Orders.',
    allowedModules: ['home', 'master-data', 'procurement', 'supplier-management', 'inventory', 'reports'],
    permissions: {
      createPR: true, approvePR: false, createRFQ: true, createPO: true, approvePO: false,
      postGoodsMovement: false, reverseGoodsMovement: false, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: false, manageTransport: false, manageSales: false, manageProduction: false,
      runMRP: false, manageQuality: false, manageReturns: false, manageMasterData: false, administerSystem: false,
    },
  },
  INV_MGR: {
    id: 'INV_MGR',
    name: 'Inventory Manager',
    description: 'Manages stock levels, posts goods movements, stock transfers, physical inventory, and EOQ/ROP.',
    allowedModules: ['home', 'master-data', 'inventory', 'procurement', 'warehouse', 'supply-planning', 'analytics', 'reports'],
    permissions: {
      createPR: true, approvePR: false, createRFQ: false, createPO: false, approvePO: false,
      postGoodsMovement: true, reverseGoodsMovement: true, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: true, manageTransport: false, manageSales: false, manageProduction: false,
      runMRP: true, manageQuality: false, manageReturns: true, manageMasterData: true, administerSystem: false,
    },
  },
  WH_MGR: {
    id: 'WH_MGR',
    name: 'Warehouse Manager',
    description: 'Executes EWM putaway, picking, packing, staging, bin transfers, and barcode/QR task control.',
    allowedModules: ['home', 'warehouse', 'inventory', 'logistics-execution', 'returns', 'reports'],
    permissions: {
      createPR: false, approvePR: false, createRFQ: false, createPO: false, approvePO: false,
      postGoodsMovement: true, reverseGoodsMovement: false, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: true, manageTransport: false, manageSales: false, manageProduction: false,
      runMRP: false, manageQuality: false, manageReturns: true, manageMasterData: false, administerSystem: false,
    },
  },
  LOG_MGR: {
    id: 'LOG_MGR',
    name: 'Logistics Manager',
    description: 'Oversees end-to-end logistics execution, warehouse, transportation, Transporeon API, deliveries, and reverse logistics.',
    allowedModules: ['home', 'logistics-execution', 'warehouse', 'transportation', 'transporeon', 'inventory', 'sales', 'returns', 'analytics', 'reports'],
    permissions: {
      createPR: false, approvePR: false, createRFQ: false, createPO: false, approvePO: false,
      postGoodsMovement: true, reverseGoodsMovement: false, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: true, manageTransport: true, manageSales: true, manageProduction: false,
      runMRP: false, manageQuality: false, manageReturns: true, manageMasterData: false, administerSystem: false,
    },
  },
  TRANS_MGR: {
    id: 'TRANS_MGR',
    name: 'Transportation Manager',
    description: 'Plans shipments, assigns vehicles and drivers, operates Transporeon Carrier/RTV APIs, and tracks deliveries.',
    allowedModules: ['home', 'transportation', 'transporeon', 'logistics-execution', 'sales', 'analytics', 'reports'],
    permissions: {
      createPR: false, approvePR: false, createRFQ: false, createPO: false, approvePO: false,
      postGoodsMovement: false, reverseGoodsMovement: false, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: false, manageTransport: true, manageSales: false, manageProduction: false,
      runMRP: false, manageQuality: false, manageReturns: false, manageMasterData: false, administerSystem: false,
    },
  },
  SALES_MGR: {
    id: 'SALES_MGR',
    name: 'Sales Manager',
    description: 'Manages Sales Orders (VA01), Outbound Deliveries (VL01N), Customer Billing (VF01), and Returns.',
    allowedModules: ['home', 'master-data', 'sales', 'inventory', 'transportation', 'transporeon', 'returns', 'analytics', 'reports'],
    permissions: {
      createPR: false, approvePR: false, createRFQ: false, createPO: false, approvePO: false,
      postGoodsMovement: true, reverseGoodsMovement: false, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: false, manageTransport: false, manageSales: true, manageProduction: false,
      runMRP: false, manageQuality: false, manageReturns: true, manageMasterData: true, administerSystem: false,
    },
  },
  PROD_PLAN: {
    id: 'PROD_PLAN',
    name: 'Production Planner',
    description: 'Manages BOMs, Work Centres, Production Orders (CO01), Demand Forecasting, and MRP (MD01).',
    allowedModules: ['home', 'master-data', 'production', 'demand-planning', 'supply-planning', 'inventory', 'quality', 'reports'],
    permissions: {
      createPR: true, approvePR: false, createRFQ: false, createPO: false, approvePO: false,
      postGoodsMovement: true, reverseGoodsMovement: false, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: false, manageTransport: false, manageSales: false, manageProduction: true,
      runMRP: true, manageQuality: false, manageReturns: false, manageMasterData: true, administerSystem: false,
    },
  },
  FIN_EXEC: {
    id: 'FIN_EXEC',
    name: 'Finance Executive',
    description: 'Performs 3-way Invoice Verification (MIRO), approves invoices, monitors GL postings and AR/AP.',
    allowedModules: ['home', 'finance', 'procurement', 'sales', 'returns', 'analytics', 'reports', 'admin'],
    permissions: {
      createPR: false, approvePR: false, createRFQ: false, createPO: false, approvePO: true,
      postGoodsMovement: false, reverseGoodsMovement: false, verifyInvoice: true, approveInvoice: true,
      manageWarehouse: false, manageTransport: false, manageSales: false, manageProduction: false,
      runMRP: false, manageQuality: false, manageReturns: true, manageMasterData: false, administerSystem: false,
    },
  },
  QUAL_MGR: {
    id: 'QUAL_MGR',
    name: 'Quality Manager',
    description: 'Conducts incoming, in-process, and final inspections, manages defects and QI stock release.',
    allowedModules: ['home', 'quality', 'inventory', 'procurement', 'production', 'returns', 'supplier-management', 'reports'],
    permissions: {
      createPR: false, approvePR: false, createRFQ: false, createPO: false, approvePO: false,
      postGoodsMovement: true, reverseGoodsMovement: false, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: false, manageTransport: false, manageSales: false, manageProduction: false,
      runMRP: false, manageQuality: true, manageReturns: true, manageMasterData: false, administerSystem: false,
    },
  },
  SC_ANALYST: {
    id: 'SC_ANALYST',
    name: 'Supply Chain Analyst',
    description: 'Monitors Control Tower KPIs, Demand Planning, Scenario Simulations, and AI Insights.',
    allowedModules: ['home', 'analytics', 'demand-planning', 'supply-planning', 'inventory', 'supplier-management', 'transportation', 'transporeon', 'reports'],
    permissions: {
      createPR: true, approvePR: false, createRFQ: false, createPO: false, approvePO: false,
      postGoodsMovement: false, reverseGoodsMovement: false, verifyInvoice: false, approveInvoice: false,
      manageWarehouse: false, manageTransport: false, manageSales: false, manageProduction: false,
      runMRP: true, manageQuality: false, manageReturns: false, manageMasterData: false, administerSystem: false,
    },
  },
};
