import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialERPState } from '../data/seedData';
import { ROLE_DEFINITIONS, TCODE_REGISTRY } from '../data/tcodeRegistry';
import {
  AIRecommendation,
  ApprovalStatus,
  ApprovalWorkflowItem,
  AuditLogEntry,
  BillingDocument,
  Customer,
  ERPState,
  GoodsReceipt,
  InspectionLot,
  Material,
  MaterialDocument,
  ModuleId,
  MovementType,
  NotificationItem,
  OrgEntity,
  OutboundDelivery,
  ProductionOrder,
  PurchaseOrder,
  PurchaseRequisition,
  ReturnOrder,
  RFQ,
  RoleDefinition,
  SalesOrder,
  Shipment,
  ShipmentStatus,
  TransporeonAuthMethod,
  TransporeonEnvironment,
  TransporeonMilestoneStage,
  TransporeonPublicConfig,
  TransporeonTestResult,
  UserAccount,
  Vehicle,
  Vendor,
  VendorInvoice,
  VendorQuotation,
  WarehouseTask,
} from '../types/erp';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  detail?: string;
}

interface ERPContextValue {
  state: ERPState;
  loading: boolean;
  activeUser: UserAccount;
  activeRole: RoleDefinition;
  isLoggedIn: boolean;
  activeModule: ModuleId;
  activeSubTab: string;
  activeMode: 'list' | 'create' | 'change' | 'display' | 'report';
  activeTCode: string;
  selectedDocId: string | null;
  darkMode: boolean;
  aiDrawerOpen: boolean;
  toasts: ToastMessage[];
  setDarkMode: (val: boolean) => void;
  setAiDrawerOpen: (val: boolean) => void;
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], title: string, detail?: string) => void;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  switchUser: (userId: string) => void;
  navigateToModule: (
    module: ModuleId,
    subTab?: string,
    mode?: 'list' | 'create' | 'change' | 'display' | 'report',
    docId?: string | null
  ) => void;
  navigateToTCode: (code: string, docId?: string | null) => boolean;
  resetDemoData: () => Promise<void>;

  // Master Data CRUD
  saveOrgEntity: (entity: OrgEntity) => void;
  deleteOrgEntity: (id: string) => void;
  saveMaterial: (mat: Material, isNew: boolean) => void;
  deleteMaterial: (materialNumber: string) => void;
  saveVendor: (vnd: Vendor, isNew: boolean) => void;
  saveCustomer: (cust: Customer, isNew: boolean) => void;

  // Procurement (MM)
  createPR: (pr: Omit<PurchaseRequisition, 'prNumber' | 'documentDate' | 'approvalStatus'> & { submitImmediately?: boolean }) => PurchaseRequisition | null;
  updatePR: (pr: PurchaseRequisition) => void;
  deletePR: (prNumber: string) => void;
  submitPR: (prNumber: string) => void;
  createRFQ: (input: { prNumber?: string; materialNumber: string; quantity: number; plantCode: string; deadlineDate: string; invitedVendorCodes: string[] }) => RFQ | null;
  recordQuotation: (input: { rfqNumber: string; vendorCode: string; quotedPrice: number; deliveryDays: number; transportationCost: number }) => void;
  awardQuotationToPO: (rfqNumber: string, quotationId: string) => PurchaseOrder | null;
  createPO: (input: { vendorCode: string; materialNumber: string; quantity: number; unitPrice: number; plantCode: string; storageLocation: string; deliveryDate: string; freightCharges: number; linkedPrNumber?: string; linkedRfqNumber?: string }) => PurchaseOrder | null;
  updatePO: (po: PurchaseOrder) => void;
  releasePO: (poNumber: string) => void;
  postGoodsReceipt: (input: { poNumber: string; receivedQuantity: number; damagedQuantity: number; rejectedQuantity: number; batchNumber: string; storageLocation: string; allowExcess?: boolean }) => GoodsReceipt | null;
  reverseGoodsReceipt: (grNumber: string) => void;
  createVendorInvoice: (input: { poNumber: string; grNumber: string; vendorInvoiceRef: string; invoicedQuantity: number; invoicedUnitPrice: number }) => VendorInvoice | null;

  // Inventory
  postStockMovement: (input: {
    movementType: MovementType;
    materialNumber: string;
    quantity: number;
    plantCode: string;
    storageLocation: string;
    targetPlantCode?: string;
    targetStorageLocation?: string;
    referenceDoc?: string;
    costCentre?: string;
    batchNumber?: string;
  }) => MaterialDocument | null;
  adjustInventoryStock: (materialNumber: string, plantCode: string, newUnrestricted: number, reason: string) => void;

  // Warehouse
  createWarehouseTask: (input: Omit<WarehouseTask, 'taskNumber' | 'warehouseOrderNumber' | 'status' | 'createdAt' | 'barcode'>) => WarehouseTask;
  advanceWarehouseTask: (taskNumber: string) => void;
  binToBinTransfer: (materialNumber: string, sourceBin: string, destinationBin: string, quantity: number) => void;

  // Sales & Distribution
  createSalesOrder: (input: { customerId: string; materialNumber: string; quantity: number; sellingPrice: number; deliveryDate: string; plantCode: string; reserveInventory: boolean }) => SalesOrder | null;
  updateSalesOrder: (so: SalesOrder) => void;
  createOutboundDelivery: (salesOrderNumber: string) => OutboundDelivery | null;
  advanceOutboundDelivery: (deliveryNumber: string, action: 'pick' | 'pack' | 'pgi') => void;
  createBillingDocument: (deliveryNumber: string, discountPercent: number, freightAmount: number) => BillingDocument | null;
  markBillingPaid: (billingNumber: string) => void;

  // Transportation
  saveVehicle: (vehicle: Vehicle, isNew: boolean) => void;
  createShipment: (input: Omit<Shipment, 'shipmentId' | 'status' | 'currentCheckpoint'>) => Shipment;
  updateShipmentStatus: (shipmentId: string, status: ShipmentStatus, checkpoint?: string) => void;

  // Production & MRP
  createProductionOrder: (input: { materialNumber: string; plannedQuantity: number; startDate: string; endDate: string }) => ProductionOrder | null;
  advanceProductionOrder: (orderNumber: string, action: 'release' | 'issue' | 'confirm' | 'complete') => void;
  runMRP: (singleMaterialNumber?: string) => { shortages: number; prsCreated: number };

  // Quality & Returns
  evaluateInspectionLot: (lotNumber: string, inspectedQty: number, defectiveQty: number, decision: InspectionLot['decision'], notes: string) => void;
  createReturnOrder: (input: { returnType: ReturnOrder['returnType']; referenceDoc: string; partyId: string; materialNumber: string; quantity: number; reason: string }) => ReturnOrder | null;
  processReturnOrder: (rmaNumber: string, disposition: ReturnOrder['qiDisposition'], resolution: ReturnOrder['resolution']) => void;

  // Approvals, Notifications, AI, Demand
  decideApproval: (workflowId: string, decision: 'Approved' | 'Rejected', comment: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addDemandPoints: (materialNumber: string, rows: { period: string; actualDemand: number }[]) => void;
  addAIRecommendations: (recs: Omit<AIRecommendation, 'id' | 'status' | 'createdAt'>[]) => void;
  handleAIRecommendation: (id: string, decision: 'Accepted' | 'Rejected') => void;

  // Transporeon Integration
  transporeonConfig: TransporeonPublicConfig | null;
  refreshTransporeonConfig: () => Promise<void>;
  saveTransporeonConfig: (input: {
    environment?: TransporeonEnvironment;
    carrierAuthMethod?: TransporeonAuthMethod;
    visibilityAuthMethod?: TransporeonAuthMethod;
    oauthTokenUrl?: string;
    carrierClientId?: string;
    carrierClientSecret?: string;
    carrierUsername?: string;
    carrierPassword?: string;
    rtvClientId?: string;
    rtvClientSecret?: string;
    webhookSecret?: string;
    autoSyncIntervalSec?: number;
    demoMode?: boolean;
  }) => Promise<boolean>;
  testTransporeonConnection: () => Promise<{ ok: boolean; status: number; message: string }>;
  fetchTransporeonTransports: (filters?: {
    status?: string;
    pickup_date?: string;
    delivery_date?: string;
    transport_id?: string;
    mode?: 'ALL_TRANSPORTS' | 'ASSIGNED_TRANSPORTS' | 'SELECTED_TRANSPORT';
  }) => Promise<boolean>;
  acceptTransporeonTransport: (transportId: string, schedulerEmail?: string) => Promise<boolean>;
  declineTransporeonTransport: (
    transportId: string,
    reasonQualifier: string,
    reasonComment: string,
    schedulerEmail?: string
  ) => Promise<boolean>;
  assignSapShipmentToTransporeon: (
    transportId: string,
    sapShipmentId: string,
    internalLogisticsRef?: string
  ) => Promise<boolean>;
  mapSapShipmentToTransporeon: (shipmentId: string) => Promise<boolean>;
  allocateVehicleToTransporeon: (
    action: 'allocate' | 'deallocate' | 'clear',
    input: {
      identifier_type: string;
      identifier_value: string;
      transport_id: string;
      vehicle_number: string;
      registration_number: string;
      driver_name?: string;
      driver_phone?: string;
      reason?: string;
    }
  ) => Promise<boolean>;
  sendTransporeonStatusUpdate: (input: {
    identifier_type: string;
    identifier_value: string;
    transport_id: string;
    vehicle_number: string;
    license_plate: string;
    latitude?: number;
    longitude?: number;
    current_location: string;
    eta?: string;
    milestone: TransporeonMilestoneStage;
    delivery_status: string;
  }) => Promise<boolean>;
  syncTransporeon: (
    mode: 'ALL_TRANSPORTS' | 'ASSIGNED_TRANSPORTS' | 'SHIPMENT_VISIBILITY' | 'SELECTED_TRANSPORT',
    transportId?: string
  ) => Promise<boolean>;
  retryTransporeonRequest: (requestId: string) => Promise<boolean>;
  runTransporeonTests: (mode: 'live' | 'demo') => Promise<TransporeonTestResult[]>;
  simulateWebhookPush: (payload: Record<string, unknown>) => Promise<boolean>;
}

const ERPContext = createContext<ERPContextValue | null>(null);

