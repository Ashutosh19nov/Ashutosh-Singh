import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createInitialERPState } from './src/data/seedData.ts';
import type { ERPState, TransporeonMilestoneStage } from './src/types/erp.ts';
import {
  allocateVehicleToTransporeon,
  ensureDemoSandboxPopulated,
  fetchTransporeonTransports,
  getPublicTransporeonConfig,
  processWebhookPush,
  propagateTransportToSapShipment,
  respondToNtoTransport,
  runTransporeonIntegrationTests,
  sendTransporeonStatusUpdate,
  testTransporeonConnection,
  updateTransporeonConfig,
  verifyWebhookSecret,
} from './server/transporeonService.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

function resolveDataDir(): string {
  const preferred = path.resolve(process.cwd(), 'data');
  try {
    if (!fs.existsSync(preferred)) {
      fs.mkdirSync(preferred, { recursive: true });
    }
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const fallback = '/tmp/gim-erp-data';
    try {
      if (!fs.existsSync(fallback)) {
        fs.mkdirSync(fallback, { recursive: true });
      }
    } catch {
      // In-memory fallback only
    }
    return fallback;
  }
}

const DATA_DIR = resolveDataDir();
const DB_FILE = path.join(DATA_DIR, 'erp-store.json');

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Ignore if filesystem is read-only
  }
}

function normalizeERPState(parsed: ERPState): ERPState {
  return {
    ...parsed,
    transporeonTransports: Array.isArray(parsed.transporeonTransports) ? parsed.transporeonTransports : [],
    transporeonAllocations: Array.isArray(parsed.transporeonAllocations) ? parsed.transporeonAllocations : [],
    transporeonSyncHistory: Array.isArray(parsed.transporeonSyncHistory) ? parsed.transporeonSyncHistory : [],
    transporeonApiLogs: Array.isArray(parsed.transporeonApiLogs) ? parsed.transporeonApiLogs : [],
    transporeonTestResults: Array.isArray(parsed.transporeonTestResults) ? parsed.transporeonTestResults : [],
  };
}

function saveStore(state: ERPState) {
  try {
    ensureDataDir();
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch {
    // Keep serving cleanly in-memory if disk persistence is unavailable
  }
}

function loadStore(): ERPState {
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const state = normalizeERPState(JSON.parse(raw) as ERPState);
      if (ensureDemoSandboxPopulated(state)) {
        saveStore(state);
      }
      return state;
    } catch {
      const initial = createInitialERPState();
      ensureDemoSandboxPopulated(initial);
      saveStore(initial);
      return initial;
    }
  }
  const initial = createInitialERPState();
  ensureDemoSandboxPopulated(initial);
  saveStore(initial);
  return initial;
}

