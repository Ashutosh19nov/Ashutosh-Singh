export type ModuleId =
  | 'home'
  | 'master-data'
  | 'procurement'
  | 'inventory'
  | 'warehouse'
  | 'transportation'
  | 'sales'
  | 'production'
  | 'demand-planning'
  | 'supply-planning'
  | 'supplier-management'
  | 'quality'
  | 'returns'
  | 'logistics-execution'
  | 'analytics'
  | 'finance'
  | 'reports'
  | 'admin'
  | 'transporeon';

export type ApprovalStatus =
  | 'Draft'
  | 'Submitted'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Cancelled';

export type MaterialCategory =
  | 'Raw Materials'
  | 'Finished Goods'
  | 'Semi-Finished Goods'
  | 'Packaging Materials'
  | 'Spare Parts'
  | 'Consumables'
  | 'MRO';

export type MovementType = '101' | '102' | '201' | '261' | '301' | '311' | '551';

export type ShipmentStatus =
  | 'Created'
  | 'Planned'
  | 'Vehicle Assigned'
  | 'Picked Up'
  | 'In Transit'
  | 'At Transit Hub'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Delayed'
  | 'Cancelled';

export type RoleId =
  | 'SYS_ADMIN'
  | 'PROC_MGR'
  | 'PURCH_EXEC'
  | 'INV_MGR'
  | 'WH_MGR'
  | 'LOG_MGR'
  | 'TRANS_MGR'
  | 'SALES_MGR'
  | 'PROD_PLAN'
  | 'FIN_EXEC'
  | 'QUAL_MGR'
  | 'SC_ANALYST';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  description: string;
  allowedModules: ModuleId[];
  permissions: {
    createPR: boolean;
    approvePR: boolean;
    createRFQ: boolean;
    createPO: boolean;
    approvePO: boolean;
    postGoodsMovement: boolean;
    reverseGoodsMovement: boolean;
    verifyInvoice: boolean;
    approveInvoice: boolean;
    manageWarehouse: boolean;
    manageTransport: boolean;
    manageSales: boolean;
    manageProduction: boolean;
    runMRP: boolean;
    manageQuality: boolean;
    manageReturns: boolean;
    manageMasterData: boolean;
    administerSystem: boolean;
  };
}

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  email: string;
  roleId: RoleId;
  plantId: string;
  department: string;
  active: boolean;
  lastLogin: string;
}

export interface OrgEntity {
  id: string;
  type:
    | 'Client'
    | 'Company'
    | 'Company Code'
    | 'Plant'
    | 'Storage Location'
    | 'Purchasing Organization'
    | 'Purchasing Group'
    | 'Sales Organization'
    | 'Distribution Channel'
    | 'Division'
    | 'Shipping Point'
    | 'Warehouse Number'
    | 'Loading Point';
  code: string;
  name: string;
  parentCode?: string;
  location?: string;
  currency?: string;
  status: 'Active' | 'Inactive';
}

export interface Material {
  materialNumber: string;
  description: string;
  materialType: 'ROH' | 'FERT' | 'HALB' | 'VERP' | 'ERSA' | 'HIBE' | 'NLAG';
  category: MaterialCategory;
  materialGroup: string;
  baseUom: string;
  purchasingUnit: string;
  plantCode: string;
  storageLocation: string;
  valuationClass: string;
  standardPrice: number;
  movingAveragePrice: number;
  reorderLevel: number;
  safetyStock: number;
  maximumStock: number;
  minimumStock: number;
  leadTimeDays: number;
  abcClass: 'A' | 'B' | 'C';
  fsnClass: 'F' | 'S' | 'N';
  xyzClass: 'X' | 'Y' | 'Z';
  hmlClass: 'H' | 'M' | 'L';
  sdeClass: 'S' | 'D' | 'E';
  vedClass: 'V' | 'E' | 'D';
  batchNumber: string;
  shelfLifeDays: number;
  preferredVendorCode: string;
  storageConditions: string;
  dailyDemandAvg: number;
}

export interface Vendor {
  vendorCode: string;
  name: string;
  address: string;
  city: string;
  gstin: string;
  contactPerson: string;
  email: string;
  phone: string;
  paymentTerms: string;
  creditPeriodDays: number;
  leadTimeDays: number;
  vendorRating: number;
  deliveryPerformance: number;
  qualityPerformance: number;
  status: 'Active' | 'On Hold' | 'Blocked';
  bankName: string;
  accountNumber: string;
  ifsc: string;
}

