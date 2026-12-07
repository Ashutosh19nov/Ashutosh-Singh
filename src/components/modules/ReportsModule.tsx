import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ColumnDef, DataTable, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';
import { exportToExcel, exportToPDF, formatINR } from '../../utils/exportUtils';
import {
  AuditLogEntry,
  MaterialDocument,
  PurchaseOrder,
  SalesOrder,
  Shipment,
  Vendor,
} from '../../types/erp';

type StockReportRow = {
  materialNumber: string;
  description: string;
  category: string;
  plantCode: string;
  storageLocation: string;
  unrestricted: number;
  reorderLevel: number;
  maximumStock: number;
  valuation: number;
  health: string;
};

export const ReportsModule: React.FC = () => {
  const { state, activeSubTab, navigateToTCode, notify } = useERP();
  const [subTab, setSubTab] = useState(activeSubTab && activeSubTab !== 'overview' ? activeSubTab : 'po-report');
  const [plantFilter, setPlantFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    if (
      activeSubTab &&
      ['po-report', 'stock-report', 'material-docs', 'vendor-performance', 'shipments', 'sales-billing', 'audit-trail'].includes(
        activeSubTab
      )
    ) {
      setSubTab(activeSubTab);
    }
  }, [activeSubTab]);

  const filteredPOs = useMemo(() => {
    return state.purchaseOrders.filter((p) => {
      if (plantFilter !== 'ALL' && p.plantCode !== plantFilter) return false;
      if (statusFilter !== 'ALL' && p.releaseStatus !== statusFilter) return false;
      return true;
    });
  }, [plantFilter, state.purchaseOrders, statusFilter]);

  const stockRows = useMemo<StockReportRow[]>(() => {
    const matMap = new Map(state.materials.map((m) => [m.materialNumber, m]));
    return state.inventory
      .filter((i) => (plantFilter === 'ALL' ? true : i.plantCode === plantFilter))
      .map((i) => {
        const m = matMap.get(i.materialNumber);
        const rol = m?.reorderLevel ?? 0;
        const max = m?.maximumStock ?? 1000;
        const health =
          i.unrestrictedStock === 0
            ? 'Stockout'
            : i.unrestrictedStock < rol
              ? 'Low Stock'
              : i.unrestrictedStock > max
                ? 'Overstock'
                : 'Optimal';
        return {
          materialNumber: i.materialNumber,
          description: m?.description ?? i.materialNumber,
          category: m?.category ?? '-',
          plantCode: i.plantCode,
          storageLocation: i.storageLocation,
          unrestricted: i.unrestrictedStock,
          reorderLevel: rol,
          maximumStock: max,
          valuation: i.unrestrictedStock * (m?.standardPrice ?? 0),
          health,
        };
      })
      .filter((r) => (statusFilter === 'ALL' ? true : r.health === statusFilter));
  }, [plantFilter, state.inventory, state.materials, statusFilter]);

  const poColumns: ColumnDef<PurchaseOrder>[] = [
    {
      key: 'poNumber',
      header: 'PO Number',
      sortValue: (r) => r.poNumber,
      render: (r) => (
        <button
          type="button"
          onClick={() => navigateToTCode('ME23N', r.poNumber)}
          className="font-mono text-xs font-semibold text-[#0070F2] hover:underline"
        >
          {r.poNumber}
        </button>
      ),
    },
    { key: 'vendor', header: 'Vendor', render: (r) => <span className="text-xs">{r.vendorName}</span> },
    {
      key: 'material',
      header: 'Material',
      render: (r) => <span className="text-xs">{r.materialNumber} · {r.materialDescription}</span>,
    },
    { key: 'plant', header: 'Plant', render: (r) => <span className="font-mono text-xs">{r.plantCode}</span> },
    {
      key: 'qty',
      header: 'Ordered / Recd',
      align: 'right',
      render: (r) => <span className="font-mono text-xs">{r.receivedQuantity} / {r.quantity} {r.unit}</span>,
    },
    {
      key: 'totalPoValue',
      header: 'PO Value',
      align: 'right',
      sortValue: (r) => r.totalPoValue,
      render: (r) => <span className="font-mono font-medium">{formatINR(r.totalPoValue)}</span>,
    },
    { key: 'releaseStatus', header: 'Release Status', render: (r) => <StatusLabel status={r.releaseStatus} /> },
  ];

  const stockColumns: ColumnDef<StockReportRow>[] = [
    { key: 'materialNumber', header: 'Material', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.materialNumber}</span> },
    { key: 'description', header: 'Description', render: (r) => <span className="text-xs">{r.description}</span> },
    { key: 'plantCode', header: 'Plant / SLoc', render: (r) => <span className="font-mono text-xs">{r.plantCode} · {r.storageLocation}</span> },
    { key: 'unrestricted', header: 'Unrestricted', align: 'right', sortValue: (r) => r.unrestricted, render: (r) => <span className="font-mono">{r.unrestricted}</span> },
    { key: 'reorderLevel', header: 'ROL', align: 'right', render: (r) => <span className="font-mono text-xs text-[#556B82]">{r.reorderLevel}</span> },
    { key: 'valuation', header: 'Stock Value', align: 'right', sortValue: (r) => r.valuation, render: (r) => <span className="font-mono font-medium">{formatINR(r.valuation)}</span> },
    { key: 'health', header: 'Health', render: (r) => <StatusLabel status={r.health} /> },
  ];

  const matDocColumns: ColumnDef<MaterialDocument>[] = [
    { key: 'docNumber', header: 'Material Doc', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.docNumber}</span> },
    { key: 'movementType', header: 'Mvt Type', render: (r) => <span className="font-mono text-xs font-semibold">{r.movementType} · {r.movementDescription}</span> },
    { key: 'material', header: 'Material', render: (r) => <span className="text-xs">{r.materialNumber} · {r.materialDescription}</span> },
    { key: 'qty', header: 'Quantity', align: 'right', render: (r) => <span className="font-mono">{r.quantity} {r.unit}</span> },
    { key: 'postingDate', header: 'Posting Date', render: (r) => <span className="font-mono text-xs">{r.postingDate}</span> },
    { key: 'value', header: 'Value', align: 'right', sortValue: (r) => r.value, render: (r) => <span className="font-mono">{formatINR(r.value)}</span> },
  ];

  const vendorColumns: ColumnDef<Vendor>[] = [
    { key: 'vendorCode', header: 'Vendor Code', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.vendorCode}</span> },
    { key: 'name', header: 'Vendor Name', render: (r) => <span className="text-xs font-medium">{r.name}</span> },
    { key: 'city', header: 'City', render: (r) => <span className="text-xs">{r.city}</span> },
    { key: 'deliveryPerformance', header: 'OTD %', align: 'right', sortValue: (r) => r.deliveryPerformance, render: (r) => <span className="font-mono">{r.deliveryPerformance}%</span> },
    { key: 'qualityPerformance', header: 'Quality %', align: 'right', sortValue: (r) => r.qualityPerformance, render: (r) => <span className="font-mono">{r.qualityPerformance}%</span> },
    { key: 'vendorRating', header: 'Rating', align: 'right', sortValue: (r) => r.vendorRating, render: (r) => <span className="font-mono">{r.vendorRating} / 5</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusLabel status={r.status} /> },
  ];

  const shipmentColumns: ColumnDef<Shipment>[] = [
    { key: 'shipmentId', header: 'Shipment ID', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.shipmentId}</span> },
    { key: 'lane', header: 'Route', render: (r) => <span className="text-xs">{r.sourceLocation} → {r.destination}</span> },
    { key: 'transporter', header: 'Transporter / Vehicle', render: (r) => <span className="text-xs">{r.transporter} · {r.vehicleNumber}</span> },
    { key: 'distanceKm', header: 'Dist (km)', align: 'right', render: (r) => <span className="font-mono">{r.distanceKm}</span> },
    { key: 'freightCost', header: 'Freight (INR)', align: 'right', sortValue: (r) => r.freightCost, render: (r) => <span className="font-mono">{formatINR(r.freightCost)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusLabel status={r.status} /> },
  ];

  const salesColumns: ColumnDef<SalesOrder>[] = [
    { key: 'salesOrderNumber', header: 'Sales Order', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.salesOrderNumber}</span> },
    { key: 'customerName', header: 'Customer', render: (r) => <span className="text-xs">{r.customerName}</span> },
    { key: 'material', header: 'Material', render: (r) => <span className="text-xs">{r.materialNumber} · {r.materialDescription}</span> },
    { key: 'quantity', header: 'Qty', align: 'right', render: (r) => <span className="font-mono">{r.quantity}</span> },
    { key: 'totalValue', header: 'Net Value', align: 'right', sortValue: (r) => r.totalValue, render: (r) => <span className="font-mono font-medium">{formatINR(r.totalValue)}</span> },
    { key: 'orderStatus', header: 'Status', render: (r) => <StatusLabel status={r.orderStatus} /> },
  ];

  const auditColumns: ColumnDef<AuditLogEntry>[] = [
    { key: 'timestamp', header: 'Timestamp', render: (r) => <span className="font-mono text-xs">{r.timestamp.slice(0, 19).replace('T', ' ')}</span> },
    { key: 'user', header: 'User / Role', render: (r) => <span className="text-xs">{r.user} ({r.role})</span> },
    { key: 'tcode', header: 'T-Code', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.tcode}</span> },
    { key: 'action', header: 'Action', render: (r) => <span className="text-xs font-medium">{r.action}</span> },
    { key: 'documentNumber', header: 'Document #', render: (r) => <span className="font-mono text-xs">{r.documentNumber}</span> },
    { key: 'details', header: 'Details', render: (r) => <span className="text-xs text-[#556B82] dark:text-slate-300">{r.details}</span> },
  ];

  const handleExport = (kind: 'excel' | 'pdf') => {
    if (subTab === 'po-report') {
      if (kind === 'excel') {
        exportToExcel(
          'ME2N_Purchase_Orders_Report',
          'PurchaseOrders',
          filteredPOs.map((p) => ({
            PO_Number: p.poNumber,
            Date: p.documentDate,
            Vendor: p.vendorName,
            Material: p.materialNumber,
            Description: p.materialDescription,
            Ordered_Qty: p.quantity,
            Received_Qty: p.receivedQuantity,
            Plant: p.plantCode,
            Total_INR: p.totalPoValue,
            Release_Status: p.releaseStatus,
          }))
        );
      } else {
        exportToPDF(
          'ME2N_Purchase_Orders_Report',
          'ME2N — Purchase Orders Analytical Report',
          `GIM001 · ${filteredPOs.length} Purchase Orders`,
          ['PO Number', 'Vendor', 'Material', 'Plant', 'Ord/Rec', 'Total (INR)', 'Status'],
          filteredPOs.map((p) => [
            p.poNumber,
            p.vendorName,
            p.materialNumber,
            p.plantCode,
            `${p.receivedQuantity}/${p.quantity}`,
            formatINR(p.totalPoValue),
            p.releaseStatus,
          ])
        );
      }
    } else if (subTab === 'stock-report') {
      if (kind === 'excel') {
        exportToExcel('MMBE_Stock_Valuation_Report', 'StockReport', stockRows);
      } else {
        exportToPDF(
          'MMBE_Stock_Valuation_Report',
          'MMBE / MB52 — Stock Overview & Valuation Report',
          `${stockRows.length} stock records`,
          ['Material', 'Description', 'Plant', 'Unrestricted', 'ROL', 'Value (INR)', 'Health'],
          stockRows.map((r) => [
            r.materialNumber,
            r.description,
            r.plantCode,
            r.unrestricted,
            r.reorderLevel,
            formatINR(r.valuation),
            r.health,
          ])
        );
      }
    } else if (subTab === 'material-docs') {
      if (kind === 'excel') {
        exportToExcel('MB51_Material_Documents', 'MaterialDocs', state.materialDocuments);
      } else {
        exportToPDF(
          'MB51_Material_Documents',
          'MB51 — Material Document Audit Report',
          `${state.materialDocuments.length} movement postings`,
          ['Doc #', 'Mvt', 'Material', 'Qty', 'Plant', 'Date', 'Value (INR)'],
          state.materialDocuments.map((m) => [
            m.docNumber,
            m.movementType,
            m.materialNumber,
            m.quantity,
            m.plantCode,
            m.postingDate,
            formatINR(m.value),
          ])
        );
      }
    } else if (subTab === 'vendor-performance') {
      if (kind === 'excel') {
        exportToExcel('Vendor_Performance_Report', 'Vendors', state.vendors);
      } else {
        exportToPDF(
          'Vendor_Performance_Report',
          'Supplier Performance & Scorecard Report',
          `${state.vendors.length} vendors`,
          ['Code', 'Vendor Name', 'City', 'OTD %', 'Quality %', 'Rating', 'Status'],
          state.vendors.map((v) => [
            v.vendorCode,
            v.name,
            v.city,
            `${v.deliveryPerformance}%`,
            `${v.qualityPerformance}%`,
            v.vendorRating,
            v.status,
          ])
        );
      }
    } else if (subTab === 'shipments') {
      if (kind === 'excel') {
        exportToExcel('TMS_Shipment_Analytics', 'Shipments', state.shipments);
      } else {
        exportToPDF(
          'TMS_Shipment_Analytics',
          'Transportation & Freight Cost Report',
          `${state.shipments.length} shipments`,
          ['Shipment ID', 'Source', 'Destination', 'Transporter', 'Freight', 'Status'],
          state.shipments.map((s) => [
            s.shipmentId,
            s.sourceLocation,
            s.destination,
            s.transporter,
            formatINR(s.freightCost),
            s.status,
          ])
        );
      }
    } else if (subTab === 'sales-billing') {
      if (kind === 'excel') {
        exportToExcel('Sales_Orders_Report', 'SalesOrders', state.salesOrders);
      } else {
        exportToPDF(
          'Sales_Orders_Report',
          'Sales & Distribution Order Fulfilment Report',
          `${state.salesOrders.length} sales orders`,
          ['Sales Order', 'Customer', 'Material', 'Qty', 'Value (INR)', 'Status'],
          state.salesOrders.map((s) => [
            s.salesOrderNumber,
            s.customerName,
            s.materialNumber,
            s.quantity,
            formatINR(s.totalValue),
            s.orderStatus,
          ])
        );
      }
    } else {
      if (kind === 'excel') {
        exportToExcel('System_Audit_Trail', 'AuditLogs', state.auditLogs);
      } else {
        exportToPDF(
          'System_Audit_Trail',
          'System Transaction & Audit Trail Report',
          `${state.auditLogs.length} audit events`,
          ['Timestamp', 'User', 'T-Code', 'Action', 'Document'],
          state.auditLogs.map((a) => [
            a.timestamp.slice(0, 19),
            a.user,
            a.tcode,
            a.action,
            a.documentNumber,
          ])
        );
      }
    }
    notify('success', `Report Exported (${kind.toUpperCase()})`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#1D2D3E] dark:text-slate-100">
            Analytical Reports &amp; Exports
          </h1>
          <p className="text-xs text-[#556B82] dark:text-slate-400">
            Standard SAP analytical reports (ME2N, MMBE, MB51) with instant Excel (.xlsx) and PDF generation
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('excel')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-[#D9E0E6] dark:border-slate-700 bg-white dark:bg-slate-900 rounded hover:border-[#0070F2]"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
          >
            <Download className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      <SubTabBar
        tabs={[
          { id: 'po-report', label: 'PO Analytical Report', tcode: 'ME2N' },
          { id: 'stock-report', label: 'Stock Valuation Report', tcode: 'MMBE/MB52' },
          { id: 'material-docs', label: 'Material Movements', tcode: 'MB51' },
          { id: 'vendor-performance', label: 'Vendor Performance' },
          { id: 'shipments', label: 'Freight & Shipments' },
          { id: 'sales-billing', label: 'Sales & Fulfilment' },
          { id: 'audit-trail', label: 'Audit Trail' },
        ]}
        active={subTab}
        onChange={(id) => {
          setSubTab(id);
          setStatusFilter('ALL');
        }}
      />

      {subTab === 'po-report' && (
        <DataTable
          data={filteredPOs}
          columns={poColumns}
          searchPlaceholder="Filter PO number, vendor, or material..."
          searchFilter={(r, q) =>
            r.poNumber.toLowerCase().includes(q) ||
            r.vendorName.toLowerCase().includes(q) ||
            r.materialNumber.toLowerCase().includes(q)
          }
          toolbarExtra={
            <div className="flex items-center gap-2">
              <select
                value={plantFilter}
                onChange={(e) => setPlantFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded"
              >
                <option value="ALL">All Plants</option>
                <option value="1000">Plant 1000</option>
                <option value="2000">Plant 2000</option>
                <option value="3000">Plant 3000</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded"
              >
                <option value="ALL">All Release Statuses</option>
                <option value="Not Released">Not Released</option>
                <option value="Released">Released</option>
                <option value="Partially Received">Partially Received</option>
                <option value="Fully Received">Fully Received</option>
                <option value="Invoiced">Invoiced</option>
              </select>
            </div>
          }
        />
      )}

      {subTab === 'stock-report' && (
        <DataTable
          data={stockRows}
          columns={stockColumns}
          searchPlaceholder="Search material or plant..."
          searchFilter={(r, q) =>
            r.materialNumber.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
          }
          toolbarExtra={
            <div className="flex items-center gap-2">
              <select
                value={plantFilter}
                onChange={(e) => setPlantFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded"
              >
                <option value="ALL">All Plants</option>
                <option value="1000">Plant 1000</option>
                <option value="2000">Plant 2000</option>
                <option value="3000">Plant 3000</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded"
              >
                <option value="ALL">All Health States</option>
                <option value="Stockout">Stockout</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Overstock">Overstock</option>
                <option value="Optimal">Optimal</option>
              </select>
            </div>
          }
        />
      )}

      {subTab === 'material-docs' && (
        <DataTable
          data={state.materialDocuments}
          columns={matDocColumns}
          searchPlaceholder="Search material document or movement type..."
          searchFilter={(r, q) =>
            r.docNumber.toLowerCase().includes(q) ||
            r.movementType.includes(q) ||
            r.materialNumber.toLowerCase().includes(q)
          }
        />
      )}

      {subTab === 'vendor-performance' && (
        <DataTable
          data={state.vendors}
          columns={vendorColumns}
          searchPlaceholder="Search vendor name or code..."
          searchFilter={(r, q) =>
            r.vendorCode.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.city.toLowerCase().includes(q)
          }
        />
      )}

      {subTab === 'shipments' && (
        <DataTable
          data={state.shipments}
          columns={shipmentColumns}
          searchPlaceholder="Search shipment ID, route, or transporter..."
          searchFilter={(r, q) =>
            r.shipmentId.toLowerCase().includes(q) ||
            r.destination.toLowerCase().includes(q) ||
            r.transporter.toLowerCase().includes(q)
          }
        />
      )}

      {subTab === 'sales-billing' && (
        <DataTable
          data={state.salesOrders}
          columns={salesColumns}
          searchPlaceholder="Search sales order or customer..."
          searchFilter={(r, q) =>
            r.salesOrderNumber.toLowerCase().includes(q) ||
            r.customerName.toLowerCase().includes(q) ||
            r.materialNumber.toLowerCase().includes(q)
          }
        />
      )}

      {subTab === 'audit-trail' && (
        <DataTable
          data={state.auditLogs}
          columns={auditColumns}
          searchPlaceholder="Search audit log by T-Code, user, or document..."
          searchFilter={(r, q) =>
            r.tcode.toLowerCase().includes(q) ||
            r.user.toLowerCase().includes(q) ||
            r.documentNumber.toLowerCase().includes(q) ||
            r.details.toLowerCase().includes(q)
          }
        />
      )}
    </div>
  );
};