let cachedState: ERPState = loadStore();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', companyCode: 'GIM001' });
  });

  // Load ERP State
  app.get('/api/erp/state', (_req, res) => {
    res.json(cachedState);
  });

  // Persist ERP State
  app.put('/api/erp/state', (req, res) => {
    try {
      const nextState = req.body as ERPState;
      if (!nextState || !Array.isArray(nextState.materials)) {
        res.status(400).json({ error: 'Invalid ERP state payload' });
        return;
      }
      cachedState = nextState;
      saveStore(cachedState);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to persist ERP state' });
    }
  });

  // Reset Demo Data
  app.post('/api/erp/reset', (_req, res) => {
    cachedState = createInitialERPState();
    ensureDemoSandboxPopulated(cachedState);
    saveStore(cachedState);
    res.json(cachedState);
  });

  // ==========================================
  // TRANSPOREON INTEGRATION ROUTES (SERVER-SIDE ONLY)
  // ==========================================
  const resolveAppUrl = (req: express.Request) =>
    process.env.APP_URL || `${req.protocol}://${req.get('host') || `localhost:${PORT}`}`;

  app.get('/api/transporeon/config', (req, res) => {
    res.json(getPublicTransporeonConfig(resolveAppUrl(req)));
  });

  app.put('/api/transporeon/config', (req, res) => {
    try {
      updateTransporeonConfig(req.body || {});
      const populated = ensureDemoSandboxPopulated(cachedState);
      if (populated) {
        saveStore(cachedState);
      }
      res.json({
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        ...(populated ? { erpState: cachedState } : {}),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid Transporeon configuration' });
    }
  });

  app.post('/api/transporeon/test-connection', async (req, res) => {
    try {
      const result = await testTransporeonConnection(cachedState, resolveAppUrl(req));
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({ ...result, erpState: cachedState });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Connection test failed' });
    }
  });

  app.post('/api/transporeon/transports/fetch', async (req, res) => {
    try {
      const result = await fetchTransporeonTransports(cachedState, req.body || {});
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({
        ...result,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to fetch transports' });
    }
  });

  app.post('/api/transporeon/nto/accept', async (req, res) => {
    try {
      const { transport_id, scheduler_email } = req.body || {};
      if (!transport_id) {
        res.status(400).json({ error: 'transport_id is mandatory' });
        return;
      }
      const result = await respondToNtoTransport(cachedState, 'accept', {
        transport_id: String(transport_id),
        scheduler_email: scheduler_email ? String(scheduler_email) : undefined,
      });
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({
        ...result,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to accept transport' });
    }
  });

  app.post('/api/transporeon/nto/decline', async (req, res) => {
    try {
      const { transport_id, scheduler_email, reason_qualifier, reason_comment } = req.body || {};
      if (!transport_id) {
        res.status(400).json({ error: 'transport_id is mandatory' });
        return;
      }
      const result = await respondToNtoTransport(cachedState, 'decline', {
        transport_id: String(transport_id),
        scheduler_email: scheduler_email ? String(scheduler_email) : undefined,
        reason_qualifier: reason_qualifier ? String(reason_qualifier) : undefined,
        reason_comment: reason_comment ? String(reason_comment) : undefined,
      });
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({
        ...result,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to decline transport' });
    }
  });

  app.post('/api/transporeon/allocation', async (req, res) => {
    try {
      const result = await allocateVehicleToTransporeon(cachedState, 'allocate', req.body || {});
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({
        ...result,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Vehicle allocation failed' });
    }
  });

  app.post('/api/transporeon/deallocation', async (req, res) => {
    try {
      const result = await allocateVehicleToTransporeon(cachedState, 'deallocate', req.body || {});
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({
        ...result,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Vehicle deallocation failed' });
    }
  });

  app.delete('/api/transporeon/allocation/:identifierType/:identifierValue', async (req, res) => {
    try {
      const { identifierType, identifierValue } = req.params;
      const transportId = String(req.query.transportId || identifierValue);
      const vehicleNumber = String(req.query.vehicleNumber || '');
      const result = await allocateVehicleToTransporeon(cachedState, 'clear', {
        identifier_type: identifierType,
        identifier_value: identifierValue,
        transport_id: transportId,
        vehicle_number: vehicleNumber,
        registration_number: '',
      });
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({
        ...result,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Clear allocation failed' });
    }
  });

  app.post('/api/transporeon/status', async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.transport_id || !body.current_location) {
        res.status(400).json({ error: 'transport_id and current_location are required' });
        return;
      }
      const result = await sendTransporeonStatusUpdate(cachedState, {
        identifier_type: String(body.identifier_type || 'transport_id'),
        identifier_value: String(body.identifier_value || body.transport_id),
        transport_id: String(body.transport_id),
        vehicle_number: String(body.vehicle_number || ''),
        license_plate: String(body.license_plate || ''),
        latitude: body.latitude !== undefined && body.latitude !== '' ? Number(body.latitude) : undefined,
        longitude: body.longitude !== undefined && body.longitude !== '' ? Number(body.longitude) : undefined,
        current_location: String(body.current_location),
        eta: body.eta ? String(body.eta) : undefined,
        milestone: (body.milestone || 'In Transit') as TransporeonMilestoneStage,
        delivery_status: String(body.delivery_status || 'IN_TRANSIT'),
      });
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({
        ...result,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Status update failed' });
    }
  });

  app.post('/api/transporeon/sync', async (req, res) => {
    try {
      const { mode = 'ALL_TRANSPORTS', transportId } = req.body || {};
      const result = await fetchTransporeonTransports(cachedState, {
        mode,
        transport_id: transportId ? String(transportId) : undefined,
      });
      saveStore(cachedState);
      res.status(result.ok ? 200 : result.status).json({
        ...result,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Synchronization failed' });
    }
  });

  app.post('/api/transporeon/retry/:requestId', async (req, res) => {
    try {
      const entry = cachedState.transporeonApiLogs.find((l) => l.requestId === req.params.requestId);
      if (!entry || !entry.retryAction) {
        res.status(404).json({ error: 'Retryable API log entry not found' });
        return;
      }
      const { operation, body } = entry.retryAction;
      let outcome: Record<string, unknown> = { ok: false, status: 400 };
      if (operation === 'TEST_CONNECTION') {
        outcome = await testTransporeonConnection(cachedState, resolveAppUrl(req));
      } else if (operation === 'FETCH_TRANSPORTS') {
        outcome = await fetchTransporeonTransports(cachedState, body as Record<string, string>);
      } else if (operation === 'ACCEPT_NTO') {
        outcome = await respondToNtoTransport(cachedState, 'accept', body as { transport_id: string });
      } else if (operation === 'DECLINE_NTO') {
        outcome = await respondToNtoTransport(cachedState, 'decline', body as { transport_id: string });
      } else if (operation === 'ALLOCATE_VEHICLE') {
        outcome = await allocateVehicleToTransporeon(cachedState, 'allocate', body as never);
      } else if (operation === 'DEALLOCATE_VEHICLE') {
        outcome = await allocateVehicleToTransporeon(cachedState, 'deallocate', body as never);
      } else if (operation === 'SEND_STATUS') {
        outcome = await sendTransporeonStatusUpdate(cachedState, body as never);
      }
      cachedState.transporeonApiLogs = cachedState.transporeonApiLogs.map((l) =>
        l.requestId === req.params.requestId ? { ...l, retriedCount: l.retriedCount + 1 } : l
      );
      saveStore(cachedState);
      res.status(outcome.ok ? 200 : Number(outcome.status) || 500).json({
        ...outcome,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Retry failed' });
    }
  });

  app.post('/api/transporeon/webhook', (req, res) => {
    const providedSecret = req.header('x-webhook-secret') || req.header('x-transporeon-signature');
    if (!verifyWebhookSecret(providedSecret)) {
      res.status(401).json({ error: 'Invalid webhook signature/secret' });
      return;
    }
    const result = processWebhookPush(cachedState, req.body || {});
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    saveStore(cachedState);
    res.json({ ok: true, transport: result.transport, erpState: cachedState });
  });

  app.post('/api/transporeon/tests/run', async (req, res) => {
    try {
      const mode = req.body?.mode === 'demo' ? 'demo' : 'live';
      const results = await runTransporeonIntegrationTests(cachedState, mode, resolveAppUrl(req));
      saveStore(cachedState);
      res.json({
        results,
        config: getPublicTransporeonConfig(resolveAppUrl(req)),
        erpState: cachedState,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Integration test suite failed' });
    }
  });

  app.post('/api/transporeon/assign-sap', (req, res) => {
    const { transportId, sapShipmentId, internalLogisticsRef } = req.body || {};
    const tp = cachedState.transporeonTransports.find((t) => t.transportId === transportId);
    const sh = cachedState.shipments.find((s) => s.shipmentId === sapShipmentId);
    if (!tp || !sh) {
      res.status(404).json({ error: 'Transport or SAP Shipment not found' });
      return;
    }
    cachedState.transporeonTransports = cachedState.transporeonTransports.map((t) =>
      t.transportId === transportId
        ? {
            ...t,
            linkedSapShipmentId: sh.shipmentId,
            internalLogisticsRef: internalLogisticsRef || `LOG-${sh.shipmentId}`,
            assignmentStatus: t.allocationStatus === 'Allocated' ? 'Allocated' : 'Assigned',
            milestoneStage:
              t.milestoneStage === 'Transport Created' || t.milestoneStage === 'Transport Accepted'
                ? 'Vehicle Assigned'
                : t.milestoneStage,
          }
        : t
    );
    const updated = cachedState.transporeonTransports.find((t) => t.transportId === transportId)!;
    propagateTransportToSapShipment(cachedState, updated);
    saveStore(cachedState);
    res.json({ ok: true, erpState: cachedState });
  });

  app.post('/api/transporeon/map-from-sap', (req, res) => {
    const { shipmentId, transportId } = req.body || {};
    const sh = cachedState.shipments.find((s) => s.shipmentId === shipmentId);
    if (!sh) {
      res.status(404).json({ error: 'SAP Shipment not found' });
      return;
    }
    const existing = cachedState.transporeonTransports.find(
      (t) => t.linkedSapShipmentId === sh.shipmentId || (transportId && t.transportId === transportId)
    );
    const now = new Date().toISOString();
    const tpId = existing?.transportId || transportId || `TP-SAP-${sh.shipmentId.replace('SHP-', '')}`;
    const veh = cachedState.vehicles.find((v) => v.vehicleNumber === sh.vehicleNumber);

    const mapped = {
      transportId: tpId,
      transportReference: sh.deliveryNumber || sh.shipmentId,
      shipper: 'Global Industrial Manufacturing Ltd. (GIM001)',
      carrier: sh.transporter,
      pickupLocation: sh.sourceLocation,
      deliveryLocation: sh.destination,
      pickupDate: sh.dispatchDate,
      deliveryDate: sh.expectedDeliveryDate,
      materialDescription: `SAP Shipment ${sh.shipmentId} Cargo (${sh.totalUnits} units)`,
      cargoQuantity: sh.totalUnits,
      cargoUnit: 'EA',
      weightKg: sh.totalUnits * 420,
      volumeCbm: sh.totalUnits * 1.4,
      transportMode: 'FTL Road',
      vehicleRequirements: veh?.vehicleType || '20ft Container',
      freightInformation: `${sh.routeName} · INR ${sh.freightCost}`,
      freightCost: sh.freightCost,
      currency: 'INR',
      transportStatus: sh.status.toUpperCase().replace(/\s+/g, '_'),
      acceptanceStatus: 'Accepted' as const,
      linkedSapShipmentId: sh.shipmentId,
      internalLogisticsRef: `LOG-${sh.shipmentId}`,
      assignmentStatus: 'Assigned' as const,
      allocatedVehicleNumber: sh.vehicleNumber,
      allocatedRegistrationNumber: veh?.registrationNumber,
      allocatedDriverName: sh.driverName,
      allocationStatus: (veh ? 'Allocated' : 'Not Allocated') as 'Allocated' | 'Not Allocated',
      currentLocation: sh.currentCheckpoint,
      eta: sh.expectedDeliveryDate,
      lastTrackingUpdate: now,
      milestoneStage: (sh.status === 'Delivered' ? 'Delivered' : sh.status === 'In Transit' ? 'In Transit' : 'Vehicle Assigned') as TransporeonMilestoneStage,
      trackingHistory: sh.trackingHistory || [],
      sourceMode: 'sap_mapped' as const,
      lastSyncedAt: now,
    };

    if (existing) {
      cachedState.transporeonTransports = cachedState.transporeonTransports.map((t) =>
        t.transportId === tpId ? { ...existing, ...mapped } : t
      );
    } else {
      cachedState.transporeonTransports = [mapped, ...cachedState.transporeonTransports];
    }
    propagateTransportToSapShipment(cachedState, mapped);
    saveStore(cachedState);
    res.json({ ok: true, transport: mapped, erpState: cachedState });
  });

  // Server-side AI Supply Chain Analyst powered by @google/genai
  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Please configure your Gemini API key to run live AI analysis.',
        });
        return;
      }

      const { question } = req.body as { question?: string };
      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Please provide an analytical question.' });
        return;
      }

      // Build grounded snapshot directly from live ERP state
      const state = cachedState;
      const matMap = new Map(state.materials.map((m) => [m.materialNumber, m]));

      const lowStockAndStockout = state.inventory
        .map((inv) => {
          const mat = matMap.get(inv.materialNumber);
          if (!mat) return null;
          return {
            materialNumber: mat.materialNumber,
            description: mat.description,
            plant: inv.plantCode,
            unrestricted: inv.unrestrictedStock,
            qiStock: inv.qualityInspectionStock,
            blockedStock: inv.blockedStock,
            reorderLevel: mat.reorderLevel,
            safetyStock: mat.safetyStock,
            maxStock: mat.maximumStock,
            standardPrice: mat.standardPrice,
            preferredVendor: mat.preferredVendorCode,
            dailyDemand: mat.dailyDemandAvg,
            ageDays: inv.ageDays,
            expiryDate: inv.expiryDate,
          };
        })
        .filter(Boolean);

      const belowReorder = lowStockAndStockout.filter((x) => x && x.unrestricted <= x.reorderLevel);
      const stockouts = lowStockAndStockout.filter((x) => x && x.unrestricted === 0);
      const overstocked = lowStockAndStockout.filter((x) => x && x.unrestricted > x.maxStock);
      const totalInventoryValue = lowStockAndStockout.reduce(
        (sum, x) => sum + (x ? (x.unrestricted + x.qiStock + x.blockedStock) * x.standardPrice : 0),
        0
      );
      const blockedInventoryValue = lowStockAndStockout.reduce(
        (sum, x) => sum + (x ? x.blockedStock * x.standardPrice : 0),
        0
      );

      const delayedShipments = state.shipments.filter((s) => s.status === 'Delayed');
      const vendorSummary = state.vendors.map((v) => ({
        code: v.vendorCode,
        name: v.name,
        deliveryPerfPct: v.deliveryPerformance,
        qualityPerfPct: v.qualityPerformance,
        rating: v.vendorRating,
        leadTimeDays: v.leadTimeDays,
        status: v.status,
      }));

      const openQuotationComparisons = state.rfqs.slice(0, 10).map((r) => ({
        rfqNumber: r.rfqNumber,
        materialNumber: r.materialNumber,
        quotations: state.vendorQuotations
          .filter((q) => q.rfqNumber === r.rfqNumber)
          .map((q) => ({
            vendorCode: q.vendorCode,
            vendorName: q.vendorName,
            totalProcurementCost: q.totalProcurementCost,
            deliveryDays: q.deliveryDays,
            qualityRating: q.qualityRating,
          })),
      }));

      const demandSummary = ['MAT-3001', 'MAT-3003', 'MAT-3004', 'MAT-3005', 'MAT-1002', 'MAT-1006'].map((code) => {
        const pts = state.demandHistory.filter((d) => d.materialNumber === code).slice(-6);
        return { materialNumber: code, last6Months: pts };
      });

      const invoiceMismatches = state.vendorInvoices.filter((i) => i.matchStatus !== 'Matched');

      const erpContext = {
        company: 'Global Industrial Manufacturing Ltd. (GIM001)',
        kpis: {
          totalSKUs: state.materials.length,
          totalInventoryValueINR: totalInventoryValue,
          blockedInventoryValueINR: blockedInventoryValue,
          stockoutCount: stockouts.length,
          belowReorderCount: belowReorder.length,
          overstockedCount: overstocked.length,
          delayedShipmentCount: delayedShipments.length,
          openPurchaseOrders: state.purchaseOrders.filter((p) => p.releaseStatus !== 'Fully Received').length,
          invoiceMismatches: invoiceMismatches.length,
        },
        stockouts,
        belowReorder,
        overstocked,
        blockedItems: lowStockAndStockout.filter((x) => x && x.blockedStock > 0),
        delayedShipments,
        allShipmentsSummary: state.shipments.map((s) => ({
          id: s.shipmentId,
          route: s.routeName,
          src: s.sourceLocation,
          dst: s.destination,
          km: s.distanceKm,
          freightCost: s.freightCost,
          costPerKm: Number((s.freightCost / Math.max(1, s.distanceKm)).toFixed(2)),
          status: s.status,
          transporter: s.transporter,
        })),
        vendors: vendorSummary,
        quotationComparisons: openQuotationComparisons,
        demandLast6Months: demandSummary,
        invoiceMismatches,
        transporeonSummary: {
          totalTransports: state.transporeonTransports.length,
          pendingAcceptance: state.transporeonTransports.filter((t) => t.acceptanceStatus === 'Pending Offer').length,
          accepted: state.transporeonTransports.filter((t) => t.acceptanceStatus === 'Accepted').length,
          allocatedVehicles: state.transporeonTransports.filter((t) => t.allocationStatus === 'Allocated').length,
          connectionStatus: getPublicTransporeonConfig(resolveAppUrl(req)).connectionStatus,
        },
      };

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Live ERP Snapshot (JSON):\n${JSON.stringify(erpContext)}\n\nUser Question: ${question}`,
        config: {
          systemInstruction:
            'You are a Senior SAP S/4HANA Supply Chain Management Analyst for Global Industrial Manufacturing Ltd. (GIM001). ' +
            'Strictly ground every single metric, material code, vendor name, shipment ID, and INR figure in the provided Live ERP Snapshot JSON. ' +
            'Never fabricate material numbers, transaction records, or metrics. Be concise, quantitative, and executive-ready. ' +
            'Return actionable recommendations that map to real ERP actions (e.g., CREATE_PR for low stock/stockouts with materialNumber, quantity, plantCode; SWITCH_ROUTE for delayed shipments with shipmentId; EXPEDITE_PO; ADJUST_SAFETY_STOCK; or ADVISORY).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: {
                type: Type.STRING,
                description: 'Detailed, grounded analytical answer citing exact IDs, SKUs, and metrics from the ERP snapshot.',
              },
              highlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 5 crisp bulleted key findings with numbers.',
              },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: { type: Type.STRING, description: 'Inventory | Procurement | Supplier | Transportation | Demand' },
                    impact: { type: Type.STRING },
                    rationale: { type: Type.STRING },
                    suggestedActionType: {
                      type: Type.STRING,
                      description: 'CREATE_PR | SWITCH_ROUTE | EXPEDITE_PO | ADJUST_SAFETY_STOCK | ADVISORY',
                    },
                    materialNumber: { type: Type.STRING },
                    quantity: { type: Type.NUMBER },
                    plantCode: { type: Type.STRING },
                    shipmentId: { type: Type.STRING },
                    vendorCode: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI analysis failed';
      res.status(500).json({ error: msg });
    }
  });

  // Vite dev middleware or static dist serving
  const isProduction =
    process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAP S/4HANA Prototype Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