export interface Customer {
  customerId: string;
  name: string;
  billingAddress: string;
  shippingAddress: string;
  city: string;
  gstin: string;
  contactPerson: string;
  email: string;
  phone: string;
  paymentTerms: string;
  creditLimit: number;
  creditUsed: number;
  category: 'OEM' | 'Distributor' | 'Retailer' | 'Export' | 'Government';
  deliveryPreference: 'Standard Road' | 'Express Freight' | 'Customer Pickup' | 'Dedicated Fleet';
}

export interface PurchaseRequisition {
  prNumber: string;
  documentDate: string;
  materialNumber: string;
  materialDescription: string;
  quantity: number;
  unit: string;
  deliveryDate: string;
  plantCode: string;
  storageLocation: string;
  purchasingGroup: string;
  estimatedPrice: number;
  accountAssignment: 'Stock' | 'Cost Centre' | 'Production Order';
  costCentre: string;
  requester: string;
  approvalStatus: ApprovalStatus;
  linkedRfqNumber?: string;
  linkedPoNumber?: string;
  notes?: string;
}

export interface RFQ {
  rfqNumber: string;
  createdDate: string;
  prNumber?: string;
  materialNumber: string;
  materialDescription: string;
  quantity: number;
  unit: string;
  plantCode: string;
  deadlineDate: string;
  invitedVendorCodes: string[];
  status: 'Open' | 'Sent' | 'Quotations Received' | 'Awarded' | 'Closed';
  awardedVendorCode?: string;
  linkedPoNumber?: string;
}

export interface VendorQuotation {
  id: string;
  rfqNumber: string;
  vendorCode: string;
  vendorName: string;
  quotedPrice: number;
  deliveryDays: number;
  paymentTerms: string;
  qualityRating: number;
  reliabilityScore: number;
  transportationCost: number;
  totalProcurementCost: number;
  submittedDate: string;
  status: 'Pending' | 'Received' | 'Selected' | 'Rejected';
}

export interface PurchaseOrder {
  poNumber: string;
  documentDate: string;
  vendorCode: string;
  vendorName: string;
  materialNumber: string;
  materialDescription: string;
  quantity: number;
  receivedQuantity: number;
  unit: string;
  unitPrice: number;
  plantCode: string;
  storageLocation: string;
  deliveryDate: string;
  paymentTerms: string;
  freightCharges: number;
  gstPercent: number;
  gstAmount: number;
  totalPoValue: number;
  approvalStatus: ApprovalStatus;
  releaseStatus: 'Not Released' | 'Released' | 'Partially Received' | 'Fully Received' | 'Invoiced';
  linkedPrNumber?: string;
  linkedRfqNumber?: string;
}

export interface GoodsReceipt {
  grNumber: string;
  materialDocNumber: string;
  poNumber: string;
  vendorCode: string;
  materialNumber: string;
  materialDescription: string;
  orderedQuantity: number;
  receivedQuantity: number;
  damagedQuantity: number;
  rejectedQuantity: number;
  acceptedQuantity: number;
  batchNumber: string;
  plantCode: string;
  storageLocation: string;
  postingDate: string;
  grType: 'Full' | 'Partial' | 'Excess' | 'Reversal';
  reversed?: boolean;
  postedBy: string;
}

export interface VendorInvoice {
  invoiceNumber: string;
  vendorInvoiceRef: string;
  poNumber: string;
  grNumber: string;
  vendorCode: string;
  vendorName: string;
  materialNumber: string;
  poQuantity: number;
  grQuantity: number;
  invoicedQuantity: number;
  poUnitPrice: number;
  invoicedUnitPrice: number;
  subtotal: number;
  gstAmount: number;
  totalInvoiceAmount: number;
  quantityVariance: number;
  priceVariance: number;
  matchStatus: 'Matched' | 'Quantity Mismatch' | 'Price Mismatch' | 'Both Mismatch';
  approvalStatus: ApprovalStatus;
  postingDate: string;
}