const MOVEMENT_LABELS: Record<MovementType, string> = {
  '101': 'Goods Receipt against PO',
  '102': 'Reversal of Goods Receipt',
  '201': 'Goods Issue to Cost Centre',
  '261': 'Goods Issue to Production Order',
  '301': 'Plant-to-Plant Transfer',
  '311': 'Storage Location Transfer',
  '551': 'Scrapping',
};

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ERPState>(() => createInitialERPState());
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [activeModule, setActiveModule] = useState<ModuleId>('home');
  const [activeSubTab, setActiveSubTab] = useState<string>('overview');
  const [activeMode, setActiveMode] = useState<'list' | 'create' | 'change' | 'display' | 'report'>('list');
  const [activeTCode, setActiveTCode] = useState<string>('HOME');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [transporeonConfig, setTransporeonConfig] = useState<TransporeonPublicConfig | null>(null);

  const today = '2026-11-30';

  const notify = useCallback((type: ToastMessage['type'], title: string, detail?: string) => {
    const id = `TST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, detail }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const refreshTransporeonConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/transporeon/config');
      if (res.ok) {
        const cfg = (await res.json()) as TransporeonPublicConfig;
        setTransporeonConfig(cfg);
      }
    } catch {
      // Ignore network hiccup
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    fetch('/api/erp/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data && Array.isArray(data.materials)) {
          setState({
            ...data,
            transporeonTransports: data.transporeonTransports ?? [],
            transporeonAllocations: data.transporeonAllocations ?? [],
            transporeonSyncHistory: data.transporeonSyncHistory ?? [],
            transporeonApiLogs: data.transporeonApiLogs ?? [],
            transporeonTestResults: data.transporeonTestResults ?? [],
          });
        }
      })
      .catch(() => {
        // Fallback already initialized
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    refreshTransporeonConfig();
    return () => {
      mounted = false;
    };
  }, [refreshTransporeonConfig]);

  const commitState = useCallback((updater: (prev: ERPState) => ERPState) => {
    setState((prev) => {
      const next = updater(prev);
      fetch('/api/erp/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      }).catch(() => {});
      return next;
    });
  }, []);

  const activeUser = useMemo(
    () => state.users.find((u) => u.id === state.activeUserId) ?? state.users[0],
    [state.users, state.activeUserId]
  );

  const activeRole = useMemo(
    () => ROLE_DEFINITIONS[activeUser?.roleId ?? 'SYS_ADMIN'],
    [activeUser]
  );

  const appendAudit = (
    prev: ERPState,
    tcode: string,
    action: string,
    documentNumber: string,
    details: string
  ): AuditLogEntry[] => {
    const usr = prev.users.find((u) => u.id === prev.activeUserId) ?? prev.users[0];
    const role = ROLE_DEFINITIONS[usr.roleId];
    return [
      {
        id: `AUD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
        timestamp: new Date().toISOString(),
        user: usr.fullName,
        role: role.name,
        tcode,
        action,
        documentNumber,
        details,
      },
      ...prev.auditLogs,
    ].slice(0, 120);
  };

  const loginAsUser = useCallback(
    (userId: string) => {
      commitState((prev) => ({
        ...prev,
        activeUserId: userId,
        users: prev.users.map((u) => (u.id === userId ? { ...u, lastLogin: today } : u)),
        auditLogs: appendAudit(prev, 'SU01', 'User Login', userId, `Signed in as ${userId}`),
      }));
      setIsLoggedIn(true);
      setActiveModule('home');
      setActiveTCode('HOME');
      const usr = state.users.find((u) => u.id === userId);
      if (usr) notify('success', `Signed in as ${usr.fullName}`, ROLE_DEFINITIONS[usr.roleId].name);
    },
    [commitState, notify, state.users]
  );

  const switchUser = useCallback(
    (userId: string) => {
      const usr = state.users.find((u) => u.id === userId);
      if (!usr) return;
      commitState((prev) => ({
        ...prev,
        activeUserId: userId,
        auditLogs: appendAudit(prev, 'SU01', 'Switch User Session', usr.username, `Switched role to ${ROLE_DEFINITIONS[usr.roleId].name}`),
      }));
      const targetRole = ROLE_DEFINITIONS[usr.roleId];
      if (!targetRole.allowedModules.includes(activeModule)) {
        setActiveModule('home');
        setActiveTCode('HOME');
      }
      notify('info', `Active User: ${usr.fullName}`, `Role: ${targetRole.name}`);
    },
    [activeModule, commitState, notify, state.users]
  );

  const logout = useCallback(() => {
    setIsLoggedIn(false);
    notify('info', 'Session Locked', 'Select a role account to sign back into GIM001.');
  }, [notify]);

  const navigateToModule = useCallback(
    (
      module: ModuleId,
      subTab = 'overview',
      mode: 'list' | 'create' | 'change' | 'display' | 'report' = 'list',
      docId: string | null = null
    ) => {
      if (!activeRole.allowedModules.includes(module)) {
        notify('error', 'Authorization Denied (SU53)', `${activeRole.name} does not have access to ${module}.`);
        return;
      }
      setActiveModule(module);
      setActiveSubTab(subTab);
      setActiveMode(mode);
      setSelectedDocId(docId);
      setActiveTCode(module.toUpperCase());
    },
    [activeRole, notify]
  );

  const navigateToTCode = useCallback(
    (code: string, docId: string | null = null): boolean => {
      const clean = code.trim().toUpperCase();
      const found = TCODE_REGISTRY.find((t) => t.code === clean);
      if (!found) {
        notify('error', `Transaction ${clean} not found`, 'Use the T-Code lookup list to select a valid SAP transaction.');
        return false;
      }
      if (!activeRole.allowedModules.includes(found.module)) {
        notify('error', `No authorization for ${found.code}`, `Role ${activeRole.name} cannot access ${found.title}.`);
        return false;
      }
      setActiveModule(found.module);
      setActiveSubTab(found.subTab ?? 'overview');
      setActiveMode(found.mode ?? 'list');
      setSelectedDocId(docId);
      setActiveTCode(found.code);
      notify('info', `Executed ${found.code}`, found.title);
      return true;
    },
    [activeRole, notify]
  );

  const resetDemoData = useCallback(async () => {
    try {
      const res = await fetch('/api/erp/reset', { method: 'POST' });
      if (res.ok) {
        const fresh = (await res.json()) as ERPState;
        setState(fresh);
        notify('success', 'Demo Data Reset', 'Restored all GIM001 master data, transactions, and analytics.');
      }
    } catch {
      const fresh = createInitialERPState();
      setState(fresh);
      notify('success', 'Demo Data Reset', 'Restored default dataset.');
    }
  }, [notify]);

  // Master Data
  const saveOrgEntity = useCallback(
    (entity: OrgEntity) => {
      commitState((prev) => {
        const exists = prev.orgEntities.some((o) => o.id === entity.id);
        const orgEntities = exists
          ? prev.orgEntities.map((o) => (o.id === entity.id ? entity : o))
          : [entity, ...prev.orgEntities];
        return {
          ...prev,
          orgEntities,
          auditLogs: appendAudit(prev, 'OX02', exists ? 'Update Org Entity' : 'Create Org Entity', entity.code, `${entity.type}: ${entity.name}`),
        };
      });
      notify('success', `Saved ${entity.type}`, `${entity.code} — ${entity.name}`);
    },
    [commitState, notify]
  );

  const deleteOrgEntity = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        orgEntities: prev.orgEntities.filter((o) => o.id !== id),
        auditLogs: appendAudit(prev, 'OX02', 'Delete Org Entity', id, 'Removed organizational structure entity'),
      }));
      notify('info', 'Organizational Entity Removed', id);
    },
    [commitState, notify]
  );

  const saveMaterial = useCallback(
    (mat: Material, isNew: boolean) => {
      if (!activeRole.permissions.manageMasterData) {
        notify('error', 'Permission Denied', 'Your role cannot modify Material Master.');
        return;
      }
      commitState((prev) => {
        const materials = isNew
          ? [mat, ...prev.materials]
          : prev.materials.map((m) => (m.materialNumber === mat.materialNumber ? mat : m));
        let inventory = prev.inventory;
        if (isNew && !inventory.some((i) => i.materialNumber === mat.materialNumber)) {
          inventory = [
            {
              id: `INV-${Date.now().toString().slice(-4)}`,
              materialNumber: mat.materialNumber,
              plantCode: mat.plantCode,
              storageLocation: mat.storageLocation,
              unrestrictedStock: 0,
              qualityInspectionStock: 0,
              blockedStock: 0,
              reservedStock: 0,
              inTransitStock: 0,
              batchNumber: mat.batchNumber,
              expiryDate: '2028-11-30',
              lastMovementDate: today,
              ageDays: 0,
            },
            ...inventory,
          ];
        }
        return {
          ...prev,
          materials,
          inventory,
          auditLogs: appendAudit(prev, isNew ? 'MM01' : 'MM02', isNew ? 'Create Material' : 'Change Material', mat.materialNumber, mat.description),
        };
      });
      notify('success', isNew ? `Material ${mat.materialNumber} Created` : `Material ${mat.materialNumber} Updated`, mat.description);
    },
    [activeRole.permissions.manageMasterData, commitState, notify]
  );

  const deleteMaterial = useCallback(
    (materialNumber: string) => {
      commitState((prev) => ({
        ...prev,
        materials: prev.materials.filter((m) => m.materialNumber !== materialNumber),
        inventory: prev.inventory.filter((i) => i.materialNumber !== materialNumber),
        auditLogs: appendAudit(prev, 'MM06', 'Delete Material', materialNumber, 'Flagged and removed material master'),
      }));
      notify('info', `Material ${materialNumber} Deleted`);
    },
    [commitState, notify]
  );

  const saveVendor = useCallback(
    (vnd: Vendor, isNew: boolean) => {
      commitState((prev) => ({
        ...prev,
        vendors: isNew
          ? [vnd, ...prev.vendors]
          : prev.vendors.map((v) => (v.vendorCode === vnd.vendorCode ? vnd : v)),
        auditLogs: appendAudit(prev, 'XK01', isNew ? 'Create Vendor' : 'Update Vendor', vnd.vendorCode, vnd.name),
      }));
      notify('success', isNew ? `Vendor ${vnd.vendorCode} Created` : `Vendor ${vnd.vendorCode} Updated`, vnd.name);
    },
    [commitState, notify]
  );

  const saveCustomer = useCallback(
    (cust: Customer, isNew: boolean) => {
      commitState((prev) => ({
        ...prev,
        customers: isNew
          ? [cust, ...prev.customers]
          : prev.customers.map((c) => (c.customerId === cust.customerId ? cust : c)),
        auditLogs: appendAudit(prev, 'XD01', isNew ? 'Create Customer' : 'Update Customer', cust.customerId, cust.name),
      }));
      notify('success', isNew ? `Customer ${cust.customerId} Created` : `Customer ${cust.customerId} Updated`, cust.name);
    },
    [commitState, notify]
  );

  // Procurement
  const createPR = useCallback(
    (input: Omit<PurchaseRequisition, 'prNumber' | 'documentDate' | 'approvalStatus'> & { submitImmediately?: boolean }) => {
      if (!activeRole.permissions.createPR) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot create Purchase Requisitions.`);
        return null;
      }
      const nextNum = 100001 + state.purchaseRequisitions.length + Math.floor(Math.random() * 50 + 1);
      const prNumber = `PR-${nextNum}`;
      const status: ApprovalStatus = input.submitImmediately ? 'Pending Approval' : 'Draft';
      const newPR: PurchaseRequisition = {
        ...input,
        prNumber,
        documentDate: today,
        approvalStatus: status,
      };
      commitState((prev) => {
        const approvals: ApprovalWorkflowItem[] = input.submitImmediately
          ? [
              {
                id: `WF-${Date.now()}`,
                documentType: 'Purchase Requisition',
                documentNumber: prNumber,
                requester: input.requester,
                approverRole: 'PROC_MGR',
                submissionDate: today,
                amount: input.quantity * input.estimatedPrice,
                status: 'Pending Approval',
                comments: input.notes || 'Submitted via ME51N',
                history: [{ timestamp: today, actor: input.requester, action: 'Submitted', comment: 'ME51N Submission' }],
              },
              ...prev.approvals,
            ]
          : prev.approvals;
        const notifications: NotificationItem[] = input.submitImmediately
          ? [
              {
                id: `NTF-${Date.now()}`,
                category: 'Pending PR',
                severity: 'Medium',
                title: `PR Approval Required: ${prNumber}`,
                message: `${input.materialNumber} (${input.quantity} ${input.unit}) submitted by ${input.requester}.`,
                referenceDoc: prNumber,
                targetModule: 'procurement',
                createdAt: today,
                read: false,
              },
              ...prev.notifications,
            ]
          : prev.notifications;
        return {
          ...prev,
          purchaseRequisitions: [newPR, ...prev.purchaseRequisitions],
          approvals,
          notifications,
          auditLogs: appendAudit(prev, 'ME51N', 'Create Purchase Requisition', prNumber, `${input.materialNumber} x ${input.quantity} (${status})`),
        };
      });
      notify('success', `Purchase Requisition ${prNumber} Created`, `Status: ${status}`);
      return newPR;
    },
    [activeRole, commitState, notify, state.purchaseRequisitions.length]
  );

  const updatePR = useCallback(
    (pr: PurchaseRequisition) => {
      commitState((prev) => ({
        ...prev,
        purchaseRequisitions: prev.purchaseRequisitions.map((p) => (p.prNumber === pr.prNumber ? pr : p)),
        auditLogs: appendAudit(prev, 'ME52N', 'Update Purchase Requisition', pr.prNumber, `Qty ${pr.quantity}, Delivery ${pr.deliveryDate}`),
      }));
      notify('success', `Updated ${pr.prNumber}`);
    },
    [commitState, notify]
  );

  const deletePR = useCallback(
    (prNumber: string) => {
      const target = state.purchaseRequisitions.find((p) => p.prNumber === prNumber);
      if (target && (target.linkedPoNumber || target.approvalStatus === 'Approved')) {
        notify('error', 'Deletion Blocked', 'Approved or PO-linked Purchase Requisitions cannot be deleted.');
        return;
      }
      commitState((prev) => ({
        ...prev,
        purchaseRequisitions: prev.purchaseRequisitions.filter((p) => p.prNumber !== prNumber),
        auditLogs: appendAudit(prev, 'ME52N', 'Delete Purchase Requisition', prNumber, 'Deleted unapproved PR'),
      }));
      notify('info', `Deleted ${prNumber}`);
    },
    [commitState, notify, state.purchaseRequisitions]
  );

  const submitPR = useCallback(
    (prNumber: string) => {
      const pr = state.purchaseRequisitions.find((p) => p.prNumber === prNumber);
      if (!pr) return;
      commitState((prev) => ({
        ...prev,
        purchaseRequisitions: prev.purchaseRequisitions.map((p) =>
          p.prNumber === prNumber ? { ...p, approvalStatus: 'Pending Approval' } : p
        ),
        approvals: [
          {
            id: `WF-${Date.now()}`,
            documentType: 'Purchase Requisition',
            documentNumber: prNumber,
            requester: pr.requester,
            approverRole: 'PROC_MGR',
            submissionDate: today,
            amount: pr.quantity * pr.estimatedPrice,
            status: 'Pending Approval',
            comments: 'Submitted for approval',
            history: [{ timestamp: today, actor: activeUser.fullName, action: 'Submitted', comment: 'ME52N' }],
          },
          ...prev.approvals.filter((a) => a.documentNumber !== prNumber),
        ],
        auditLogs: appendAudit(prev, 'ME52N', 'Submit PR for Approval', prNumber, 'Moved from Draft to Pending Approval'),
      }));
      notify('success', `${prNumber} Submitted for Approval`);
    },
    [activeUser.fullName, commitState, notify, state.purchaseRequisitions]
  );

  const createRFQ = useCallback(
    (input: { prNumber?: string; materialNumber: string; quantity: number; plantCode: string; deadlineDate: string; invitedVendorCodes: string[] }) => {
      if (!activeRole.permissions.createRFQ) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot create RFQs.`);
        return null;
      }
      const mat = state.materials.find((m) => m.materialNumber === input.materialNumber);
      if (!mat) return null;
      const rfqNumber = `RFQ-${600001 + state.rfqs.length + Math.floor(Math.random() * 40 + 1)}`;
      const newRfq: RFQ = {
        rfqNumber,
        createdDate: today,
        prNumber: input.prNumber,
        materialNumber: mat.materialNumber,
        materialDescription: mat.description,
        quantity: input.quantity,
        unit: mat.baseUom,
        plantCode: input.plantCode,
        deadlineDate: input.deadlineDate,
        invitedVendorCodes: input.invitedVendorCodes,
        status: 'Sent',
      };
      // Generate realistic simulated vendor responses if desired, or let ME47 enter them
      const pendingQuotes: VendorQuotation[] = input.invitedVendorCodes.map((vc, idx) => {
        const v = state.vendors.find((vn) => vn.vendorCode === vc)!;
        const price = Math.round(mat.standardPrice * (0.95 + idx * 0.04));
        const freight = Math.round(input.quantity * price * 0.025);
        return {
          id: `QT-${Date.now()}-${idx}`,
          rfqNumber,
          vendorCode: vc,
          vendorName: v?.name ?? vc,
          quotedPrice: price,
          deliveryDays: v?.leadTimeDays ?? 7,
          paymentTerms: v?.paymentTerms ?? 'Net 30',
          qualityRating: v?.qualityPerformance ?? 92,
          reliabilityScore: v?.deliveryPerformance ?? 90,
          transportationCost: freight,
          totalProcurementCost: input.quantity * price + freight,
          submittedDate: today,
          status: 'Pending',
        };
      });
      commitState((prev) => ({
        ...prev,
        rfqs: [newRfq, ...prev.rfqs],
        vendorQuotations: [...pendingQuotes, ...prev.vendorQuotations],
        purchaseRequisitions: input.prNumber
          ? prev.purchaseRequisitions.map((p) => (p.prNumber === input.prNumber ? { ...p, linkedRfqNumber: rfqNumber } : p))
          : prev.purchaseRequisitions,
        auditLogs: appendAudit(prev, 'ME41', 'Create & Send RFQ', rfqNumber, `Invited ${input.invitedVendorCodes.length} vendors for ${mat.materialNumber}`),
      }));
      notify('success', `RFQ ${rfqNumber} Sent`, `Dispatched to ${input.invitedVendorCodes.length} vendors.`);
      return newRfq;
    },
    [activeRole, commitState, notify, state.materials, state.rfqs.length, state.vendors]
  );

  const recordQuotation = useCallback(
    (input: { rfqNumber: string; vendorCode: string; quotedPrice: number; deliveryDays: number; transportationCost: number }) => {
      const rfq = state.rfqs.find((r) => r.rfqNumber === input.rfqNumber);
      const vnd = state.vendors.find((v) => v.vendorCode === input.vendorCode);
      if (!rfq || !vnd) return;
      const totalProcurementCost = rfq.quantity * input.quotedPrice + input.transportationCost;
      commitState((prev) => {
        const existing = prev.vendorQuotations.find(
          (q) => q.rfqNumber === input.rfqNumber && q.vendorCode === input.vendorCode
        );
        const updatedQuotes = existing
          ? prev.vendorQuotations.map((q) =>
              q.id === existing.id
                ? {
                    ...q,
                    quotedPrice: input.quotedPrice,
                    deliveryDays: input.deliveryDays,
                    transportationCost: input.transportationCost,
                    totalProcurementCost,
                    submittedDate: today,
                    status: 'Received' as const,
                  }
                : q
            )
          : [
              {
                id: `QT-${Date.now()}`,
                rfqNumber: input.rfqNumber,
                vendorCode: vnd.vendorCode,
                vendorName: vnd.name,
                quotedPrice: input.quotedPrice,
                deliveryDays: input.deliveryDays,
                paymentTerms: vnd.paymentTerms,
                qualityRating: vnd.qualityPerformance,
                reliabilityScore: vnd.deliveryPerformance,
                transportationCost: input.transportationCost,
                totalProcurementCost,
                submittedDate: today,
                status: 'Received' as const,
              },
              ...prev.vendorQuotations,
            ];
        return {
          ...prev,
          rfqs: prev.rfqs.map((r) => (r.rfqNumber === input.rfqNumber ? { ...r, status: 'Quotations Received' } : r)),
          vendorQuotations: updatedQuotes,
          auditLogs: appendAudit(prev, 'ME47', 'Maintain Vendor Quotation', input.rfqNumber, `${vnd.vendorCode} quoted ₹${input.quotedPrice}`),
        };
      });
      notify('success', `Quotation Recorded for ${input.rfqNumber}`, `${vnd.name} · ₹${input.quotedPrice}/unit`);
    },
    [commitState, notify, state.rfqs, state.vendors]
  );

  const createPO = useCallback(
    (input: { vendorCode: string; materialNumber: string; quantity: number; unitPrice: number; plantCode: string; storageLocation: string; deliveryDate: string; freightCharges: number; linkedPrNumber?: string; linkedRfqNumber?: string }) => {
      if (!activeRole.permissions.createPO) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot create Purchase Orders.`);
        return null;
      }
      const vnd = state.vendors.find((v) => v.vendorCode === input.vendorCode);
      const mat = state.materials.find((m) => m.materialNumber === input.materialNumber);
      if (!vnd || !mat) return null;
      const poNumber = `PO-${4500001 + state.purchaseOrders.length + Math.floor(Math.random() * 50 + 1)}`;
      const subtotal = input.quantity * input.unitPrice + input.freightCharges;
      const gstAmount = Math.round(subtotal * 0.18);
      const totalPoValue = subtotal + gstAmount;
      const autoApprove = totalPoValue < 150000 && activeRole.permissions.approvePO;
      const newPO: PurchaseOrder = {
        poNumber,
        documentDate: today,
        vendorCode: vnd.vendorCode,
        vendorName: vnd.name,
        materialNumber: mat.materialNumber,
        materialDescription: mat.description,
        quantity: input.quantity,
        receivedQuantity: 0,
        unit: mat.baseUom,
        unitPrice: input.unitPrice,
        plantCode: input.plantCode,
        storageLocation: input.storageLocation,
        deliveryDate: input.deliveryDate,
        paymentTerms: vnd.paymentTerms,
        freightCharges: input.freightCharges,
        gstPercent: 18,
        gstAmount,
        totalPoValue,
        approvalStatus: autoApprove ? 'Approved' : 'Pending Approval',
        releaseStatus: autoApprove ? 'Released' : 'Not Released',
        linkedPrNumber: input.linkedPrNumber,
        linkedRfqNumber: input.linkedRfqNumber,
      };
      commitState((prev) => ({
        ...prev,
        purchaseOrders: [newPO, ...prev.purchaseOrders],
        purchaseRequisitions: input.linkedPrNumber
          ? prev.purchaseRequisitions.map((p) => (p.prNumber === input.linkedPrNumber ? { ...p, linkedPoNumber: poNumber } : p))
          : prev.purchaseRequisitions,
        rfqs: input.linkedRfqNumber
          ? prev.rfqs.map((r) => (r.rfqNumber === input.linkedRfqNumber ? { ...r, status: 'Awarded', awardedVendorCode: vnd.vendorCode, linkedPoNumber: poNumber } : r))
          : prev.rfqs,
        approvals: autoApprove
          ? prev.approvals
          : [
              {
                id: `WF-${Date.now()}`,
                documentType: 'Purchase Order',
                documentNumber: poNumber,
                requester: activeUser.fullName,
                approverRole: 'PROC_MGR',
                submissionDate: today,
                amount: totalPoValue,
                status: 'Pending Approval',
                comments: 'Requires Procurement Manager release',
                history: [{ timestamp: today, actor: activeUser.fullName, action: 'Created', comment: 'ME21N' }],
              },
              ...prev.approvals,
            ],
        auditLogs: appendAudit(prev, 'ME21N', 'Create Purchase Order', poNumber, `${vnd.name} · ${mat.materialNumber} x ${input.quantity}`),
      }));
      notify('success', `Purchase Order ${poNumber} Created`, autoApprove ? 'Auto-released for receipt' : 'Routed to Approval Inbox');
      return newPO;
    },
    [activeRole, activeUser.fullName, commitState, notify, state.materials, state.purchaseOrders.length, state.vendors]
  );

  const awardQuotationToPO = useCallback(
    (rfqNumber: string, quotationId: string) => {
      const rfq = state.rfqs.find((r) => r.rfqNumber === rfqNumber);
      const quote = state.vendorQuotations.find((q) => q.id === quotationId);
      const mat = rfq ? state.materials.find((m) => m.materialNumber === rfq.materialNumber) : undefined;
      if (!rfq || !quote || !mat) return null;

      const d = new Date(today);
      d.setDate(d.getDate() + quote.deliveryDays);
      const delDate = d.toISOString().split('T')[0];

      const po = createPO({
        vendorCode: quote.vendorCode,
        materialNumber: rfq.materialNumber,
        quantity: rfq.quantity,
        unitPrice: quote.quotedPrice,
        plantCode: rfq.plantCode,
        storageLocation: mat.storageLocation,
        deliveryDate: delDate,
        freightCharges: quote.transportationCost,
        linkedPrNumber: rfq.prNumber,
        linkedRfqNumber: rfq.rfqNumber,
      });

      if (po) {
        commitState((prev) => ({
          ...prev,
          vendorQuotations: prev.vendorQuotations.map((q) =>
            q.rfqNumber === rfqNumber
              ? { ...q, status: q.id === quotationId ? 'Selected' : 'Rejected' }
              : q
          ),
        }));
      }
      return po;
    },
    [commitState, createPO, state.materials, state.rfqs, state.vendorQuotations]
  );

  const updatePO = useCallback(
    (po: PurchaseOrder) => {
      commitState((prev) => ({
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) => (p.poNumber === po.poNumber ? po : p)),
        auditLogs: appendAudit(prev, 'ME22N', 'Update Purchase Order', po.poNumber, `Updated qty ${po.quantity}, delivery ${po.deliveryDate}`),
      }));
      notify('success', `Purchase Order ${po.poNumber} Updated`);
    },
    [commitState, notify]
  );

  const releasePO = useCallback(
    (poNumber: string) => {
      if (!activeRole.permissions.approvePO) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot approve/release Purchase Orders.`);
        return;
      }
      commitState((prev) => ({
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.poNumber === poNumber ? { ...p, approvalStatus: 'Approved', releaseStatus: 'Released' } : p
        ),
        approvals: prev.approvals.map((a) =>
          a.documentNumber === poNumber
            ? {
                ...a,
                status: 'Approved',
                history: [...a.history, { timestamp: today, actor: activeUser.fullName, action: 'Approved', comment: 'Released via ME22N' }],
              }
            : a
        ),
        auditLogs: appendAudit(prev, 'ME22N', 'Release Purchase Order', poNumber, 'Approved & Released for MIGO Goods Receipt'),
      }));
      notify('success', `Purchase Order ${poNumber} Released`);
    },
    [activeRole, activeUser.fullName, commitState, notify]
  );

  const postGoodsReceipt = useCallback(
    (input: { poNumber: string; receivedQuantity: number; damagedQuantity: number; rejectedQuantity: number; batchNumber: string; storageLocation: string; allowExcess?: boolean }) => {
      if (!activeRole.permissions.postGoodsMovement) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot post MIGO Goods Movements.`);
        return null;
      }
      const po = state.purchaseOrders.find((p) => p.poNumber === input.poNumber);
      if (!po) return null;
      if (po.releaseStatus === 'Not Released' || po.approvalStatus !== 'Approved') {
        notify('error', 'PO Not Released', `${po.poNumber} must be approved & released before Goods Receipt.`);
        return null;
      }
      const remaining = po.quantity - po.receivedQuantity;
      if (input.receivedQuantity > remaining && !input.allowExcess) {
        notify('error', 'Excess Receipt Blocked', `Remaining open PO quantity is ${remaining}. Enable excess tolerance override if authorized.`);
        return null;
      }
      const accepted = Math.max(0, input.receivedQuantity - input.damagedQuantity - input.rejectedQuantity);
      const grNumber = `GR-${500001 + state.goodsReceipts.length + Math.floor(Math.random() * 50 + 1)}`;
      const matDocNum = `MATDOC-${5000001 + state.materialDocuments.length + Math.floor(Math.random() * 50 + 1)}`;
      const grType: GoodsReceipt['grType'] =
        input.receivedQuantity > remaining ? 'Excess' : input.receivedQuantity < remaining ? 'Partial' : 'Full';

      const newGR: GoodsReceipt = {
        grNumber,
        materialDocNumber: matDocNum,
        poNumber: po.poNumber,
        vendorCode: po.vendorCode,
        materialNumber: po.materialNumber,
        materialDescription: po.materialDescription,
        orderedQuantity: po.quantity,
        receivedQuantity: input.receivedQuantity,
        damagedQuantity: input.damagedQuantity,
        rejectedQuantity: input.rejectedQuantity,
        acceptedQuantity: accepted,
        batchNumber: input.batchNumber,
        plantCode: po.plantCode,
        storageLocation: input.storageLocation,
        postingDate: today,
        grType,
        postedBy: activeUser.fullName,
      };

      const newMatDoc: MaterialDocument = {
        docNumber: matDocNum,
        movementType: '101',
        movementDescription: 'Goods Receipt against PO',
        materialNumber: po.materialNumber,
        materialDescription: po.materialDescription,
        quantity: accepted,
        unit: po.unit,
        plantCode: po.plantCode,
        storageLocation: input.storageLocation,
        referenceDoc: po.poNumber,
        batchNumber: input.batchNumber,
        postingDate: today,
        postedBy: activeUser.fullName,
        value: accepted * po.unitPrice,
      };

      const totalReceivedNow = po.receivedQuantity + input.receivedQuantity;
      const newReleaseStatus: PurchaseOrder['releaseStatus'] =
        totalReceivedNow >= po.quantity ? 'Fully Received' : 'Partially Received';

      commitState((prev) => {
        const invExists = prev.inventory.some(
          (i) => i.materialNumber === po.materialNumber && i.plantCode === po.plantCode
        );
        const inventory = invExists
          ? prev.inventory.map((i) =>
              i.materialNumber === po.materialNumber && i.plantCode === po.plantCode
                ? {
                    ...i,
                    unrestrictedStock: i.unrestrictedStock + accepted,
                    blockedStock: i.blockedStock + input.damagedQuantity + input.rejectedQuantity,
                    inTransitStock: Math.max(0, i.inTransitStock - accepted),
                    lastMovementDate: today,
                    batchNumber: input.batchNumber,
                  }
                : i
            )
          : [
              {
                id: `INV-${Date.now().toString().slice(-4)}`,
                materialNumber: po.materialNumber,
                plantCode: po.plantCode,
                storageLocation: input.storageLocation,
                unrestrictedStock: accepted,
                qualityInspectionStock: 0,
                blockedStock: input.damagedQuantity + input.rejectedQuantity,
                reservedStock: 0,
                inTransitStock: 0,
                batchNumber: input.batchNumber,
                expiryDate: '2028-11-30',
                lastMovementDate: today,
                ageDays: 0,
              },
              ...prev.inventory,
            ];

        const putawayTask: WarehouseTask = {
          taskNumber: `WT-${300001 + prev.warehouseTasks.length + Math.floor(Math.random() * 50)}`,
          warehouseOrderNumber: `WO-${9010 + prev.warehouseTasks.length}`,
          warehouseNumber: po.plantCode === '2000' ? 'WH2' : 'WH1',
          taskType: 'Putaway',
          materialNumber: po.materialNumber,
          materialDescription: po.materialDescription,
          quantity: accepted,
          sourceBin: 'WH1-GR-ZONE',
          destinationBin: po.plantCode === '2000' ? 'WH2-F01-01' : 'WH1-A01-01',
          handlingUnit: `HU-${80100 + prev.warehouseTasks.length}`,
          batchNumber: input.batchNumber,
          referenceDoc: grNumber,
          assignedTo: 'Ramesh Pawar',
          priority: 'High',
          status: 'Open',
          createdAt: today,
          barcode: `GIM-${po.materialNumber}-${input.batchNumber}`,
        };

        const glEntry = {
          journalId: `FI-${190100 + prev.glPostings.length}`,
          postingDate: today,
          referenceDoc: matDocNum,
          documentType: 'WE (Goods Receipt)' as const,
          debitAccount: '140000 · Inventory Asset',
          creditAccount: '191100 · GR/IR Clearing Account',
          amount: accepted * po.unitPrice,
          plantCode: po.plantCode,
          description: `MIGO 101 GR ${grNumber} against ${po.poNumber}`,
        };

        return {
          ...prev,
          goodsReceipts: [newGR, ...prev.goodsReceipts],
          materialDocuments: [newMatDoc, ...prev.materialDocuments],
          purchaseOrders: prev.purchaseOrders.map((p) =>
            p.poNumber === po.poNumber ? { ...p, receivedQuantity: totalReceivedNow, releaseStatus: newReleaseStatus } : p
          ),
          inventory,
          warehouseTasks: [putawayTask, ...prev.warehouseTasks],
          glPostings: [glEntry, ...prev.glPostings],
          auditLogs: appendAudit(prev, 'MIGO', 'Post Goods Receipt (101)', grNumber, `${po.materialNumber}: +${accepted} unrestricted, ${input.damagedQuantity + input.rejectedQuantity} blocked`),
        };
      });
      notify('success', `Goods Receipt ${grNumber} Posted`, `Material Doc ${matDocNum} updated inventory & FI-MM ledger.`);
      return newGR;
    },
    [activeRole, activeUser.fullName, commitState, notify, state.goodsReceipts.length, state.materialDocuments.length, state.purchaseOrders]
  );

  const reverseGoodsReceipt = useCallback(
    (grNumber: string) => {
      if (!activeRole.permissions.reverseGoodsMovement) {
        notify('error', 'Permission Denied', `${activeRole.name} is not authorized for MIGO 102 Reversals.`);
        return;
      }
      const gr = state.goodsReceipts.find((g) => g.grNumber === grNumber);
      if (!gr || gr.reversed) return;
      const matDocNum = `MATDOC-${5000001 + state.materialDocuments.length + Math.floor(Math.random() * 50 + 1)}`;
      commitState((prev) => ({
        ...prev,
        goodsReceipts: prev.goodsReceipts.map((g) => (g.grNumber === grNumber ? { ...g, reversed: true, grType: 'Reversal' } : g)),
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.poNumber === gr.poNumber
            ? {
                ...p,
                receivedQuantity: Math.max(0, p.receivedQuantity - gr.receivedQuantity),
                releaseStatus: Math.max(0, p.receivedQuantity - gr.receivedQuantity) === 0 ? 'Released' : 'Partially Received',
              }
            : p
        ),
        inventory: prev.inventory.map((i) =>
          i.materialNumber === gr.materialNumber && i.plantCode === gr.plantCode
            ? { ...i, unrestrictedStock: Math.max(0, i.unrestrictedStock - gr.acceptedQuantity), lastMovementDate: today }
            : i
        ),
        materialDocuments: [
          {
            docNumber: matDocNum,
            movementType: '102',
            movementDescription: 'Reversal of Goods Receipt',
            materialNumber: gr.materialNumber,
            materialDescription: gr.materialDescription,
            quantity: gr.acceptedQuantity,
            unit: 'EA',
            plantCode: gr.plantCode,
            storageLocation: gr.storageLocation,
            referenceDoc: gr.grNumber,
            batchNumber: gr.batchNumber,
            postingDate: today,
            postedBy: activeUser.fullName,
            value: 0,
          },
          ...prev.materialDocuments,
        ],
        auditLogs: appendAudit(prev, 'MIGO', 'Reverse Goods Receipt (102)', matDocNum, `Reversed ${grNumber}`),
      }));
      notify('warning', `Reversed ${grNumber} (Mvt 102)`, `Inventory reduced by ${gr.acceptedQuantity} units.`);
    },
    [activeRole, activeUser.fullName, commitState, notify, state.goodsReceipts, state.materialDocuments.length]
  );

  const createVendorInvoice = useCallback(
    (input: { poNumber: string; grNumber: string; vendorInvoiceRef: string; invoicedQuantity: number; invoicedUnitPrice: number }) => {
      if (!activeRole.permissions.verifyInvoice) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot verify vendor invoices (MIRO).`);
        return null;
      }
      const po = state.purchaseOrders.find((p) => p.poNumber === input.poNumber);
      const gr = state.goodsReceipts.find((g) => g.grNumber === input.grNumber);
      if (!po || !gr) return null;

      const qtyVar = input.invoicedQuantity - gr.acceptedQuantity;
      const priceVar = input.invoicedUnitPrice - po.unitPrice;
      const matchStatus: VendorInvoice['matchStatus'] =
        qtyVar !== 0 && priceVar !== 0 ? 'Both Mismatch' : qtyVar !== 0 ? 'Quantity Mismatch' : priceVar !== 0 ? 'Price Mismatch' : 'Matched';

      const subtotal = input.invoicedQuantity * input.invoicedUnitPrice;
      const gstAmount = Math.round(subtotal * 0.18);
      const totalInvoiceAmount = subtotal + gstAmount;
      const invoiceNumber = `INV-${5100001 + state.vendorInvoices.length + Math.floor(Math.random() * 50 + 1)}`;
      const isMatched = matchStatus === 'Matched';

      const newInv: VendorInvoice = {
        invoiceNumber,
        vendorInvoiceRef: input.vendorInvoiceRef,
        poNumber: po.poNumber,
        grNumber: gr.grNumber,
        vendorCode: po.vendorCode,
        vendorName: po.vendorName,
        materialNumber: po.materialNumber,
        poQuantity: po.quantity,
        grQuantity: gr.acceptedQuantity,
        invoicedQuantity: input.invoicedQuantity,
        poUnitPrice: po.unitPrice,
        invoicedUnitPrice: input.invoicedUnitPrice,
        subtotal,
        gstAmount,
        totalInvoiceAmount,
        quantityVariance: qtyVar,
        priceVariance: priceVar,
        matchStatus,
        approvalStatus: isMatched ? 'Approved' : 'Pending Approval',
        postingDate: today,
      };

      commitState((prev) => ({
        ...prev,
        vendorInvoices: [newInv, ...prev.vendorInvoices],
        purchaseOrders: isMatched
          ? prev.purchaseOrders.map((p) => (p.poNumber === po.poNumber ? { ...p, releaseStatus: 'Invoiced' } : p))
          : prev.purchaseOrders,
        glPostings: isMatched
          ? [
              {
                journalId: `FI-${510100 + prev.glPostings.length}`,
                postingDate: today,
                referenceDoc: invoiceNumber,
                documentType: 'RE (Vendor Invoice)',
                debitAccount: '191100 · GR/IR Clearing Account',
                creditAccount: `210000 · AP Trade (${po.vendorCode})`,
                amount: totalInvoiceAmount,
                plantCode: po.plantCode,
                description: `MIRO 3-way matched ${input.vendorInvoiceRef}`,
              },
              ...prev.glPostings,
            ]
          : prev.glPostings,
        approvals: isMatched
          ? prev.approvals
          : [
              {
                id: `WF-${Date.now()}`,
                documentType: 'Vendor Invoice',
                documentNumber: invoiceNumber,
                requester: activeUser.fullName,
                approverRole: 'FIN_EXEC',
                submissionDate: today,
                amount: totalInvoiceAmount,
                status: 'Pending Approval',
                comments: `3-Way Match Exception: ${matchStatus}`,
                history: [{ timestamp: today, actor: activeUser.fullName, action: 'Flagged', comment: matchStatus }],
              },
              ...prev.approvals,
            ],
        notifications: isMatched
          ? prev.notifications
          : [
              {
                id: `NTF-${Date.now()}`,
                category: 'Invoice Mismatch',
                severity: 'High',
                title: `MIRO Mismatch: ${invoiceNumber}`,
                message: `${matchStatus} detected on ${po.poNumber} / ${gr.grNumber}.`,
                referenceDoc: invoiceNumber,
                targetModule: 'procurement',
                createdAt: today,
                read: false,
              },
              ...prev.notifications,
            ],
        auditLogs: appendAudit(prev, 'MIRO', 'Post Vendor Invoice', invoiceNumber, `3-way match status: ${matchStatus}`),
      }));

      notify(
        isMatched ? 'success' : 'warning',
        `Invoice ${invoiceNumber} ${isMatched ? 'Matched & Posted' : 'Blocked for Variance'}`,
        `3-Way Match Result: ${matchStatus}`
      );
      return newInv;
    },
    [activeRole, activeUser.fullName, commitState, notify, state.goodsReceipts, state.purchaseOrders, state.vendorInvoices.length]
  );

  // Inventory Movements
  const postStockMovement = useCallback(
    (input: {
      movementType: MovementType;
      materialNumber: string;
      quantity: number;
      plantCode: string;
      storageLocation: string;
      targetPlantCode?: string;
      targetStorageLocation?: string;
      referenceDoc?: string;
      costCentre?: string;
      batchNumber?: string;
    }) => {
      if (!activeRole.permissions.postGoodsMovement) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot post stock movements.`);
        return null;
      }
      const mat = state.materials.find((m) => m.materialNumber === input.materialNumber);
      const srcInv = state.inventory.find(
        (i) => i.materialNumber === input.materialNumber && i.plantCode === input.plantCode
      );
      if (!mat) return null;

      const isOutgoing = ['102', '201', '261', '301', '311', '551'].includes(input.movementType);
      if (isOutgoing && (!srcInv || srcInv.unrestrictedStock < input.quantity)) {
        notify('error', 'Insufficient Unrestricted Stock', `Available: ${srcInv?.unrestrictedStock ?? 0} ${mat.baseUom}, Requested: ${input.quantity}`);
        return null;
      }

      const docNumber = `MATDOC-${5000001 + state.materialDocuments.length + Math.floor(Math.random() * 60 + 1)}`;
      const doc: MaterialDocument = {
        docNumber,
        movementType: input.movementType,
        movementDescription: MOVEMENT_LABELS[input.movementType],
        materialNumber: mat.materialNumber,
        materialDescription: mat.description,
        quantity: input.quantity,
        unit: mat.baseUom,
        plantCode: input.plantCode,
        storageLocation: input.storageLocation,
        targetPlantCode: input.targetPlantCode,
        targetStorageLocation: input.targetStorageLocation,
        referenceDoc: input.referenceDoc,
        costCentre: input.costCentre,
        batchNumber: input.batchNumber ?? mat.batchNumber,
        postingDate: today,
        postedBy: activeUser.fullName,
        value: input.quantity * mat.standardPrice,
      };

      commitState((prev) => {
        let inventory = [...prev.inventory];
        if (input.movementType === '101') {
          inventory = inventory.map((i) =>
            i.materialNumber === mat.materialNumber && i.plantCode === input.plantCode
              ? { ...i, unrestrictedStock: i.unrestrictedStock + input.quantity, lastMovementDate: today }
              : i
          );
        } else if (['102', '201', '261', '551'].includes(input.movementType)) {
          inventory = inventory.map((i) =>
            i.materialNumber === mat.materialNumber && i.plantCode === input.plantCode
              ? { ...i, unrestrictedStock: Math.max(0, i.unrestrictedStock - input.quantity), lastMovementDate: today }
              : i
          );
        } else if (input.movementType === '301' || input.movementType === '311') {
          const dstPlant = input.targetPlantCode ?? input.plantCode;
          const dstSloc = input.targetStorageLocation ?? input.storageLocation;
          inventory = inventory.map((i) =>
            i.materialNumber === mat.materialNumber && i.plantCode === input.plantCode
              ? { ...i, unrestrictedStock: Math.max(0, i.unrestrictedStock - input.quantity), lastMovementDate: today }
              : i
          );
          const dstIdx = inventory.findIndex(
            (i) => i.materialNumber === mat.materialNumber && i.plantCode === dstPlant && i.storageLocation === dstSloc
          );
          if (dstIdx >= 0) {
            inventory[dstIdx] = {
              ...inventory[dstIdx],
              unrestrictedStock: inventory[dstIdx].unrestrictedStock + input.quantity,
              lastMovementDate: today,
            };
          } else {
            inventory.unshift({
              id: `INV-${Date.now().toString().slice(-4)}`,
              materialNumber: mat.materialNumber,
              plantCode: dstPlant,
              storageLocation: dstSloc,
              unrestrictedStock: input.quantity,
              qualityInspectionStock: 0,
              blockedStock: 0,
              reservedStock: 0,
              inTransitStock: 0,
              batchNumber: mat.batchNumber,
              expiryDate: '2028-11-30',
              lastMovementDate: today,
              ageDays: 0,
            });
          }
        }

        const glPostings =
          input.movementType === '201' || input.movementType === '261' || input.movementType === '551'
            ? [
                {
                  journalId: `FI-${400100 + prev.glPostings.length}`,
                  postingDate: today,
                  referenceDoc: docNumber,
                  documentType: 'WA (Goods Issue)' as const,
                  debitAccount:
                    input.movementType === '551'
                      ? '590000 · Scrap & Obsolescence Loss'
                      : `510000 · Consumption (${input.costCentre ?? 'CC-4100'})`,
                  creditAccount: '140000 · Inventory Asset',
                  amount: doc.value,
                  costCentre: input.costCentre,
                  plantCode: input.plantCode,
                  description: `Mvt ${input.movementType} ${mat.materialNumber} x ${input.quantity}`,
                },
                ...prev.glPostings,
              ]
            : prev.glPostings;

        return {
          ...prev,
          inventory,
          materialDocuments: [doc, ...prev.materialDocuments],
          glPostings,
          auditLogs: appendAudit(prev, 'MIGO', `Movement ${input.movementType}`, docNumber, `${mat.materialNumber} x ${input.quantity} at ${input.plantCode}`),
        };
      });
      notify('success', `Posted Movement ${input.movementType}`, `Material Document ${docNumber}`);
      return doc;
    },
    [activeRole, activeUser.fullName, commitState, notify, state.inventory, state.materialDocuments.length, state.materials]
  );

  const adjustInventoryStock = useCallback(
    (materialNumber: string, plantCode: string, newUnrestricted: number, reason: string) => {
      commitState((prev) => ({
        ...prev,
        inventory: prev.inventory.map((i) =>
          i.materialNumber === materialNumber && i.plantCode === plantCode
            ? { ...i, unrestrictedStock: Math.max(0, newUnrestricted), lastMovementDate: today }
            : i
        ),
        auditLogs: appendAudit(prev, 'MI07', 'Physical Inventory Adjustment', materialNumber, `Adjusted to ${newUnrestricted}: ${reason}`),
      }));
      notify('success', `Stock Reconciled for ${materialNumber}`, `New Unrestricted Stock: ${newUnrestricted}`);
    },
    [commitState, notify]
  );

  // Warehouse
  const createWarehouseTask = useCallback(
    (input: Omit<WarehouseTask, 'taskNumber' | 'warehouseOrderNumber' | 'status' | 'createdAt' | 'barcode'>) => {
      const taskNumber = `WT-${300001 + state.warehouseTasks.length + Math.floor(Math.random() * 50 + 1)}`;
      const task: WarehouseTask = {
        ...input,
        taskNumber,
        warehouseOrderNumber: `WO-${9020 + state.warehouseTasks.length}`,
        status: 'Open',
        createdAt: today,
        barcode: `GIM-${input.materialNumber}-${input.batchNumber}`,
      };
      commitState((prev) => ({
        ...prev,
        warehouseTasks: [task, ...prev.warehouseTasks],
        auditLogs: appendAudit(prev, 'EWM', `Create ${input.taskType} Task`, taskNumber, `${input.sourceBin} -> ${input.destinationBin}`),
      }));
      notify('success', `Warehouse Task ${taskNumber} Created`, `${input.taskType}: ${input.sourceBin} → ${input.destinationBin}`);
      return task;
    },
    [commitState, notify, state.warehouseTasks.length]
  );

  const advanceWarehouseTask = useCallback(
    (taskNumber: string) => {
      commitState((prev) => {
        const task = prev.warehouseTasks.find((t) => t.taskNumber === taskNumber);
        if (!task || task.status === 'Completed') return prev;
        const nextStatus: WarehouseTask['status'] = task.status === 'Open' ? 'In Progress' : 'Completed';
        return {
          ...prev,
          warehouseTasks: prev.warehouseTasks.map((t) => (t.taskNumber === taskNumber ? { ...t, status: nextStatus } : t)),
          auditLogs: appendAudit(prev, 'EWM', `Warehouse Task ${nextStatus}`, taskNumber, `${task.taskType} (${task.materialNumber})`),
        };
      });
      notify('success', `Warehouse Task ${taskNumber} Updated`);
    },
    [commitState, notify]
  );

  const binToBinTransfer = useCallback(
    (materialNumber: string, sourceBin: string, destinationBin: string, quantity: number) => {
      const mat = state.materials.find((m) => m.materialNumber === materialNumber);
      if (!mat) return;
      commitState((prev) => ({
        ...prev,
        storageBins: prev.storageBins.map((b) => {
          if (b.binCode === sourceBin) {
            const rem = Math.max(0, b.quantity - quantity);
            return { ...b, quantity: rem, occupiedCapacity: Math.max(0, b.occupiedCapacity - quantity) };
          }
          if (b.binCode === destinationBin) {
            return {
              ...b,
              materialNumber,
              quantity: b.quantity + quantity,
              occupiedCapacity: Math.min(b.maxCapacity, b.occupiedCapacity + quantity),
            };
          }
          return b;
        }),
        warehouseTasks: [
          {
            taskNumber: `WT-${300001 + prev.warehouseTasks.length + Math.floor(Math.random() * 50)}`,
            warehouseOrderNumber: `WO-${9030 + prev.warehouseTasks.length}`,
            warehouseNumber: destinationBin.startsWith('WH2') ? 'WH2' : 'WH1',
            taskType: 'Bin-to-Bin',
            materialNumber,
            materialDescription: mat.description,
            quantity,
            sourceBin,
            destinationBin,
            handlingUnit: `HU-${80200 + prev.warehouseTasks.length}`,
            batchNumber: mat.batchNumber,
            assignedTo: activeUser.fullName,
            priority: 'Medium',
            status: 'Completed',
            createdAt: today,
            barcode: `GIM-${materialNumber}-${mat.batchNumber}`,
          },
          ...prev.warehouseTasks,
        ],
        auditLogs: appendAudit(prev, 'EWM', 'Bin-to-Bin Transfer', materialNumber, `${quantity} ${mat.baseUom}: ${sourceBin} -> ${destinationBin}`),
      }));
      notify('success', 'Bin-to-Bin Transfer Completed', `${quantity} ${mat.baseUom} moved from ${sourceBin} to ${destinationBin}`);
    },
    [activeUser.fullName, commitState, notify, state.materials]
  );

  // Sales & Distribution
  const createSalesOrder = useCallback(
    (input: { customerId: string; materialNumber: string; quantity: number; sellingPrice: number; deliveryDate: string; plantCode: string; reserveInventory: boolean }) => {
      if (!activeRole.permissions.manageSales) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot create Sales Orders.`);
        return null;
      }
      const cust = state.customers.find((c) => c.customerId === input.customerId);
      const mat = state.materials.find((m) => m.materialNumber === input.materialNumber);
      if (!cust || !mat) return null;

      const inv = state.inventory.find((i) => i.materialNumber === mat.materialNumber && i.plantCode === input.plantCode) ??
        state.inventory.find((i) => i.materialNumber === mat.materialNumber);
      const available = (inv?.unrestrictedStock ?? 0) - (inv?.reservedStock ?? 0);
      const atpOk = available >= input.quantity;
      const soNumber = `SO-${100001 + state.salesOrders.length + Math.floor(Math.random() * 50 + 1)}`;

      const newSO: SalesOrder = {
        salesOrderNumber: soNumber,
        orderDate: today,
        customerId: cust.customerId,
        customerName: cust.name,
        materialNumber: mat.materialNumber,
        materialDescription: mat.description,
        quantity: input.quantity,
        sellingPrice: input.sellingPrice,
        totalValue: input.quantity * input.sellingPrice,
        deliveryDate: input.deliveryDate,
        shippingPoint: input.plantCode === '1000' ? 'SP10' : 'SP20',
        plantCode: input.plantCode,
        paymentTerms: cust.paymentTerms,
        atpConfirmed: atpOk,
        inventoryReserved: input.reserveInventory && atpOk,
        orderStatus: atpOk ? 'Confirmed' : 'Created',
      };

      commitState((prev) => ({
        ...prev,
        salesOrders: [newSO, ...prev.salesOrders],
        inventory:
          input.reserveInventory && atpOk && inv
            ? prev.inventory.map((i) =>
                i.id === inv.id ? { ...i, reservedStock: i.reservedStock + input.quantity } : i
              )
            : prev.inventory,
        auditLogs: appendAudit(prev, 'VA01', 'Create Sales Order', soNumber, `${cust.name} · ${mat.materialNumber} x ${input.quantity}`),
      }));
      notify(atpOk ? 'success' : 'warning', `Sales Order ${soNumber} Created`, atpOk ? 'ATP Confirmed & Stock Reserved' : 'Created — ATP Shortage Detected');
      return newSO;
    },
    [activeRole, commitState, notify, state.customers, state.inventory, state.materials, state.salesOrders.length]
  );

  const updateSalesOrder = useCallback(
    (so: SalesOrder) => {
      commitState((prev) => ({
        ...prev,
        salesOrders: prev.salesOrders.map((s) => (s.salesOrderNumber === so.salesOrderNumber ? so : s)),
        auditLogs: appendAudit(prev, 'VA02', 'Change Sales Order', so.salesOrderNumber, `Updated qty ${so.quantity}`),
      }));
      notify('success', `Sales Order ${so.salesOrderNumber} Updated`);
    },
    [commitState, notify]
  );

  const createOutboundDelivery = useCallback(
    (salesOrderNumber: string) => {
      const so = state.salesOrders.find((s) => s.salesOrderNumber === salesOrderNumber);
      if (!so) return null;
      if (so.linkedDeliveryNumber) {
        notify('info', 'Delivery Already Exists', `Linked to ${so.linkedDeliveryNumber}`);
        return null;
      }
      const deliveryNumber = `DEL-${800001 + state.outboundDeliveries.length + Math.floor(Math.random() * 50 + 1)}`;
      const del: OutboundDelivery = {
        deliveryNumber,
        salesOrderNumber: so.salesOrderNumber,
        customerId: so.customerId,
        customerName: so.customerName,
        materialNumber: so.materialNumber,
        materialDescription: so.materialDescription,
        deliveryQuantity: so.quantity,
        pickedQuantity: 0,
        packed: false,
        pgiPosted: false,
        shippingPoint: so.shippingPoint,
        plantCode: so.plantCode,
        storageLocation: 'FG01',
        plannedDeliveryDate: so.deliveryDate,
        status: 'Created',
      };
      commitState((prev) => ({
        ...prev,
        outboundDeliveries: [del, ...prev.outboundDeliveries],
        salesOrders: prev.salesOrders.map((s) =>
          s.salesOrderNumber === so.salesOrderNumber
            ? { ...s, orderStatus: 'Delivery Created', linkedDeliveryNumber: deliveryNumber }
            : s
        ),
        auditLogs: appendAudit(prev, 'VL01N', 'Create Outbound Delivery', deliveryNumber, `From ${so.salesOrderNumber}`),
      }));
      notify('success', `Outbound Delivery ${deliveryNumber} Created`, `Linked to ${so.salesOrderNumber}`);
      return del;
    },
    [commitState, notify, state.outboundDeliveries.length, state.salesOrders]
  );

  const advanceOutboundDelivery = useCallback(
    (deliveryNumber: string, action: 'pick' | 'pack' | 'pgi') => {
      const del = state.outboundDeliveries.find((d) => d.deliveryNumber === deliveryNumber);
      if (!del) return;

      if (action === 'pick') {
        commitState((prev) => ({
          ...prev,
          outboundDeliveries: prev.outboundDeliveries.map((d) =>
            d.deliveryNumber === deliveryNumber ? { ...d, pickedQuantity: d.deliveryQuantity, status: 'Picking' } : d
          ),
          auditLogs: appendAudit(prev, 'VL02N', 'Pick Delivery', deliveryNumber, `Picked ${del.deliveryQuantity} units`),
        }));
        notify('success', `${deliveryNumber} Picked`);
      } else if (action === 'pack') {
        commitState((prev) => ({
          ...prev,
          outboundDeliveries: prev.outboundDeliveries.map((d) =>
            d.deliveryNumber === deliveryNumber ? { ...d, packed: true, status: 'Packed' } : d
          ),
          auditLogs: appendAudit(prev, 'VL02N', 'Pack Delivery', deliveryNumber, 'Packed in export crate HU'),
        }));
        notify('success', `${deliveryNumber} Packed`);
      } else if (action === 'pgi') {
        const inv = state.inventory.find((i) => i.materialNumber === del.materialNumber && i.plantCode === del.plantCode) ??
          state.inventory.find((i) => i.materialNumber === del.materialNumber);
        if (!inv || inv.unrestrictedStock < del.deliveryQuantity) {
          notify('error', 'PGI Blocked: Insufficient Stock', `Available: ${inv?.unrestrictedStock ?? 0}`);
          return;
        }
        const mat = state.materials.find((m) => m.materialNumber === del.materialNumber);
        const matDocNum = `MATDOC-${5000001 + state.materialDocuments.length + Math.floor(Math.random() * 50 + 1)}`;
        const shipmentId = `SHP-${700001 + state.shipments.length + Math.floor(Math.random() * 40 + 1)}`;
        const cust = state.customers.find((c) => c.customerId === del.customerId);
        const availVehicle = state.vehicles.find((v) => v.status === 'Available') ?? state.vehicles[0];

        commitState((prev) => ({
          ...prev,
          inventory: prev.inventory.map((i) =>
            i.id === inv.id
              ? {
                  ...i,
                  unrestrictedStock: Math.max(0, i.unrestrictedStock - del.deliveryQuantity),
                  reservedStock: Math.max(0, i.reservedStock - del.deliveryQuantity),
                  lastMovementDate: today,
                }
              : i
          ),
          outboundDeliveries: prev.outboundDeliveries.map((d) =>
            d.deliveryNumber === deliveryNumber
              ? { ...d, pgiPosted: true, status: 'PGI Posted', linkedShipmentId: shipmentId }
              : d
          ),
          salesOrders: prev.salesOrders.map((s) =>
            s.salesOrderNumber === del.salesOrderNumber ? { ...s, orderStatus: 'Goods Issued' } : s
          ),
          materialDocuments: [
            {
              docNumber: matDocNum,
              movementType: '201',
              movementDescription: 'Post Goods Issue for Outbound Delivery',
              materialNumber: del.materialNumber,
              materialDescription: del.materialDescription,
              quantity: del.deliveryQuantity,
              unit: mat?.baseUom ?? 'EA',
              plantCode: del.plantCode,
              storageLocation: del.storageLocation,
              referenceDoc: del.deliveryNumber,
              batchNumber: inv.batchNumber,
              postingDate: today,
              postedBy: activeUser.fullName,
              value: del.deliveryQuantity * (mat?.standardPrice ?? 10000),
            },
            ...prev.materialDocuments,
          ],
          shipments: [
            {
              shipmentId,
              salesOrderNumber: del.salesOrderNumber,
              deliveryNumber: del.deliveryNumber,
              sourceLocation: del.plantCode === '1000' ? 'Pune Plant 1000' : 'Mumbai DC 2000',
              destination: cust?.city ?? 'Customer Destination',
              distanceKm: 450,
              transporter: 'TCI Freight Logistics',
              vehicleNumber: availVehicle.vehicleNumber,
              driverName: availVehicle.driverName,
              dispatchDate: today,
              expectedDeliveryDate: del.plannedDeliveryDate,
              freightCost: 13500,
              totalUnits: del.deliveryQuantity,
              loadUtilizationPct: 84,
              status: 'Vehicle Assigned',
              routeName: 'NH-48 Express Freight',
              currentCheckpoint: 'Loaded at Shipping Point ' + del.shippingPoint,
            },
            ...prev.shipments,
          ],
          glPostings: [
            {
              journalId: `FI-${600100 + prev.glPostings.length}`,
              postingDate: today,
              referenceDoc: del.deliveryNumber,
              documentType: 'WL (Delivery PGI)',
              debitAccount: '500000 · Cost of Goods Sold (COGS)',
              creditAccount: '140000 · Inventory Asset',
              amount: del.deliveryQuantity * (mat?.standardPrice ?? 10000),
              plantCode: del.plantCode,
              description: `VL02N PGI for ${del.salesOrderNumber}`,
            },
            ...prev.glPostings,
          ],
          auditLogs: appendAudit(prev, 'VL02N', 'Post Goods Issue (PGI)', deliveryNumber, `Reduced stock & created Shipment ${shipmentId}`),
        }));
        notify('success', `PGI Posted for ${deliveryNumber}`, `Inventory reduced & TMS Shipment ${shipmentId} created.`);
      }
    },
    [activeUser.fullName, commitState, notify, state.customers, state.inventory, state.materialDocuments.length, state.materials, state.outboundDeliveries, state.shipments.length, state.vehicles]
  );

  const createBillingDocument = useCallback(
    (deliveryNumber: string, discountPercent: number, freightAmount: number) => {
      const del = state.outboundDeliveries.find((d) => d.deliveryNumber === deliveryNumber);
      const so = del ? state.salesOrders.find((s) => s.salesOrderNumber === del.salesOrderNumber) : undefined;
      if (!del || !so) return null;
      if (!del.pgiPosted) {
        notify('error', 'PGI Required', 'Post Goods Issue (VL02N) before generating Billing Document (VF01).');
        return null;
      }
      const netValue = so.totalValue;
      const discountAmount = Math.round(netValue * (discountPercent / 100));
      const taxable = netValue - discountAmount + freightAmount;
      const gstAmount = Math.round(taxable * 0.18);
      const totalInvoiceAmount = taxable + gstAmount;
      const billingNumber = `BILL-${900001 + state.billingDocuments.length + Math.floor(Math.random() * 50 + 1)}`;

      const bill: BillingDocument = {
        billingNumber,
        deliveryNumber: del.deliveryNumber,
        salesOrderNumber: so.salesOrderNumber,
        customerId: so.customerId,
        customerName: so.customerName,
        materialNumber: so.materialNumber,
        quantity: so.quantity,
        netValue,
        discountAmount,
        freightAmount,
        gstAmount,
        totalInvoiceAmount,
        billingDate: today,
        paymentStatus: 'Pending',
      };

      commitState((prev) => ({
        ...prev,
        billingDocuments: [bill, ...prev.billingDocuments],
        salesOrders: prev.salesOrders.map((s) =>
          s.salesOrderNumber === so.salesOrderNumber
            ? { ...s, orderStatus: 'Invoiced', linkedInvoiceNumber: billingNumber }
            : s
        ),
        glPostings: [
          {
            journalId: `FI-${900100 + prev.glPostings.length}`,
            postingDate: today,
            referenceDoc: billingNumber,
            documentType: 'RV (Customer Billing)',
            debitAccount: `120000 · AR Customer (${so.customerId})`,
            creditAccount: '400000 · Industrial Sales Revenue & GST',
            amount: totalInvoiceAmount,
            plantCode: so.plantCode,
            description: `VF01 Customer Invoice for ${so.salesOrderNumber}`,
          },
          ...prev.glPostings,
        ],
        auditLogs: appendAudit(prev, 'VF01', 'Create Billing Document', billingNumber, `Total ₹${totalInvoiceAmount} for ${so.customerName}`),
      }));
      notify('success', `Customer Invoice ${billingNumber} Generated`, `Posted to AR Ledger.`);
      return bill;
    },
    [commitState, notify, state.billingDocuments.length, state.outboundDeliveries, state.salesOrders]
  );

  const markBillingPaid = useCallback(
    (billingNumber: string) => {
      commitState((prev) => ({
        ...prev,
        billingDocuments: prev.billingDocuments.map((b) =>
          b.billingNumber === billingNumber ? { ...b, paymentStatus: 'Paid' } : b
        ),
        auditLogs: appendAudit(prev, 'F-28', 'Record Customer Payment', billingNumber, 'Cleared AR Invoice to Paid'),
      }));
      notify('success', `Invoice ${billingNumber} Marked Paid`);
    },
    [commitState, notify]
  );

  // Transportation
  const saveVehicle = useCallback(
    (vehicle: Vehicle, isNew: boolean) => {
      commitState((prev) => ({
        ...prev,
        vehicles: isNew
          ? [vehicle, ...prev.vehicles]
          : prev.vehicles.map((v) => (v.vehicleNumber === vehicle.vehicleNumber ? vehicle : v)),
        auditLogs: appendAudit(prev, 'TMS', isNew ? 'Add Vehicle' : 'Update Vehicle', vehicle.vehicleNumber, vehicle.vehicleType),
      }));
      notify('success', `Vehicle ${vehicle.vehicleNumber} Saved`);
    },
    [commitState, notify]
  );

  const createShipment = useCallback(
    (input: Omit<Shipment, 'shipmentId' | 'status' | 'currentCheckpoint'>) => {
      const shipmentId = `SHP-${700001 + state.shipments.length + Math.floor(Math.random() * 50 + 1)}`;
      const shipment: Shipment = {
        ...input,
        shipmentId,
        status: input.vehicleNumber ? 'Vehicle Assigned' : 'Planned',
        currentCheckpoint: `Dispatched from ${input.sourceLocation}`,
      };
      commitState((prev) => ({
        ...prev,
        shipments: [shipment, ...prev.shipments],
        outboundDeliveries: input.deliveryNumber
          ? prev.outboundDeliveries.map((d) =>
              d.deliveryNumber === input.deliveryNumber ? { ...d, linkedShipmentId: shipmentId } : d
            )
          : prev.outboundDeliveries,
        auditLogs: appendAudit(prev, 'VT01N', 'Create Shipment', shipmentId, `${input.sourceLocation} -> ${input.destination}`),
      }));
      notify('success', `Shipment ${shipmentId} Created`);
      return shipment;
    },
    [commitState, notify, state.shipments.length]
  );

  const updateShipmentStatus = useCallback(
    (shipmentId: string, status: ShipmentStatus, checkpoint?: string) => {
      commitState((prev) => {
        const shp = prev.shipments.find((s) => s.shipmentId === shipmentId);
        return {
          ...prev,
          shipments: prev.shipments.map((s) =>
            s.shipmentId === shipmentId
              ? {
                  ...s,
                  status,
                  currentCheckpoint: checkpoint ?? `Updated to ${status}`,
                  actualDeliveryDate: status === 'Delivered' ? today : s.actualDeliveryDate,
                }
              : s
          ),
          outboundDeliveries: shp?.deliveryNumber
            ? prev.outboundDeliveries.map((d) =>
                d.deliveryNumber === shp.deliveryNumber
                  ? {
                      ...d,
                      status: status === 'Delivered' ? 'Delivered' : status === 'In Transit' || status === 'Out for Delivery' ? 'In Transit' : d.status,
                    }
                  : d
              )
            : prev.outboundDeliveries,
          salesOrders:
            status === 'Delivered' && shp?.salesOrderNumber
              ? prev.salesOrders.map((so) =>
                  so.salesOrderNumber === shp.salesOrderNumber ? { ...so, orderStatus: 'Delivered' } : so
                )
              : prev.salesOrders,
          auditLogs: appendAudit(prev, 'VT02N', `Shipment ${status}`, shipmentId, checkpoint ?? status),
        };
      });
      notify('success', `Shipment ${shipmentId} → ${status}`, status === 'Delivered' ? 'Linked Delivery & Sales Order updated to Delivered.' : undefined);
    },
    [commitState, notify]
  );

  // Production & MRP
  const createProductionOrder = useCallback(
    (input: { materialNumber: string; plannedQuantity: number; startDate: string; endDate: string }) => {
      if (!activeRole.permissions.manageProduction) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot create Production Orders.`);
        return null;
      }
      const bom = state.boms.find((b) => b.finishedMaterialNumber === input.materialNumber);
      const mat = state.materials.find((m) => m.materialNumber === input.materialNumber);
      if (!mat) return null;

      const orderNumber = `PROD-${100001 + state.productionOrders.length + Math.floor(Math.random() * 50 + 1)}`;
      const componentsRequired = (bom?.components ?? []).map((c) => {
        const inv = state.inventory.find((i) => i.materialNumber === c.componentMaterialNumber);
        return {
          materialNumber: c.componentMaterialNumber,
          description: c.componentDescription,
          requiredQty: c.quantityPerUnit * input.plannedQuantity,
          availableQty: inv?.unrestrictedStock ?? 0,
          issuedQty: 0,
        };
      });

      const po: ProductionOrder = {
        orderNumber,
        materialNumber: mat.materialNumber,
        materialDescription: mat.description,
        plantCode: '1000',
        storageLocation: 'FG01',
        workCentreCode: bom?.workCentreCode ?? 'WC-ASY01',
        plannedQuantity: input.plannedQuantity,
        confirmedQuantity: 0,
        startDate: input.startDate,
        endDate: input.endDate,
        status: 'Planned',
        componentsRequired,
      };

      commitState((prev) => ({
        ...prev,
        productionOrders: [po, ...prev.productionOrders],
        auditLogs: appendAudit(prev, 'CO01', 'Create Production Order', orderNumber, `${mat.materialNumber} x ${input.plannedQuantity}`),
      }));
      notify('success', `Production Order ${orderNumber} Created`, `${componentsRequired.length} BOM components calculated.`);
      return po;
    },
    [activeRole, commitState, notify, state.boms, state.inventory, state.materials, state.productionOrders.length]
  );

  const advanceProductionOrder = useCallback(
    (orderNumber: string, action: 'release' | 'issue' | 'confirm' | 'complete') => {
      const ord = state.productionOrders.find((p) => p.orderNumber === orderNumber);
      if (!ord) return;

      if (action === 'release') {
        commitState((prev) => ({
          ...prev,
          productionOrders: prev.productionOrders.map((o) =>
            o.orderNumber === orderNumber ? { ...o, status: 'Released' } : o
          ),
          auditLogs: appendAudit(prev, 'CO02', 'Release Production Order', orderNumber, 'Released to shop floor'),
        }));
        notify('success', `${orderNumber} Released`);
      } else if (action === 'issue') {
        // Deduct BOM components via Movement 261
        for (const comp of ord.componentsRequired) {
          const inv = state.inventory.find((i) => i.materialNumber === comp.materialNumber);
          if (!inv || inv.unrestrictedStock < comp.requiredQty) {
            notify('error', `Shortage on ${comp.materialNumber}`, `Need ${comp.requiredQty}, Available ${inv?.unrestrictedStock ?? 0}`);
            return;
          }
        }
        commitState((prev) => {
          let invCopy = [...prev.inventory];
          const newDocs: MaterialDocument[] = [];
          ord.componentsRequired.forEach((comp, idx) => {
            invCopy = invCopy.map((i) =>
              i.materialNumber === comp.materialNumber
                ? { ...i, unrestrictedStock: Math.max(0, i.unrestrictedStock - comp.requiredQty), lastMovementDate: today }
                : i
            );
            newDocs.push({
              docNumber: `MATDOC-${5000001 + prev.materialDocuments.length + idx + 1}`,
              movementType: '261',
              movementDescription: 'Goods Issue to Production Order',
              materialNumber: comp.materialNumber,
              materialDescription: comp.description,
              quantity: comp.requiredQty,
              unit: 'EA',
              plantCode: '1000',
              storageLocation: 'RM01',
              referenceDoc: ord.orderNumber,
              batchNumber: 'B26101',
              postingDate: today,
              postedBy: activeUser.fullName,
              value: comp.requiredQty * 1500,
            });
          });
          return {
            ...prev,
            inventory: invCopy,
            materialDocuments: [...newDocs, ...prev.materialDocuments],
            productionOrders: prev.productionOrders.map((o) =>
              o.orderNumber === orderNumber
                ? {
                    ...o,
                    status: 'Components Issued',
                    componentsRequired: o.componentsRequired.map((c) => ({ ...c, issuedQty: c.requiredQty })),
                  }
                : o
            ),
            auditLogs: appendAudit(prev, 'CO02', 'Issue Components (Mvt 261)', orderNumber, `Issued ${ord.componentsRequired.length} BOM components`),
          };
        });
        notify('success', `Components Issued (261) for ${orderNumber}`);
      } else if (action === 'confirm' || action === 'complete') {
        commitState((prev) => {
          const invExists = prev.inventory.some((i) => i.materialNumber === ord.materialNumber && i.plantCode === ord.plantCode);
          const inventory = invExists
            ? prev.inventory.map((i) =>
                i.materialNumber === ord.materialNumber && i.plantCode === ord.plantCode
                  ? { ...i, unrestrictedStock: i.unrestrictedStock + ord.plannedQuantity, lastMovementDate: today }
                  : i
              )
            : prev.inventory;
          return {
            ...prev,
            inventory,
            productionOrders: prev.productionOrders.map((o) =>
              o.orderNumber === orderNumber
                ? { ...o, status: 'Completed', confirmedQuantity: o.plannedQuantity }
                : o
            ),
            materialDocuments: [
              {
                docNumber: `MATDOC-${5000001 + prev.materialDocuments.length + 1}`,
                movementType: '101',
                movementDescription: 'Goods Receipt from Production Order',
                materialNumber: ord.materialNumber,
                materialDescription: ord.materialDescription,
                quantity: ord.plannedQuantity,
                unit: 'EA',
                plantCode: ord.plantCode,
                storageLocation: 'FG01',
                referenceDoc: ord.orderNumber,
                batchNumber: `PROD-${ord.orderNumber.slice(-4)}`,
                postingDate: today,
                postedBy: activeUser.fullName,
                value: ord.plannedQuantity * 45000,
              },
              ...prev.materialDocuments,
            ],
            auditLogs: appendAudit(prev, 'CO02', 'Confirm & GR Production (101)', orderNumber, `Produced +${ord.plannedQuantity} ${ord.materialNumber}`),
          };
        });
        notify('success', `${orderNumber} Confirmed & Received (+${ord.plannedQuantity})`);
      }
    },
    [activeUser.fullName, commitState, notify, state.inventory, state.productionOrders]
  );

  const runMRP = useCallback(
    (singleMaterialNumber?: string) => {
      if (!activeRole.permissions.runMRP) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot execute MRP runs.`);
        return { shortages: 0, prsCreated: 0 };
      }
      const targetMats = singleMaterialNumber
        ? state.materials.filter((m) => m.materialNumber === singleMaterialNumber)
        : state.materials;

      let shortages = 0;
      const newPRs: PurchaseRequisition[] = [];

      targetMats.forEach((mat) => {
        const inv = state.inventory.find((i) => i.materialNumber === mat.materialNumber);
        const avail = inv?.unrestrictedStock ?? 0;
        const openPoQty = state.purchaseOrders
          .filter((p) => p.materialNumber === mat.materialNumber && p.releaseStatus !== 'Fully Received')
          .reduce((s, p) => s + (p.quantity - p.receivedQuantity), 0);
        const openPrQty = state.purchaseRequisitions
          .filter((r) => r.materialNumber === mat.materialNumber && !r.linkedPoNumber && r.approvalStatus !== 'Rejected')
          .reduce((s, r) => s + r.quantity, 0);

        const netPos = avail + openPoQty + openPrQty;
        if (netPos < mat.reorderLevel) {
          shortages += 1;
          const orderQty = Math.max(mat.maximumStock - netPos, Math.round(mat.dailyDemandAvg * (mat.leadTimeDays + 14)));
          const d = new Date(today);
          d.setDate(d.getDate() + mat.leadTimeDays);
          newPRs.push({
            prNumber: `PR-${100001 + state.purchaseRequisitions.length + newPRs.length + Math.floor(Math.random() * 50)}`,
            documentDate: today,
            materialNumber: mat.materialNumber,
            materialDescription: mat.description,
            quantity: orderQty,
            unit: mat.baseUom,
            deliveryDate: d.toISOString().split('T')[0],
            plantCode: mat.plantCode,
            storageLocation: mat.storageLocation,
            purchasingGroup: 'PG1',
            estimatedPrice: mat.standardPrice,
            accountAssignment: 'Stock',
            costCentre: 'CC-1000-MRP',
            requester: 'MRP Planning Engine (MD01)',
            approvalStatus: 'Pending Approval',
            notes: `Auto-generated by MRP (${singleMaterialNumber ? 'MD02' : 'MD01'}): Net position ${netPos} < ROL ${mat.reorderLevel}`,
          });
        }
      });

      if (newPRs.length > 0) {
        commitState((prev) => ({
          ...prev,
          purchaseRequisitions: [...newPRs, ...prev.purchaseRequisitions],
          approvals: [
            ...newPRs.map((pr) => ({
              id: `WF-${pr.prNumber}`,
              documentType: 'Purchase Requisition' as const,
              documentNumber: pr.prNumber,
              requester: pr.requester,
              approverRole: 'PROC_MGR' as const,
              submissionDate: today,
              amount: pr.quantity * pr.estimatedPrice,
              status: 'Pending Approval' as const,
              comments: pr.notes ?? 'MRP generated',
              history: [{ timestamp: today, actor: 'MRP Engine', action: 'Generated', comment: singleMaterialNumber ? 'MD02' : 'MD01' }],
            })),
            ...prev.approvals,
          ],
          auditLogs: appendAudit(prev, singleMaterialNumber ? 'MD02' : 'MD01', 'Execute MRP Run', singleMaterialNumber ?? 'ALL-PLANTS', `Identified ${shortages} shortages, generated ${newPRs.length} PRs`),
        }));
      }

      notify(
        newPRs.length > 0 ? 'success' : 'info',
        `MRP Run Completed (${singleMaterialNumber ? 'MD02' : 'MD01'})`,
        `${shortages} net shortages found · ${newPRs.length} Purchase Requisitions generated.`
      );
      return { shortages, prsCreated: newPRs.length };
    },
    [activeRole, commitState, notify, state.inventory, state.materials, state.purchaseOrders, state.purchaseRequisitions]
  );

  // Quality & Returns
  const evaluateInspectionLot = useCallback(
    (lotNumber: string, inspectedQty: number, defectiveQty: number, decision: InspectionLot['decision'], notes: string) => {
      if (!activeRole.permissions.manageQuality) {
        notify('error', 'Permission Denied', `${activeRole.name} cannot record QM usage decisions.`);
        return;
      }
      const lot = state.inspectionLots.find((l) => l.lotNumber === lotNumber);
      if (!lot) return;
      const score = Math.max(0, Math.round(((inspectedQty - defectiveQty) / Math.max(1, inspectedQty)) * 100));
      const releasedQty = decision === 'Accepted (Unrestricted)' ? lot.lotQuantity : decision === 'Partial Release' ? Math.max(0, lot.lotQuantity - defectiveQty) : 0;
      const blockedQty = lot.lotQuantity - releasedQty;

      commitState((prev) => ({
        ...prev,
        inspectionLots: prev.inspectionLots.map((l) =>
          l.lotNumber === lotNumber
            ? { ...l, inspectedQuantity: inspectedQty, defectiveQuantity: defectiveQty, decision, defectNotes: notes, qualityScore: score }
            : l
        ),
        inventory: prev.inventory.map((i) =>
          i.materialNumber === lot.materialNumber && i.plantCode === lot.plantCode
            ? {
                ...i,
                qualityInspectionStock: Math.max(0, i.qualityInspectionStock - lot.lotQuantity),
                unrestrictedStock: i.unrestrictedStock + releasedQty,
                blockedStock: i.blockedStock + blockedQty,
              }
            : i
        ),
        qualityNotifications:
          blockedQty > 0
            ? [
                {
                  notificationId: `QN-${40001 + prev.qualityNotifications.length + 1}`,
                  lotNumber,
                  materialNumber: lot.materialNumber,
                  vendorCode: lot.vendorCode,
                  severity: blockedQty > 10 ? 'Critical' : 'Major',
                  issueSummary: `${blockedQty} units moved to Blocked Stock: ${notes}`,
                  status: 'Open',
                  createdDate: today,
                },
                ...prev.qualityNotifications,
              ]
            : prev.qualityNotifications,
        auditLogs: appendAudit(prev, 'QA32', 'QM Usage Decision', lotNumber, `${decision} · Score ${score}%`),
      }));
      notify('success', `Inspection Lot ${lotNumber} Evaluated`, `Decision: ${decision}`);
    },
    [activeRole, commitState, notify, state.inspectionLots]
  );

  const createReturnOrder = useCallback(
    (input: { returnType: ReturnOrder['returnType']; referenceDoc: string; partyId: string; materialNumber: string; quantity: number; reason: string }) => {
      const mat = state.materials.find((m) => m.materialNumber === input.materialNumber);
      if (!mat) return null;
      const partyName =
        input.returnType === 'Customer Return'
          ? state.customers.find((c) => c.customerId === input.partyId)?.name ?? input.partyId
          : state.vendors.find((v) => v.vendorCode === input.partyId)?.name ?? input.partyId;
      const rmaNumber = `RMA-${650001 + state.returnOrders.length + Math.floor(Math.random() * 40 + 1)}`;
      const rma: ReturnOrder = {
        rmaNumber,
        returnType: input.returnType,
        referenceDoc: input.referenceDoc,
        partyId: input.partyId,
        partyName,
        materialNumber: mat.materialNumber,
        materialDescription: mat.description,
        quantity: input.quantity,
        reason: input.reason,
        returnDeliveryNumber: `RDEL-${89000 + state.returnOrders.length + 1}`,
        qiDisposition: 'Pending Inspection',
        resolution: 'Pending',
        resolutionValue: input.quantity * mat.standardPrice,
        createdDate: today,
        status: 'Received',
      };
      commitState((prev) => ({
        ...prev,
        returnOrders: [rma, ...prev.returnOrders],
        auditLogs: appendAudit(prev, 'RMA', `Create ${input.returnType}`, rmaNumber, `${mat.materialNumber} x ${input.quantity}`),
      }));
      notify('success', `Return Order ${rmaNumber} Created`);
      return rma;
    },
    [commitState, notify, state.customers, state.materials, state.returnOrders.length, state.vendors]
  );

  const processReturnOrder = useCallback(
    (rmaNumber: string, disposition: ReturnOrder['qiDisposition'], resolution: ReturnOrder['resolution']) => {
      const rma = state.returnOrders.find((r) => r.rmaNumber === rmaNumber);
      if (!rma) return;
      commitState((prev) => ({
        ...prev,
        returnOrders: prev.returnOrders.map((r) =>
          r.rmaNumber === rmaNumber ? { ...r, qiDisposition: disposition, resolution, status: 'Resolved' } : r
        ),
        inventory: prev.inventory.map((i) => {
          if (i.materialNumber !== rma.materialNumber) return i;
          if (disposition === 'Reusable Stock') {
            return { ...i, unrestrictedStock: i.unrestrictedStock + rma.quantity };
          }
          if (disposition === 'Repairable Stock') {
            return { ...i, qualityInspectionStock: i.qualityInspectionStock + rma.quantity };
          }
          if (disposition === 'Scrap Stock') {
            return { ...i, blockedStock: i.blockedStock + rma.quantity };
          }
          return i;
        }),
        auditLogs: appendAudit(prev, 'RMA', 'Resolve Return Order', rmaNumber, `${disposition} · ${resolution}`),
      }));
      notify('success', `Return ${rmaNumber} Resolved`, `${disposition} → ${resolution}`);
    },
    [commitState, notify, state.returnOrders]
  );

  // Approvals
  const decideApproval = useCallback(
    (workflowId: string, decision: 'Approved' | 'Rejected', comment: string) => {
      const wf = state.approvals.find((a) => a.id === workflowId);
      if (!wf) return;
      commitState((prev) => ({
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === workflowId
            ? {
                ...a,
                status: decision,
                comments: comment || decision,
                history: [...a.history, { timestamp: today, actor: activeUser.fullName, action: decision, comment }],
              }
            : a
        ),
        purchaseRequisitions:
          wf.documentType === 'Purchase Requisition'
            ? prev.purchaseRequisitions.map((p) =>
                p.prNumber === wf.documentNumber ? { ...p, approvalStatus: decision } : p
              )
            : prev.purchaseRequisitions,
        purchaseOrders:
          wf.documentType === 'Purchase Order'
            ? prev.purchaseOrders.map((p) =>
                p.poNumber === wf.documentNumber
                  ? {
                      ...p,
                      approvalStatus: decision,
                      releaseStatus: decision === 'Approved' ? 'Released' : 'Not Released',
                    }
                  : p
              )
            : prev.purchaseOrders,
        vendorInvoices:
          wf.documentType === 'Vendor Invoice'
            ? prev.vendorInvoices.map((inv) =>
                inv.invoiceNumber === wf.documentNumber ? { ...inv, approvalStatus: decision } : inv
              )
            : prev.vendorInvoices,
        auditLogs: appendAudit(prev, 'SBWP', `Workflow ${decision}`, wf.documentNumber, `${wf.documentType}: ${comment}`),
      }));
      notify(decision === 'Approved' ? 'success' : 'warning', `${wf.documentNumber} ${decision}`, comment);
    },
    [activeUser.fullName, commitState, notify, state.approvals]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [commitState]
  );

  const markAllNotificationsRead = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [commitState]);

  const addDemandPoints = useCallback(
    (materialNumber: string, rows: { period: string; actualDemand: number }[]) => {
      commitState((prev) => {
        const filtered = prev.demandHistory.filter((d) => d.materialNumber !== materialNumber);
        const added = rows.map((r) => ({
          period: r.period,
          materialNumber,
          actualDemand: r.actualDemand,
          forecastedDemand: r.actualDemand,
        }));
        return {
          ...prev,
          demandHistory: [...filtered, ...added],
          auditLogs: appendAudit(prev, 'DP', 'Upload Historical Demand', materialNumber, `Loaded ${rows.length} demand periods`),
        };
      });
      notify('success', `Demand History Updated for ${materialNumber}`, `${rows.length} periods imported.`);
    },
    [commitState, notify]
  );

  const addAIRecommendations = useCallback(
    (recs: Omit<AIRecommendation, 'id' | 'status' | 'createdAt'>[]) => {
      commitState((prev) => ({
        ...prev,
        aiRecommendations: [
          ...recs.map((r, i) => ({
            ...r,
            id: `AIR-${Date.now()}-${i}`,
            status: 'Pending' as const,
            createdAt: today,
          })),
          ...prev.aiRecommendations,
        ].slice(0, 20),
      }));
    },
    [commitState]
  );

  const handleAIRecommendation = useCallback(
    (id: string, decision: 'Accepted' | 'Rejected') => {
      const rec = state.aiRecommendations.find((r) => r.id === id);
      if (!rec) return;

      if (decision === 'Accepted' && rec.suggestedActionType === 'CREATE_PR' && rec.payload?.materialNumber) {
        const mat = state.materials.find((m) => m.materialNumber === rec.payload?.materialNumber);
        if (mat) {
          createPR({
            materialNumber: mat.materialNumber,
            materialDescription: mat.description,
            quantity: rec.payload.quantity ?? Math.max(mat.reorderLevel, 100),
            unit: mat.baseUom,
            deliveryDate: '2026-12-10',
            plantCode: rec.payload.plantCode ?? mat.plantCode,
            storageLocation: mat.storageLocation,
            purchasingGroup: 'PG1',
            estimatedPrice: mat.standardPrice,
            accountAssignment: 'Stock',
            costCentre: 'CC-1000-AI',
            requester: `AI Recommendation (${activeUser.fullName})`,
            submitImmediately: true,
            notes: `Accepted AI Analyst recommendation: ${rec.title}`,
          });
        }
      } else if (decision === 'Accepted' && rec.suggestedActionType === 'SWITCH_ROUTE' && rec.payload?.shipmentId) {
        updateShipmentStatus(rec.payload.shipmentId, 'In Transit', 'Rerouted via AI Optimized Express Corridor');
      }

      commitState((prev) => ({
        ...prev,
        aiRecommendations: prev.aiRecommendations.map((r) => (r.id === id ? { ...r, status: decision } : r)),
        auditLogs: appendAudit(prev, 'AI-OPT', `AI Recommendation ${decision}`, id, rec.title),
      }));
      notify(decision === 'Accepted' ? 'success' : 'info', `Recommendation ${decision}`, rec.title);
    },
    [activeUser.fullName, commitState, createPR, notify, state.aiRecommendations, state.materials, updateShipmentStatus]
  );

  // Transporeon Backend Integration Wrappers
  const saveTransporeonConfig = useCallback(
    async (input: Record<string, unknown>) => {
      try {
        const res = await fetch('/api/transporeon/config', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          notify('error', 'Transporeon Config Error', data.error || 'Failed to save configuration');
          return false;
        }
        const cfg = data.config ?? data;
        setTransporeonConfig(cfg);
        if (data.erpState) {
          setState(data.erpState);
        }
        notify('success', 'Transporeon Configuration Saved', `Environment: ${cfg.environment.toUpperCase()}`);
        return true;
      } catch (err) {
        notify('error', 'Network Error', err instanceof Error ? err.message : 'Unable to reach backend');
        return false;
      }
    },
    [notify]
  );

  const testTransporeonConnection = useCallback(async () => {
    try {
      const res = await fetch('/api/transporeon/test-connection', { method: 'POST' });
      const data = await res.json();
      if (data.config) setTransporeonConfig(data.config);
      if (data.erpState) setState(data.erpState);
      if (data.ok) {
        notify('success', 'Transporeon Connection Verified', data.message);
      } else {
        notify('error', `Transporeon Auth Failed (HTTP ${data.status || res.status})`, data.message || data.error);
      }
      return { ok: Boolean(data.ok), status: Number(data.status || res.status), message: String(data.message || data.error || '') };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection test failed';
      notify('error', 'Connection Error', msg);
      return { ok: false, status: 500, message: msg };
    }
  }, [notify]);

  const fetchTransporeonTransports = useCallback(
    async (filters: Record<string, unknown> = {}) => {
      try {
        const res = await fetch('/api/transporeon/transports/fetch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(filters),
        });
        const data = await res.json();
        if (data.config) setTransporeonConfig(data.config);
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('success', 'Transporeon Transports Retrieved', `Loaded ${(data.records || []).length} record(s).`);
          return true;
        }
        notify('error', `Retrieve Transports Failed (HTTP ${res.status})`, data.error || 'Transporeon API error');
        return false;
      } catch (err) {
        notify('error', 'Network Error', err instanceof Error ? err.message : 'Failed to fetch transports');
        return false;
      }
    },
    [notify]
  );

  const acceptTransporeonTransport = useCallback(
    async (transportId: string, schedulerEmail?: string) => {
      try {
        const res = await fetch('/api/transporeon/nto/accept', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transport_id: transportId, scheduler_email: schedulerEmail }),
        });
        const data = await res.json();
        if (data.config) setTransporeonConfig(data.config);
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('success', `Transport ${transportId} Accepted`, `API Ref: ${data.apiResponseReference}`);
          return true;
        }
        notify('error', `Accept Failed (HTTP ${res.status})`, data.error || 'Previous status retained');
        return false;
      } catch (err) {
        notify('error', 'Network Error', err instanceof Error ? err.message : 'Failed to accept NTO');
        return false;
      }
    },
    [notify]
  );

  const declineTransporeonTransport = useCallback(
    async (transportId: string, reasonQualifier: string, reasonComment: string, schedulerEmail?: string) => {
      try {
        const res = await fetch('/api/transporeon/nto/decline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transport_id: transportId,
            reason_qualifier: reasonQualifier,
            reason_comment: reasonComment,
            scheduler_email: schedulerEmail,
          }),
        });
        const data = await res.json();
        if (data.config) setTransporeonConfig(data.config);
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('warning', `Transport ${transportId} Declined`, `Reason: ${reasonQualifier}`);
          return true;
        }
        notify('error', `Decline Failed (HTTP ${res.status})`, data.error || 'Previous status retained');
        return false;
      } catch (err) {
        notify('error', 'Network Error', err instanceof Error ? err.message : 'Failed to decline NTO');
        return false;
      }
    },
    [notify]
  );

  const assignSapShipmentToTransporeon = useCallback(
    async (transportId: string, sapShipmentId: string, internalLogisticsRef?: string) => {
      try {
        const res = await fetch('/api/transporeon/assign-sap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transportId, sapShipmentId, internalLogisticsRef }),
        });
        const data = await res.json();
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('success', `Linked ${transportId} ↔ ${sapShipmentId}`, 'SAP TMS assignment updated');
          return true;
        }
        notify('error', 'Assignment Failed', data.error || 'Could not link shipment');
        return false;
      } catch (err) {
        notify('error', 'Network Error', err instanceof Error ? err.message : 'Assignment error');
        return false;
      }
    },
    [notify]
  );

  const mapSapShipmentToTransporeon = useCallback(
    async (shipmentId: string) => {
      try {
        const res = await fetch('/api/transporeon/map-from-sap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ shipmentId }),
        });
        const data = await res.json();
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('success', `Mapped ${shipmentId} to Transporeon`, `Transport ID: ${data.transport?.transportId}`);
          return true;
        }
        notify('error', 'Mapping Failed', data.error || 'Could not map shipment');
        return false;
      } catch (err) {
        notify('error', 'Network Error', err instanceof Error ? err.message : 'Mapping error');
        return false;
      }
    },
    [notify]
  );

  const allocateVehicleToTransporeon = useCallback(
    async (
      action: 'allocate' | 'deallocate' | 'clear',
      input: {
        identifier_type: string;
        identifier_value: string;
        transport_id: string;
        vehicle_number: string;
        registration_number: string;
        driver_name?: string;
        driver_phone?: string;
        reason?: string;
      }
    ) => {
      try {
        let res: Response;
        if (action === 'clear') {
          res = await fetch(
            `/api/transporeon/allocation/${encodeURIComponent(input.identifier_type)}/${encodeURIComponent(
              input.identifier_value
            )}?transportId=${encodeURIComponent(input.transport_id)}&vehicleNumber=${encodeURIComponent(
              input.vehicle_number
            )}`,
            { method: 'DELETE' }
          );
        } else {
          res = await fetch(action === 'allocate' ? '/api/transporeon/allocation' : '/api/transporeon/deallocation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
          });
        }
        const data = await res.json();
        if (data.config) setTransporeonConfig(data.config);
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify(
            'success',
            action === 'allocate'
              ? `Vehicle ${input.registration_number} Allocated`
              : action === 'deallocate'
                ? 'Vehicle Deallocated'
                : 'Allocation Cleared',
            `Transport ${input.transport_id}`
          );
          return true;
        }
        notify('error', `Vehicle ${action} Failed (HTTP ${res.status})`, data.error || 'RTV API rejected request');
        return false;
      } catch (err) {
        notify('error', 'Network Error', err instanceof Error ? err.message : 'Allocation request failed');
        return false;
      }
    },
    [notify]
  );

  const sendTransporeonStatusUpdate = useCallback(
    async (input: {
      identifier_type: string;
      identifier_value: string;
      transport_id: string;
      vehicle_number: string;
      license_plate: string;
      latitude?: number;
      longitude?: number;
      current_location: string;
      eta?: string;
      milestone: TransporeonMilestoneStage;
      delivery_status: string;
    }) => {
      try {
        const res = await fetch('/api/transporeon/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (data.config) setTransporeonConfig(data.config);
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('success', `Visibility Status Dispatched`, `${input.transport_id} → ${input.milestone}`);
          return true;
        }
        notify('error', `Visibility Update Failed (HTTP ${res.status})`, data.error || 'RTV status rejected');
        return false;
      } catch (err) {
        notify('error', 'Network Error', err instanceof Error ? err.message : 'Status update failed');
        return false;
      }
    },
    [notify]
  );

  const syncTransporeon = useCallback(
    async (
      mode: 'ALL_TRANSPORTS' | 'ASSIGNED_TRANSPORTS' | 'SHIPMENT_VISIBILITY' | 'SELECTED_TRANSPORT',
      transportId?: string
    ) => {
      try {
        const res = await fetch('/api/transporeon/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode, transportId }),
        });
        const data = await res.json();
        if (data.config) setTransporeonConfig(data.config);
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('success', 'Synchronization Completed', `${mode.replace(/_/g, ' ')}`);
          return true;
        }
        notify('error', `Sync Failed (HTTP ${res.status})`, data.error || 'Synchronization error');
        return false;
      } catch (err) {
        notify('error', 'Sync Error', err instanceof Error ? err.message : 'Sync request failed');
        return false;
      }
    },
    [notify]
  );

  const retryTransporeonRequest = useCallback(
    async (requestId: string) => {
      try {
        const res = await fetch(`/api/transporeon/retry/${encodeURIComponent(requestId)}`, { method: 'POST' });
        const data = await res.json();
        if (data.config) setTransporeonConfig(data.config);
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('success', `Retry Succeeded for ${requestId}`);
          return true;
        }
        notify('error', `Retry Failed (HTTP ${res.status})`, data.error || 'Upstream still failing');
        return false;
      } catch (err) {
        notify('error', 'Retry Error', err instanceof Error ? err.message : 'Retry failed');
        return false;
      }
    },
    [notify]
  );

  const runTransporeonTests = useCallback(
    async (mode: 'live' | 'demo') => {
      try {
        const res = await fetch('/api/transporeon/tests/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode }),
        });
        const data = await res.json();
        if (data.config) setTransporeonConfig(data.config);
        if (data.erpState) setState(data.erpState);
        const results = (data.results || []) as TransporeonTestResult[];
        const passed = results.filter((r) => r.status === 'Pass').length;
        notify(
          passed === results.length ? 'success' : 'warning',
          `Transporeon Test Suite (${mode === 'demo' ? 'Demo Mock' : 'Live API'})`,
          `${passed}/${results.length} test cases passed.`
        );
        return results;
      } catch (err) {
        notify('error', 'Test Runner Failed', err instanceof Error ? err.message : 'Error running tests');
        return [];
      }
    },
    [notify]
  );

  const simulateWebhookPush = useCallback(
    async (payload: Record<string, unknown>) => {
      try {
        const res = await fetch('/api/transporeon/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.erpState) setState(data.erpState);
        if (res.ok && data.ok) {
          notify('success', 'Webhook Event Processed', `Updated ${data.transport?.transportId}`);
          return true;
        }
        notify('error', `Webhook Rejected (HTTP ${res.status})`, data.error || 'Invalid webhook');
        return false;
      } catch (err) {
        notify('error', 'Webhook Error', err instanceof Error ? err.message : 'Failed');
        return false;
      }
    },
    [notify]
  );

  // Scheduled Auto-Sync Timer
  useEffect(() => {
    const intervalSec = transporeonConfig?.autoSyncIntervalSec ?? 0;
    if (!intervalSec || intervalSec < 15) return;
    const timer = setInterval(() => {
      syncTransporeon('ALL_TRANSPORTS');
    }, intervalSec * 1000);
    return () => clearInterval(timer);
  }, [syncTransporeon, transporeonConfig?.autoSyncIntervalSec]);

  const value: ERPContextValue = {
    state,
    loading,
    activeUser,
    activeRole,
    isLoggedIn,
    activeModule,
    activeSubTab,
    activeMode,
    activeTCode,
    selectedDocId,
    darkMode,
    aiDrawerOpen,
    toasts,
    setDarkMode,
    setAiDrawerOpen,
    dismissToast,
    notify,
    loginAsUser,
    logout,
    switchUser,
    navigateToModule,
    navigateToTCode,
    resetDemoData,
    saveOrgEntity,
    deleteOrgEntity,
    saveMaterial,
    deleteMaterial,
    saveVendor,
    saveCustomer,
    createPR,
    updatePR,
    deletePR,
    submitPR,
    createRFQ,
    recordQuotation,
    awardQuotationToPO,
    createPO,
    updatePO,
    releasePO,
    postGoodsReceipt,
    reverseGoodsReceipt,
    createVendorInvoice,
    postStockMovement,
    adjustInventoryStock,
    createWarehouseTask,
    advanceWarehouseTask,
    binToBinTransfer,
    createSalesOrder,
    updateSalesOrder,
    createOutboundDelivery,
    advanceOutboundDelivery,
    createBillingDocument,
    markBillingPaid,
    saveVehicle,
    createShipment,
    updateShipmentStatus,
    createProductionOrder,
    advanceProductionOrder,
    runMRP,
    evaluateInspectionLot,
    createReturnOrder,
    processReturnOrder,
    decideApproval,
    markNotificationRead,
    markAllNotificationsRead,
    addDemandPoints,
    addAIRecommendations,
    handleAIRecommendation,
    transporeonConfig,
    refreshTransporeonConfig,
    saveTransporeonConfig,
    testTransporeonConnection,
    fetchTransporeonTransports,
    acceptTransporeonTransport,
    declineTransporeonTransport,
    assignSapShipmentToTransporeon,
    mapSapShipmentToTransporeon,
    allocateVehicleToTransporeon,
    sendTransporeonStatusUpdate,
    syncTransporeon,
    retryTransporeonRequest,
    runTransporeonTests,
    simulateWebhookPush,
  };

  return <ERPContext.Provider value={value}>{children}</ERPContext.Provider>;
};

export function useERP() {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used within ERPProvider');
  return ctx;
}
