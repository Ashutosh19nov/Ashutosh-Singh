import React, { useEffect, useState } from 'react';
import { Edit2, Eye, Plus, Trash2, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { Customer, Material, MaterialCategory, OrgEntity, Vendor } from '../../types/erp';
import { formatINR } from '../../utils/exportUtils';
import { DataTable, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

const ORG_TYPES: OrgEntity['type'][] = [
  'Client', 'Company', 'Company Code', 'Plant', 'Storage Location',
  'Purchasing Organization', 'Purchasing Group', 'Sales Organization',
  'Distribution Channel', 'Division', 'Shipping Point', 'Warehouse Number', 'Loading Point',
];

const MAT_CATEGORIES: MaterialCategory[] = [
  'Raw Materials', 'Finished Goods', 'Semi-Finished Goods',
  'Packaging Materials', 'Spare Parts', 'Consumables', 'MRO',
];

export const MasterDataModule: React.FC = () => {
  const {
    state,
    activeSubTab,
    activeMode,
    selectedDocId,
    navigateToModule,
    saveOrgEntity,
    deleteOrgEntity,
    saveMaterial,
    deleteMaterial,
    saveVendor,
    saveCustomer,
    notify,
  } = useERP();

  const [tab, setTab] = useState<string>(activeSubTab === 'overview' ? 'materials' : activeSubTab);
  useEffect(() => {
    if (activeSubTab && activeSubTab !== 'overview') setTab(activeSubTab);
  }, [activeSubTab]);

  // Material modal state
  const [matModal, setMatModal] = useState<{ open: boolean; isNew: boolean; readOnly: boolean; form: Material } | null>(null);
  const [orgModal, setOrgModal] = useState<{ open: boolean; form: OrgEntity } | null>(null);
  const [vndModal, setVndModal] = useState<{ open: boolean; isNew: boolean; form: Vendor } | null>(null);
  const [custModal, setCustModal] = useState<{ open: boolean; isNew: boolean; form: Customer } | null>(null);

  const blankMaterial = (): Material => ({
    materialNumber: `MAT-${1000 + state.materials.length + 101}`,
    description: '',
    materialType: 'ROH',
    category: 'Raw Materials',
    materialGroup: 'Metals & Alloys',
    baseUom: 'EA',
    purchasingUnit: 'EA',
    plantCode: '1000',
    storageLocation: 'RM01',
    valuationClass: '3000',
    standardPrice: 1000,
    movingAveragePrice: 980,
    reorderLevel: 100,
    safetyStock: 40,
    maximumStock: 500,
    minimumStock: 50,
    leadTimeDays: 7,
    abcClass: 'B',
    fsnClass: 'F',
    xyzClass: 'X',
    hmlClass: 'M',
    sdeClass: 'E',
    vedClass: 'E',
    batchNumber: 'B26900',
    shelfLifeDays: 1095,
    preferredVendorCode: state.vendors[0]?.vendorCode ?? 'VND-1001',
    storageConditions: 'Dry Covered Rack',
    dailyDemandAvg: 10,
  });

  useEffect(() => {
    if (tab === 'materials' && activeMode === 'create') {
      setMatModal({ open: true, isNew: true, readOnly: false, form: blankMaterial() });
    } else if (tab === 'materials' && selectedDocId) {
      const m = state.materials.find((x) => x.materialNumber === selectedDocId);
      if (m) {
        setMatModal({ open: true, isNew: false, readOnly: activeMode === 'display', form: { ...m } });
      }
    }
  }, [tab, activeMode, selectedDocId]);

  const handleSaveMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matModal) return;
    if (!matModal.form.materialNumber.trim() || !matModal.form.description.trim()) {
      notify('error', 'Validation Error', 'Material Number and Description are mandatory.');
      return;
    }
    saveMaterial(matModal.form, matModal.isNew);
    setMatModal(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
            Enterprise Structure &amp; Master Data
          </h1>
          <p className="text-xs text-[#556B82] dark:text-slate-400">
            Centralized organizational entities, Material Master (MM01–MM03), Vendors, and Customers for GIM001
          </p>
        </div>
      </div>

      <SubTabBar
        tabs={[
          { id: 'materials', label: `Material Master (${state.materials.length})`, tcode: 'MM01/02/03' },
          { id: 'vendors', label: `Vendor Master (${state.vendors.length})`, tcode: 'XK01' },
          { id: 'customers', label: `Customer Master (${state.customers.length})`, tcode: 'XD01' },
          { id: 'enterprise', label: `Enterprise Structure (${state.orgEntities.length})`, tcode: 'OX02' },
        ]}
        active={tab}
        onChange={(id) => {
          setTab(id);
          navigateToModule('master-data', id);
        }}
      />

      {tab === 'materials' && (
        <DataTable
          data={state.materials}
          searchPlaceholder="Search by Material Number, Description, Category, Plant..."
          searchFilter={(m, q) =>
            m.materialNumber.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q) ||
            m.plantCode.includes(q)
          }
          toolbarExtra={
            <button
              type="button"
              onClick={() => setMatModal({ open: true, isNew: true, readOnly: false, form: blankMaterial() })}
              className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Material (MM01)</span>
            </button>
          }
          columns={[
            {
              key: 'materialNumber',
              header: 'Material No.',
              sortValue: (m) => m.materialNumber,
              render: (m) => <span className="font-mono text-xs font-semibold text-[#0070F2] dark:text-sky-400">{m.materialNumber}</span>,
            },
            {
              key: 'description',
              header: 'Description',
              sortValue: (m) => m.description,
              render: (m) => (
                <div>
                  <div className="text-xs font-medium text-[#1D2D3E] dark:text-slate-100">{m.description}</div>
                  <div className="text-[11px] text-[#556B82] dark:text-slate-400">
                    {m.materialType} · {m.category} · {m.materialGroup}
                  </div>
                </div>
              ),
            },
            {
              key: 'plant',
              header: 'Plant / SLoc',
              sortValue: (m) => m.plantCode,
              render: (m) => <span className="font-mono text-xs">{m.plantCode} / {m.storageLocation}</span>,
            },
            {
              key: 'price',
              header: 'Std Price',
              align: 'right',
              sortValue: (m) => m.standardPrice,
              render: (m) => <span className="font-mono text-xs">{formatINR(m.standardPrice)}</span>,
            },
            {
              key: 'rol',
              header: 'ROL / Safety',
              align: 'right',
              sortValue: (m) => m.reorderLevel,
              render: (m) => (
                <span className="font-mono text-xs">
                  {m.reorderLevel} / {m.safetyStock} {m.baseUom}
                </span>
              ),
            },
            {
              key: 'class',
              header: 'ABC / FSN',
              render: (m) => <span className="font-mono text-xs">{m.abcClass} · {m.fsnClass} · {m.vedClass}</span>,
            },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (m) => (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMatModal({ open: true, isNew: false, readOnly: true, form: { ...m } });
                    }}
                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#556B82]"
                    title="Display (MM03)"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMatModal({ open: true, isNew: false, readOnly: false, form: { ...m } });
                    }}
                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0070F2]"
                    title="Change (MM02)"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMaterial(m.materialNumber);
                    }}
                    className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === 'vendors' && (
        <DataTable
          data={state.vendors}
          searchPlaceholder="Search Vendor Code, Name, City, GSTIN..."
          searchFilter={(v, q) =>
            v.vendorCode.toLowerCase().includes(q) ||
            v.name.toLowerCase().includes(q) ||
            v.city.toLowerCase().includes(q) ||
            v.gstin.toLowerCase().includes(q)
          }
          toolbarExtra={
            <button
              type="button"
              onClick={() =>
                setVndModal({
                  open: true,
                  isNew: true,
                  form: {
                    vendorCode: `VND-${1001 + state.vendors.length}`,
                    name: '',
                    address: '',
                    city: 'Pune',
                    gstin: '',
                    contactPerson: '',
                    email: '',
                    phone: '',
                    paymentTerms: 'Net 30',
                    creditPeriodDays: 30,
                    leadTimeDays: 7,
                    vendorRating: 4.5,
                    deliveryPerformance: 92,
                    qualityPerformance: 95,
                    status: 'Active',
                    bankName: 'HDFC Bank',
                    accountNumber: '',
                    ifsc: '',
                  },
                })
              }
              className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Vendor</span>
            </button>
          }
          columns={[
            {
              key: 'code',
              header: 'Vendor Code',
              sortValue: (v) => v.vendorCode,
              render: (v) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{v.vendorCode}</span>,
            },
            {
              key: 'name',
              header: 'Vendor Name & GSTIN',
              sortValue: (v) => v.name,
              render: (v) => (
                <div>
                  <div className="text-xs font-medium">{v.name}</div>
                  <div className="text-[11px] text-[#556B82] font-mono">{v.city} · GSTIN {v.gstin}</div>
                </div>
              ),
            },
            {
              key: 'terms',
              header: 'Payment Terms',
              render: (v) => <span className="text-xs">{v.paymentTerms} ({v.leadTimeDays}d LT)</span>,
            },
            {
              key: 'perf',
              header: 'Delivery / Quality',
              align: 'right',
              sortValue: (v) => v.deliveryPerformance,
              render: (v) => <span className="font-mono text-xs">{v.deliveryPerformance}% / {v.qualityPerformance}%</span>,
            },
            {
              key: 'status',
              header: 'Status',
              render: (v) => <StatusLabel status={v.status} />,
            },
            {
              key: 'actions',
              header: 'Edit',
              align: 'right',
              render: (v) => (
                <button
                  type="button"
                  onClick={() => setVndModal({ open: true, isNew: false, form: { ...v } })}
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0070F2]"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              ),
            },
          ]}
        />
      )}

      {tab === 'customers' && (
        <DataTable
          data={state.customers}
          searchPlaceholder="Search Customer ID, Name, Category, City..."
          searchFilter={(c, q) =>
            c.customerId.toLowerCase().includes(q) ||
            c.name.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q) ||
            c.category.toLowerCase().includes(q)
          }
          toolbarExtra={
            <button
              type="button"
              onClick={() =>
                setCustModal({
                  open: true,
                  isNew: true,
                  form: {
                    customerId: `CUST-${2001 + state.customers.length}`,
                    name: '',
                    billingAddress: '',
                    shippingAddress: '',
                    city: 'Mumbai',
                    gstin: '',
                    contactPerson: '',
                    email: '',
                    phone: '',
                    paymentTerms: 'Net 30',
                    creditLimit: 5000000,
                    creditUsed: 0,
                    category: 'OEM',
                    deliveryPreference: 'Standard Road',
                  },
                })
              }
              className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Customer</span>
            </button>
          }
          columns={[
            {
              key: 'id',
              header: 'Customer ID',
              sortValue: (c) => c.customerId,
              render: (c) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{c.customerId}</span>,
            },
            {
              key: 'name',
              header: 'Customer Name & City',
              sortValue: (c) => c.name,
              render: (c) => (
                <div>
                  <div className="text-xs font-medium">{c.name}</div>
                  <div className="text-[11px] text-[#556B82]">{c.city} · {c.category} · GSTIN {c.gstin}</div>
                </div>
              ),
            },
            {
              key: 'pref',
              header: 'Delivery Preference',
              render: (c) => <span className="text-xs">{c.deliveryPreference}</span>,
            },
            {
              key: 'credit',
              header: 'Credit Limit / Used',
              align: 'right',
              sortValue: (c) => c.creditLimit,
              render: (c) => (
                <span className="font-mono text-xs">
                  {formatINR(c.creditLimit)} / {formatINR(c.creditUsed)}
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Edit',
              align: 'right',
              render: (c) => (
                <button
                  type="button"
                  onClick={() => setCustModal({ open: true, isNew: false, form: { ...c } })}
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0070F2]"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              ),
            },
          ]}
        />
      )}

      {tab === 'enterprise' && (
        <DataTable
          data={state.orgEntities}
          searchPlaceholder="Search Org Entity Type, Code, Name..."
          searchFilter={(o, q) =>
            o.type.toLowerCase().includes(q) ||
            o.code.toLowerCase().includes(q) ||
            o.name.toLowerCase().includes(q)
          }
          toolbarExtra={
            <button
              type="button"
              onClick={() =>
                setOrgModal({
                  open: true,
                  form: {
                    id: `ORG-${Date.now()}`,
                    type: 'Plant',
                    code: '',
                    name: '',
                    parentCode: 'GIM001',
                    location: '',
                    status: 'Active',
                  },
                })
              }
              className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Org Entity</span>
            </button>
          }
          columns={[
            {
              key: 'type',
              header: 'SAP Org Level',
              sortValue: (o) => o.type,
              render: (o) => <span className="text-xs font-medium">{o.type}</span>,
            },
            {
              key: 'code',
              header: 'Code',
              sortValue: (o) => o.code,
              render: (o) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{o.code}</span>,
            },
            {
              key: 'name',
              header: 'Description',
              render: (o) => <span className="text-xs">{o.name}</span>,
            },
            {
              key: 'parent',
              header: 'Assigned To',
              render: (o) => <span className="font-mono text-xs text-[#556B82]">{o.parentCode || 'Root'}</span>,
            },
            {
              key: 'status',
              header: 'Status',
              render: (o) => <StatusLabel status={o.status} />,
            },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (o) => (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setOrgModal({ open: true, form: { ...o } })}
                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0070F2]"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteOrgEntity(o.id)}
                    className="p-1.5 rounded hover:bg-red-50 text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {/* Material Modal */}
      {matModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMaterial}
            className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5E9EE] dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold">
                {matModal.isNew ? 'Create Material Master (MM01)' : matModal.readOnly ? `Display Material ${matModal.form.materialNumber} (MM03)` : `Change Material ${matModal.form.materialNumber} (MM02)`}
              </h3>
              <button type="button" onClick={() => setMatModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[#556B82] mb-1">Material Number *</label>
                <input
                  disabled={!matModal.isNew || matModal.readOnly}
                  value={matModal.form.materialNumber}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, materialNumber: e.target.value } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[#556B82] mb-1">Material Description *</label>
                <input
                  disabled={matModal.readOnly}
                  value={matModal.form.description}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, description: e.target.value } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Category</label>
                <select
                  disabled={matModal.readOnly}
                  value={matModal.form.category}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, category: e.target.value as MaterialCategory } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                >
                  {MAT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Plant</label>
                <select
                  disabled={matModal.readOnly}
                  value={matModal.form.plantCode}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, plantCode: e.target.value } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                >
                  <option value="1000">1000 – Manufacturing Plant</option>
                  <option value="2000">2000 – Distribution Centre</option>
                  <option value="3000">3000 – Regional Warehouse</option>
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Storage Location</label>
                <select
                  disabled={matModal.readOnly}
                  value={matModal.form.storageLocation}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, storageLocation: e.target.value } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                >
                  <option value="RM01">RM01 – Raw Materials</option>
                  <option value="FG01">FG01 – Finished Goods</option>
                  <option value="SP01">SP01 – Spare Parts</option>
                  <option value="PK01">PK01 – Packaging Materials</option>
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Base UoM / Purch Unit</label>
                <input
                  disabled={matModal.readOnly}
                  value={matModal.form.baseUom}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, baseUom: e.target.value, purchasingUnit: e.target.value } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Standard Price (INR)</label>
                <input
                  type="number"
                  disabled={matModal.readOnly}
                  value={matModal.form.standardPrice}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, standardPrice: Number(e.target.value) } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Moving Avg Price (INR)</label>
                <input
                  type="number"
                  disabled={matModal.readOnly}
                  value={matModal.form.movingAveragePrice}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, movingAveragePrice: Number(e.target.value) } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Reorder Level</label>
                <input
                  type="number"
                  disabled={matModal.readOnly}
                  value={matModal.form.reorderLevel}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, reorderLevel: Number(e.target.value) } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Safety Stock</label>
                <input
                  type="number"
                  disabled={matModal.readOnly}
                  value={matModal.form.safetyStock}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, safetyStock: Number(e.target.value) } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Min / Max Stock</label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    disabled={matModal.readOnly}
                    value={matModal.form.minimumStock}
                    onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, minimumStock: Number(e.target.value) } })}
                    className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                  />
                  <input
                    type="number"
                    disabled={matModal.readOnly}
                    value={matModal.form.maximumStock}
                    onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, maximumStock: Number(e.target.value) } })}
                    className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Lead Time (Days) &amp; Shelf Life</label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    disabled={matModal.readOnly}
                    value={matModal.form.leadTimeDays}
                    onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, leadTimeDays: Number(e.target.value) } })}
                    className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                  />
                  <input
                    type="number"
                    disabled={matModal.readOnly}
                    value={matModal.form.shelfLifeDays}
                    onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, shelfLifeDays: Number(e.target.value) } })}
                    className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">ABC / FSN Class</label>
                <div className="flex gap-1.5">
                  <select
                    disabled={matModal.readOnly}
                    value={matModal.form.abcClass}
                    onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, abcClass: e.target.value as 'A'|'B'|'C' } })}
                    className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                  >
                    <option value="A">A</option><option value="B">B</option><option value="C">C</option>
                  </select>
                  <select
                    disabled={matModal.readOnly}
                    value={matModal.form.fsnClass}
                    onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, fsnClass: e.target.value as 'F'|'S'|'N' } })}
                    className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                  >
                    <option value="F">F</option><option value="S">S</option><option value="N">N</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Preferred Vendor</label>
                <select
                  disabled={matModal.readOnly}
                  value={matModal.form.preferredVendorCode}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, preferredVendorCode: e.target.value } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                >
                  {state.vendors.map((v) => <option key={v.vendorCode} value={v.vendorCode}>{v.vendorCode} · {v.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Batch &amp; Storage Conditions</label>
                <input
                  disabled={matModal.readOnly}
                  value={matModal.form.storageConditions}
                  onChange={(e) => setMatModal({ ...matModal, form: { ...matModal.form, storageConditions: e.target.value } })}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E9EE] dark:border-slate-800">
              <button type="button" onClick={() => setMatModal(null)} className="px-4 py-1.5 text-xs border rounded">Close</button>
              {!matModal.readOnly && (
                <button type="submit" className="px-4 py-1.5 text-xs bg-[#0070F2] text-white rounded hover:bg-[#0058C4]">
                  Save Material Master
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Org Entity Modal */}
      {orgModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!orgModal.form.code.trim() || !orgModal.form.name.trim()) {
                notify('error', 'Validation Error', 'Org Code and Name are required.');
                return;
              }
              saveOrgEntity(orgModal.form);
              setOrgModal(null);
            }}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Enterprise Structure Entity</h3>
              <button type="button" onClick={() => setOrgModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Entity Type</label>
              <select
                value={orgModal.form.type}
                onChange={(e) => setOrgModal({ ...orgModal, form: { ...orgModal.form, type: e.target.value as OrgEntity['type'] } })}
                className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
              >
                {ORG_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Code *</label>
              <input
                value={orgModal.form.code}
                onChange={(e) => setOrgModal({ ...orgModal, form: { ...orgModal.form, code: e.target.value } })}
                className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Name *</label>
              <input
                value={orgModal.form.name}
                onChange={(e) => setOrgModal({ ...orgModal, form: { ...orgModal.form, name: e.target.value } })}
                className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Parent Code</label>
              <input
                value={orgModal.form.parentCode ?? ''}
                onChange={(e) => setOrgModal({ ...orgModal, form: { ...orgModal.form, parentCode: e.target.value } })}
                className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOrgModal(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-[#0070F2] text-white rounded">Save Entity</button>
            </div>
          </form>
        </div>
      )}

      {/* Vendor Modal */}
      {vndModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!vndModal.form.name.trim() || !vndModal.form.gstin.trim()) {
                notify('error', 'Validation Error', 'Vendor Name and GSTIN are required.');
                return;
              }
              saveVendor(vndModal.form, vndModal.isNew);
              setVndModal(null);
            }}
            className="w-full max-w-2xl bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">{vndModal.isNew ? 'Create Vendor' : `Edit ${vndModal.form.vendorCode}`}</h3>
              <button type="button" onClick={() => setVndModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#556B82] mb-1">Vendor Name *</label>
                <input value={vndModal.form.name} onChange={(e) => setVndModal({ ...vndModal, form: { ...vndModal.form, name: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">GSTIN *</label>
                <input value={vndModal.form.gstin} onChange={(e) => setVndModal({ ...vndModal, form: { ...vndModal.form, gstin: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">City</label>
                <input value={vndModal.form.city} onChange={(e) => setVndModal({ ...vndModal, form: { ...vndModal.form, city: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Payment Terms</label>
                <input value={vndModal.form.paymentTerms} onChange={(e) => setVndModal({ ...vndModal, form: { ...vndModal.form, paymentTerms: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Lead Time (Days)</label>
                <input type="number" value={vndModal.form.leadTimeDays} onChange={(e) => setVndModal({ ...vndModal, form: { ...vndModal.form, leadTimeDays: Number(e.target.value) } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Status</label>
                <select value={vndModal.form.status} onChange={(e) => setVndModal({ ...vndModal, form: { ...vndModal.form, status: e.target.value as Vendor['status'] } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                  <option value="Active">Active</option><option value="On Hold">On Hold</option><option value="Blocked">Blocked</option>
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Bank &amp; Account</label>
                <input value={`${vndModal.form.bankName} · ${vndModal.form.accountNumber}`} onChange={(e) => setVndModal({ ...vndModal, form: { ...vndModal.form, accountNumber: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Contact Person &amp; Email</label>
                <input value={vndModal.form.email} onChange={(e) => setVndModal({ ...vndModal, form: { ...vndModal.form, email: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setVndModal(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-[#0070F2] text-white rounded">Save Vendor</button>
            </div>
          </form>
        </div>
      )}

      {/* Customer Modal */}
      {custModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!custModal.form.name.trim()) {
                notify('error', 'Validation Error', 'Customer Name is required.');
                return;
              }
              saveCustomer(custModal.form, custModal.isNew);
              setCustModal(null);
            }}
            className="w-full max-w-xl bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">{custModal.isNew ? 'Create Customer' : `Edit ${custModal.form.customerId}`}</h3>
              <button type="button" onClick={() => setCustModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#556B82] mb-1">Customer Name *</label>
                <input value={custModal.form.name} onChange={(e) => setCustModal({ ...custModal, form: { ...custModal.form, name: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">GSTIN</label>
                <input value={custModal.form.gstin} onChange={(e) => setCustModal({ ...custModal, form: { ...custModal.form, gstin: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">City</label>
                <input value={custModal.form.city} onChange={(e) => setCustModal({ ...custModal, form: { ...custModal.form, city: e.target.value } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Category</label>
                <select value={custModal.form.category} onChange={(e) => setCustModal({ ...custModal, form: { ...custModal.form, category: e.target.value as Customer['category'] } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                  <option value="OEM">OEM</option><option value="Distributor">Distributor</option><option value="Retailer">Retailer</option><option value="Export">Export</option><option value="Government">Government</option>
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Credit Limit (INR)</label>
                <input type="number" value={custModal.form.creditLimit} onChange={(e) => setCustModal({ ...custModal, form: { ...custModal.form, creditLimit: Number(e.target.value) } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Delivery Preference</label>
                <select value={custModal.form.deliveryPreference} onChange={(e) => setCustModal({ ...custModal, form: { ...custModal.form, deliveryPreference: e.target.value as Customer['deliveryPreference'] } })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                  <option value="Standard Road">Standard Road</option><option value="Express Freight">Express Freight</option><option value="Customer Pickup">Customer Pickup</option><option value="Dedicated Fleet">Dedicated Fleet</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCustModal(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-[#0070F2] text-white rounded">Save Customer</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