export interface InventoryRecord {
  id: string;
  materialNumber: string;
  plantCode: string;
  storageLocation: string;
  unrestrictedStock: number;
  qualityInspectionStock: number;
  blockedStock: number;
  reservedStock: number;
  inTransitStock: number;
  batchNumber: string;
  expiryDate: string;
  lastMovementDate: string;
  ageDays: number;
  serialNumbers?: string[];
}

export interface MaterialDocument {
  docNumber: string;
  movementType: MovementType;
  movementDescription: string;
  materialNumber: string;
  materialDescription: string;
  quantity: number;
  unit: string;
  plantCode: string;
  storageLocation: string;
  targetPlantCode?: string;
  targetStorageLocation?: string;
  referenceDoc?: string;
  costCentre?: string;
  batchNumber: string;
  postingDate: string;
  postedBy: string;
  value: number;
}

export interface StorageBin {
  binCode: string;
  warehouseNumber: string;
  storageType: string;
  storageSection: string;
  activityArea: string;
  maxCapacity: number;
  occupiedCapacity: number;
  materialNumber?: string;
  quantity: number;
  handlingUnit?: string;
  batchNumber?: string;
  strategy: 'FIFO' | 'FEFO';
  expiryDate?: string;
}

export interface WarehouseTask {
  taskNumber: string;
  warehouseOrderNumber: string;
  warehouseNumber: string;
  taskType: 'Putaway' | 'Picking' | 'Packing' | 'Staging' | 'Loading' | 'Dispatch' | 'Bin-to-Bin';
  materialNumber: string;
  materialDescription: string;
  quantity: number;
  sourceBin: string;
  destinationBin: string;
  handlingUnit: string;
  batchNumber: string;
  referenceDoc?: string;
  assignedTo: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'In Progress' | 'Completed';
  createdAt: string;
  barcode: string;
}

export interface Vehicle {
  vehicleNumber: string;
  vehicleType: '20ft Container' | '32ft MXL Truck' | '14ft LCV' | 'Flatbed Trailer' | 'Refrigerated Van';
  capacityTons: number;
  registrationNumber: string;
  driverName: string;
  driverPhone: string;
  fuelType: 'Diesel' | 'CNG' | 'Electric';
  status: 'Available' | 'Assigned' | 'In Transit' | 'Maintenance';
  maintenanceStatus: 'Optimal' | 'Due Soon' | 'Under Service';
  allocatedTransporeonId?: string;
}

export interface ShipmentTrackingPoint {
  timestamp: string;
  location: string;
  status: string;
  milestone?: string;
  latitude?: number;
  longitude?: number;
  source: 'SAP' | 'Transporeon' | 'Demo';
}

export interface Shipment {
  shipmentId: string;
  salesOrderNumber?: string;
  deliveryNumber?: string;
  sourceLocation: string;
  destination: string;
  distanceKm: number;
  transporter: string;
  vehicleNumber: string;
  driverName: string;
  dispatchDate: string;
  expectedDeliveryDate: string;
  actualDeliveryDate?: string;
  freightCost: number;
  totalUnits: number;
  loadUtilizationPct: number;
  status: ShipmentStatus;
  routeName: string;
  currentCheckpoint: string;
  transporeonTransportId?: string;
  transporeonAssignmentStatus?: string;
  transporeonEta?: string;
  transporeonLastTrackingUpdate?: string;
  transporeonLatitude?: number;
  transporeonLongitude?: number;
  trackingHistory?: ShipmentTrackingPoint[];
}

export interface SalesOrder {
  salesOrderNumber: string;
  orderDate: string;
  customerId: string;
  customerName: string;
  materialNumber: string;
  materialDescription: string;
  quantity: number;
  sellingPrice: number;
  totalValue: number;
  deliveryDate: string;
  shippingPoint: string;
  plantCode: string;
  paymentTerms: string;
  atpConfirmed: boolean;
  inventoryReserved: boolean;
  orderStatus: 'Created' | 'Confirmed' | 'Delivery Created' | 'Goods Issued' | 'Invoiced' | 'Delivered' | 'Cancelled';
  linkedDeliveryNumber?: string;
  linkedInvoiceNumber?: string;
}

