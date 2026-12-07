import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ColumnDef, DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';
import { exportToExcel, exportToPDF, formatINR } from '../../utils/exportUtils';
import { BillingDocument, GLPosting, VendorInvoice } from '../../types/erp';

export const FinanceIntegrationModule: React.FC = () => {
  const { state, activeSubTab, markBillingPaid, notify } = useERP();
  const [subTab, setSubTab] = useState(
    ['gl', 'ap-ar', 'valuation'].includes(activeSubTab) ? activeSubTab : 'gl'
  );
  const [docTypeFilter, setDocTypeFilter] = useState<string>('ALL');

  const summary = useMemo(() => {
    const matMap = new Map(state.materials.map((m) => [m.materialNumber, m]));
    const inventoryAssetValue = state.inventory.reduce(
      (s, i) => s + i.unrestrictedStock * (matMap.get(i.materialNumber)?.standardPrice ?? 0),
      0
    );
    const grEntries = state.glPostings
      .filter((g) => g.documentType.startsWith('WE'))
      .reduce((s, g) => s + g.amount, 0);
    const irEntries = state.glPostings
      .filter((g) => g.documentType.startsWith('RE'))
      .reduce((s, g) => s + g.amount, 0);
    const grIrBalance = Math.max(0, grEntries - irEntries);

    const apLiability = state.vendorInvoices.reduce((s, inv) => s + inv.totalInvoiceAmount, 0);
    const arReceivables = state.billingDocuments
      .filter((b) => b.paymentStatus !== 'Paid')
      .reduce((s, b) => s + b.totalInvoiceAmount, 0);
    const billedRevenue = state.billingDocuments.reduce((s, b) => s + b.totalInvoiceAmount, 0);

    return {
      inventoryAssetValue,
      grIrBalance,
      apLiability,
      arReceivables,
      billedRevenue,
    };
  }, [state.billingDocuments, state.glPostings, state.inventory, state.materials, state.vendorInvoices]);

  const filteredGL = useMemo(() => {
    if (docTypeFilter === 'ALL') return state.glPostings;
    return state.glPostings.filter((g) => g.documentType.startsWith(docTypeFilter));
  }, [docTypeFilter, state.glPostings]);

  const valuationByClass = useMemo(() => {
    const matMap = new Map(state.materials.map((m) => [m.materialNumber, m]));
    const groups = new Map<
      string,
      { valuationClass: string; category: string; skus: number; units: number; totalValue: number }
    >();
    state.inventory.forEach((rec) => {
      const m = matMap.get(rec.materialNumber);
      if (!m) return;
      const cur = groups.get(m.valuationClass) ?? {
        valuationClass: m.valuationClass,
        category: m.category,
        skus: 0,
        units: 0,
        totalValue: 0,
      };
      cur.skus += 1;
      cur.units += rec.unrestrictedStock;
      cur.totalValue += rec.unrestrictedStock * m.standardPrice;
      groups.set(m.valuationClass, cur);
    });
    return Array.from(groups.values()).sort((a, b) => b.totalValue - a.totalValue);
  }, [state.inventory, state.materials]);

  const glColumns: ColumnDef<GLPosting>[] = [
    {
      key: 'journalId',
      header: 'Journal ID',
      sortValue: (r) => r.journalId,
      render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.journalId}</span>,
    },
    {
      key: 'postingDate',
      header: 'Posting Date',
      sortValue: (r) => r.postingDate,
      render: (r) => <span className="font-mono text-xs">{r.postingDate}</span>,
    },
    {
      key: 'documentType',
      header: 'FI Doc Type',
      sortValue: (r) => r.documentType,
      render: (r) => <span className="text-xs font-medium">{r.documentType}</span>,
    },
    {
      key: 'referenceDoc',
      header: 'Reference Doc',
      render: (r) => <span className="font-mono text-xs">{r.referenceDoc}</span>,
    },
    {
      key: 'debitAccount',
      header: 'Debit GL Account',
      render: (r) => <span className="text-xs text-emerald-700 dark:text-emerald-400">{r.debitAccount}</span>,
    },
    {
      key: 'creditAccount',
      header: 'Credit GL Account',
      render: (r) => <span className="text-xs text-[#556B82] dark:text-slate-300">{r.creditAccount}</span>,
    },
    {
      key: 'plantCode',
      header: 'Plant',
      render: (r) => <span className="font-mono text-xs">{r.plantCode}</span>,
    },
    {
      key: 'amount',
      header: 'Amount (INR)',
      align: 'right',
      sortValue: (r) => r.amount,
      render: (r) => <span className="font-mono font-medium">{formatINR(r.amount)}</span>,
    },
  ];

  const apColumns: ColumnDef<VendorInvoice>[] = [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.invoiceNumber}</span>,
    },
    {
      key: 'vendorName',
      header: 'Vendor',
      render: (r) => <span className="text-xs font-medium">{r.vendorName}</span>,
    },
    {
      key: 'poNumber',
      header: 'PO / GR',
      render: (r) => <span className="font-mono text-xs">{r.poNumber} · {r.grNumber}</span>,
    },
    {
      key: 'matchStatus',
      header: '3-Way Match',
      render: (r) => <StatusLabel status={r.matchStatus} />,
    },
    {
      key: 'approvalStatus',
      header: 'AP Status',
      render: (r) => <StatusLabel status={r.approvalStatus} />,
    },
    {
      key: 'totalInvoiceAmount',
      header: 'Payable (INR)',
      align: 'right',
      sortValue: (r) => r.totalInvoiceAmount,
      render: (r) => <span className="font-mono font-medium">{formatINR(r.totalInvoiceAmount)}</span>,
    },
  ];

  const arColumns: ColumnDef<BillingDocument>[] = [
    {
      key: 'billingNumber',
      header: 'Billing Doc',
      render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.billingNumber}</span>,
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (r) => <span className="text-xs font-medium">{r.customerName}</span>,
    },
    {
      key: 'salesOrderNumber',
      header: 'Sales Order',
      render: (r) => <span className="font-mono text-xs">{r.salesOrderNumber}</span>,
    },
    {
      key: 'paymentStatus',
      header: 'AR Status',
      render: (r) => <StatusLabel status={r.paymentStatus} />,
    },
    {
      key: 'totalInvoiceAmount',
      header: 'Receivable (INR)',
      align: 'right',
      sortValue: (r) => r.totalInvoiceAmount,
      render: (r) => <span className="font-mono font-medium">{formatINR(r.totalInvoiceAmount)}</span>,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (r) =>
        r.paymentStatus !== 'Paid' ? (
          <button
            type="button"
            onClick={() => markBillingPaid(r.billingNumber)}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Clear Payment (F-28)</span>
          </button>
        ) : (
          <span className="text-xs text-[#556B82]">Cleared</span>
        ),
    },
  ];

  const exportLedgerExcel = () => {
    exportToExcel(
      'GIM001_FI_General_Ledger',
      'GL_Postings',
      filteredGL.map((g) => ({
        Journal_ID: g.journalId,
        Posting_Date: g.postingDate,
        Document_Type: g.documentType,
        Reference_Doc: g.referenceDoc,
        Debit_Account: g.debitAccount,
        Credit_Account: g.creditAccount,
        Plant: g.plantCode,
        Amount_INR: g.amount,
        Description: g.description,
      }))
    );
    notify('success', 'FI General Ledger Excel Downloaded');
  };

  const exportLedgerPDF = () => {
    exportToPDF(
      'GIM001_FI_General_Ledger',
      'FI-MM & FI-SD General Ledger Journal Report',
      `Company Code: GIM001 · ${filteredGL.length} postings`,
      ['Journal ID', 'Date', 'Type', 'Reference', 'Debit Account', 'Credit Account', 'Amount (INR)'],
      filteredGL.map((g) => [
        g.journalId,
        g.postingDate,
        g.documentType,
        g.referenceDoc,
        g.debitAccount,
        g.creditAccount,
        formatINR(g.amount),
      ])
    );
    notify('success', 'FI General Ledger PDF Downloaded');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#1D2D3E] dark:text-slate-100">
            Finance Integration (FI-MM / FI-SD)
          </h1>
          <p className="text-xs text-[#556B82] dark:text-slate-400">
            Real-time General Ledger account determination across Goods Receipts (WE), Invoices (RE), Goods Issues (WA/WL) &amp; Billing (RV)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportLedgerExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-[#D9E0E6] dark:border-slate-700 bg-white dark:bg-slate-900 rounded hover:border-[#0070F2]"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={exportLedgerPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
          >
            <Download className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <KPITile label="Inventory Asset (140000)" value={formatINR(summary.inventoryAssetValue)} tone="primary" />
        <KPITile label="GR/IR Clearing (191100)" value={formatINR(summary.grIrBalance)} subtext="Open unbilled receipts" />
        <KPITile label="AP Vendor Liability (210000)" value={formatINR(summary.apLiability)} tone="warning" />
        <KPITile label="AR Open Receivables (120000)" value={formatINR(summary.arReceivables)} tone="primary" />
        <KPITile label="Total Billed Revenue (400000)" value={formatINR(summary.billedRevenue)} tone="success" />
      </div>

      <SubTabBar
        tabs={[
          { id: 'gl', label: 'General Ledger Postings', tcode: 'FB03' },
          { id: 'ap-ar', label: 'AP & AR Subledgers', tcode: 'FBL1N / FBL5N' },
          { id: 'valuation', label: 'Inventory Valuation Classes', tcode: 'OBYC' },
        ]}
        active={subTab}
        onChange={setSubTab}
      />

      {subTab === 'gl' && (
        <DataTable
          data={filteredGL}
          columns={glColumns}
          searchPlaceholder="Search journal ID, reference doc, or GL account..."
          searchFilter={(r, q) =>
            r.journalId.toLowerCase().includes(q) ||
            r.referenceDoc.toLowerCase().includes(q) ||
            r.debitAccount.toLowerCase().includes(q) ||
            r.creditAccount.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q)
          }
          toolbarExtra={
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded"
            >
              <option value="ALL">All FI Document Types</option>
              <option value="WE">WE (Goods Receipt)</option>
              <option value="RE">RE (Vendor Invoice)</option>
              <option value="WA">WA (Goods Issue)</option>
              <option value="WL">WL (Delivery PGI)</option>
              <option value="RV">RV (Customer Billing)</option>
            </select>
          }
        />
      )}

      {subTab === 'ap-ar' && (
        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 mb-2">
              Accounts Payable (Vendor Invoices · MIRO)
            </h3>
            <DataTable
              data={state.vendorInvoices}
              columns={apColumns}
              pageSize={6}
              searchPlaceholder="Search vendor invoices..."
              searchFilter={(r, q) =>
                r.invoiceNumber.toLowerCase().includes(q) ||
                r.vendorName.toLowerCase().includes(q) ||
                r.poNumber.toLowerCase().includes(q)
              }
            />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 mb-2">
              Accounts Receivable (Customer Billing · VF01)
            </h3>
            <DataTable
              data={state.billingDocuments}
              columns={arColumns}
              pageSize={6}
              searchPlaceholder="Search billing documents or customers..."
              searchFilter={(r, q) =>
                r.billingNumber.toLowerCase().includes(q) ||
                r.customerName.toLowerCase().includes(q) ||
                r.salesOrderNumber.toLowerCase().includes(q)
              }
            />
          </div>
        </div>
      )}

      {subTab === 'valuation' && (
        <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F6F7] dark:bg-slate-950 border-b border-[#D9E0E6] dark:border-slate-800 text-xs font-semibold text-[#556B82]">
                <th className="px-4 py-3">Valuation Class</th>
                <th className="px-4 py-3">Material Category</th>
                <th className="px-4 py-3 text-right">Stock Records</th>
                <th className="px-4 py-3 text-right">Unrestricted Units</th>
                <th className="px-4 py-3 text-right">Asset Valuation (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9EE] dark:divide-slate-800 text-sm">
              {valuationByClass.map((row) => (
                <tr key={row.valuationClass} className="hover:bg-[#F0F5FA] dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0070F2]">{row.valuationClass}</td>
                  <td className="px-4 py-3">{row.category}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.skus}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-mono">{row.units.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-mono font-semibold">{formatINR(row.totalValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