export interface OutboundDelivery {
  deliveryNumber: string;
  salesOrderNumber: string;
  customerId: string;
  customerName: string;
  materialNumber: string;
  materialDescription: string;
  deliveryQuantity: number;
  pickedQuantity: number;
  packed: boolean;
  pgiPosted: boolean;
  shippingPoint: string;
  plantCode: string;
  storageLocation: string;
  plannedDeliveryDate: string;
  status: 'Created' | 'Picking' | 'Packed' | 'PGI Posted' | 'In Transit' | 'Delivered';
  linkedShipmentId?: string;
}

export interface BillingDocument {
  billingNumber: string;
  deliveryNumber: string;
  salesOrderNumber: string;
  customerId: string;
  customerName: string;
  materialNumber: string;
  quantity: number;
  netValue: number;
  discountAmount: number;
  freightAmount: number;
  gstAmount: number;
  totalInvoiceAmount: number;
  billingDate: string;
  paymentStatus: 'Pending' | 'Partially Paid' | 'Paid' | 'Overdue';
}

export interface WorkCentre {
  code: string;
  name: string;
  plantCode: string;
  capacityHoursPerDay: number;
  utilizedHoursPerDay: number;
  hourlyRate: number;
}

export interface BOMComponent {
  componentMaterialNumber: string;
  componentDescription: string;
  quantityPerUnit: number;
  unit: string;
}

export interface BillOfMaterials {
  bomId: string;
  finishedMaterialNumber: string;
  finishedDescription: string;
  plantCode: string;
  baseQuantity: number;
  routingSteps: string[];
  workCentreCode: string;
  components: BOMComponent[];
}

export interface ProductionOrder {
  orderNumber: string;
  materialNumber: string;
  materialDescription: string;
  plantCode: string;
  storageLocation: string;
  workCentreCode: string;
  plannedQuantity: number;
  confirmedQuantity: number;
  startDate: string;
  endDate: string;
  status: 'Planned' | 'Released' | 'Components Issued' | 'Confirmed' | 'Completed';
  componentsRequired: {
    materialNumber: string;
    description: string;
    requiredQty: number;
    availableQty: number;
    issuedQty: number;
  }[];
  mrpGenerated?: boolean;
}

export interface DemandHistoryPoint {
  period: string; // YYYY-MM
  materialNumber: string;
  actualDemand: number;
  forecastedDemand: number;
}

export interface InspectionLot {
  lotNumber: string;
  inspectionType: 'Incoming' | 'In-Process' | 'Final';
  referenceDoc: string;
  materialNumber: string;
  materialDescription: string;
  vendorCode?: string;
  plantCode: string;
  batchNumber: string;
  lotQuantity: number;
  inspectedQuantity: number;
  defectiveQuantity: number;
  defectNotes: string;
  qualityScore: number;
  decision: 'Pending' | 'Accepted (Unrestricted)' | 'Rejected (Blocked)' | 'Partial Release';
  inspectionDate: string;
  inspector: string;
}

export interface QualityNotification {
  notificationId: string;
  lotNumber: string;
  materialNumber: string;
  vendorCode?: string;
  severity: 'Critical' | 'Major' | 'Minor';
  issueSummary: string;
  status: 'Open' | 'Root Cause Analysis' | 'Closed';
  createdDate: string;
}

export interface ReturnOrder {
  rmaNumber: string;
  returnType: 'Customer Return' | 'Vendor Return';
  referenceDoc: string;
  partyId: string;
  partyName: string;
  materialNumber: string;
  materialDescription: string;
  quantity: number;
  reason: string;
  returnDeliveryNumber: string;
  qiDisposition: 'Pending Inspection' | 'Reusable Stock' | 'Repairable Stock' | 'Scrap Stock';
  resolution: 'Pending' | 'Refund Processed' | 'Replacement Issued' | 'Vendor Credit Note';
  resolutionValue: number;
  createdDate: string;
  status: 'Open' | 'Received' | 'Inspected' | 'Resolved';
}

export interface GLPosting {
  journalId: string;
  postingDate: string;
  referenceDoc: string;
  documentType: 'WE (Goods Receipt)' | 'RE (Vendor Invoice)' | 'WA (Goods Issue)' | 'WL (Delivery PGI)' | 'RV (Customer Billing)';
  debitAccount: string;
  creditAccount: string;
  amount: number;
  costCentre?: string;
  plantCode: string;
  description: string;
}

export interface ApprovalWorkflowItem {
  id: string;
  documentType:
    | 'Purchase Requisition'
    | 'Purchase Order'
    | 'Goods Movement Reversal'
    | 'Inventory Adjustment'
    | 'Vendor Invoice'
    | 'Customer Credit';
  documentNumber: string;
  requester: string;
  approverRole: RoleId;
  submissionDate: string;
  amount: number;
  status: ApprovalStatus;
  comments: string;
  history: {
    timestamp: string;
    actor: string;
    action: string;
    comment: string;
  }[];
}

export interface NotificationItem {
  id: string;
  category:
    | 'Low Inventory'
    | 'Stockout Risk'
    | 'Overstock'
    | 'Pending PR'
    | 'Pending PO'
    | 'Delayed Supplier'
    | 'Delayed Shipment'
    | 'Expiring Batch'
    | 'Quality Rejection'
    | 'Pending WM Task'
    | 'Invoice Mismatch';
  severity: 'High' | 'Medium' | 'Low';
  title: string;
  message: string;
  referenceDoc?: string;
  targetModule: ModuleId;
  createdAt: string;
  read: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  tcode: string;
  action: string;
  documentNumber: string;
  details: string;
}

export interface AIRecommendation {
  id: string;
  title: string;
  category: 'Inventory' | 'Procurement' | 'Supplier' | 'Transportation' | 'Demand';
  impact: string;
  rationale: string;
  suggestedActionType: 'CREATE_PR' | 'SWITCH_ROUTE' | 'EXPEDITE_PO' | 'ADJUST_SAFETY_STOCK' | 'ADVISORY';
  payload?: {
    materialNumber?: string;
    quantity?: number;
    plantCode?: string;
    shipmentId?: string;
    vendorCode?: string;
  };
  status: 'Pending' | 'Accepted' | 'Rejected';
  createdAt: string;
}

export interface TCodeDefinition {
  code: string;
  title: string;
  module: ModuleId;
  subTab?: string;
  mode?: 'create' | 'change' | 'display' | 'report';
  category: 'Procurement' | 'Inventory' | 'Sales & Distribution' | 'Production & MRP';
  description: string;
}

export type TransporeonEnvironment = 'test' | 'production';
export type TransporeonAuthMethod = 'oauth2_client_credentials' | 'http_basic';

export type TransporeonMilestoneStage =
  | 'Transport Created'
  | 'Transport Accepted'
  | 'Vehicle Assigned'
  | 'Vehicle Allocated'
  | 'Picked Up'
  | 'In Transit'
  | 'Near Destination'
  | 'Delivered';

export interface TransporeonPublicConfig {
  environment: TransporeonEnvironment;
  carrierBaseUrl: string;
  visibilityBaseUrl: string;
  carrierAuthMethod: TransporeonAuthMethod;
  visibilityAuthMethod: TransporeonAuthMethod;
  oauthTokenUrl: string;
  carrierClientIdMasked: string;
  rtvClientIdMasked: string;
  carrierCredentialsConfigured: boolean;
  rtvCredentialsConfigured: boolean;
  accessTokenStatus: 'Not Acquired' | 'Active' | 'Expired';
  tokenMaskedPreview: string;
  tokenExpiry: string | null;
  connectionStatus: 'Connected' | 'Auth Required' | 'Error' | 'Disconnected';
  lastSuccessfulSync: string | null;
  lastFailedRequest: string | null;
  lastErrorDetail: string | null;
  autoSyncIntervalSec: number;
  demoMode: boolean;
  webhookEndpointUrl: string;
}

export interface TransporeonTransportOrder {
  transportId: string;
  transportReference: string;
  shipper: string;
  carrier: string;
  pickupLocation: string;
  deliveryLocation: string;
  pickupDate: string;
  deliveryDate: string;
  materialDescription: string;
  cargoQuantity: number;
  cargoUnit: string;
  weightKg: number;
  volumeCbm: number;
  transportMode: string;
  vehicleRequirements: string;
  freightInformation: string;
  freightCost: number;
  currency: string;
  transportStatus: string;
  acceptanceStatus: 'Pending Offer' | 'Accepted' | 'Declined';
  rejectionReasonQualifier?: string;
  rejectionReasonComment?: string;
  apiResponseReference?: string;
  transactionTimestamp?: string;
  linkedSapShipmentId?: string;
  internalLogisticsRef?: string;
  assignmentStatus: 'Unassigned' | 'Assigned' | 'Allocated' | 'In Execution' | 'Completed';
  allocatedVehicleNumber?: string;
  allocatedRegistrationNumber?: string;
  allocatedDriverName?: string;
  allocationStatus: 'Not Allocated' | 'Allocated' | 'Deallocated';
  currentLocation?: string;
  latitude?: number;
  longitude?: number;
  eta?: string;
  lastTrackingUpdate?: string;
  milestoneStage: TransporeonMilestoneStage;
  trackingHistory: ShipmentTrackingPoint[];
  sourceMode: 'live' | 'demo' | 'sap_mapped';
  lastSyncedAt: string;
  rawPayload?: Record<string, unknown>;
}

export interface TransporeonAllocationRecord {
  id: string;
  transportId: string;
  identifierType: string;
  identifierValue: string;
  vehicleNumber: string;
  registrationNumber: string;
  driverName: string;
  action: 'ALLOCATE' | 'DEALLOCATE' | 'CLEAR';
  status: 'Success' | 'Failed';
  apiResponseRef: string;
  timestamp: string;
  sourceMode: 'live' | 'demo';
  notes?: string;
}

export interface TransporeonSyncRecord {
  syncId: string;
  mode: 'ALL_TRANSPORTS' | 'ASSIGNED_TRANSPORTS' | 'SHIPMENT_VISIBILITY' | 'SELECTED_TRANSPORT' | 'WEBHOOK_PUSH';
  endpoint: string;
  requestTimestamp: string;
  responseTimestamp: string;
  httpStatusCode: number;
  status: 'Success' | 'Partial' | 'Failed';
  recordsReceived: number;
  recordsUpdated: number;
  recordsFailed: number;
  errorDescription?: string;
  sourceMode: 'live' | 'demo';
}

export interface TransporeonApiLog {
  requestId: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  requestTime: string;
  responseTime: string;
  httpStatusCode: number;
  responseMessage: string;
  transactionRef?: string;
  success: boolean;
  retryable: boolean;
  retriedCount: number;
  sourceMode: 'live' | 'demo';
  payloadSummary?: string;
  retryAction?: {
    operation: 'TEST_CONNECTION' | 'FETCH_TRANSPORTS' | 'ACCEPT_NTO' | 'DECLINE_NTO' | 'ALLOCATE_VEHICLE' | 'DEALLOCATE_VEHICLE' | 'CLEAR_ALLOCATION' | 'SEND_STATUS';
    body: Record<string, unknown>;
  };
}

export interface TransporeonTestResult {
  testId: string;
  name: string;
  endpoint: string;
  inputParameters: string;
  expectedResult: string;
  actualResult: string;
  httpStatusCode: number;
  status: 'Pass' | 'Fail' | 'Not Run';
  mode: 'Live API' | 'Demo Mock Mode';
  executedAt: string;
}

export interface ERPState {
  orgEntities: OrgEntity[];
  materials: Material[];
  vendors: Vendor[];
  customers: Customer[];
  purchaseRequisitions: PurchaseRequisition[];
  rfqs: RFQ[];
  vendorQuotations: VendorQuotation[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  vendorInvoices: VendorInvoice[];
  inventory: InventoryRecord[];
  materialDocuments: MaterialDocument[];
  storageBins: StorageBin[];
  warehouseTasks: WarehouseTask[];
  vehicles: Vehicle[];
  shipments: Shipment[];
  salesOrders: SalesOrder[];
  outboundDeliveries: OutboundDelivery[];
  billingDocuments: BillingDocument[];
  workCentres: WorkCentre[];
  boms: BillOfMaterials[];
  productionOrders: ProductionOrder[];
  demandHistory: DemandHistoryPoint[];
  inspectionLots: InspectionLot[];
  qualityNotifications: QualityNotification[];
  returnOrders: ReturnOrder[];
  glPostings: GLPosting[];
  approvals: ApprovalWorkflowItem[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  aiRecommendations: AIRecommendation[];
  users: UserAccount[];
  activeUserId: string;
  transporeonTransports: TransporeonTransportOrder[];
  transporeonAllocations: TransporeonAllocationRecord[];
  transporeonSyncHistory: TransporeonSyncRecord[];
  transporeonApiLogs: TransporeonApiLog[];
  transporeonTestResults: TransporeonTestResult[];
}
