import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Plus, QrCode, ScanLine } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { WarehouseTask } from '../../types/erp';
import { formatNum } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

export const WarehouseModule: React.FC = () => {
  const { state, activeUser, createWarehouseTask, advanceWarehouseTask, binToBinTransfer, notify } = useERP();
  const [tab, setTab] = useState<'tasks' | 'bins' | 'scanner' | 'fefo'>('tasks');

  // Task creation state
  const [taskType, setTaskType] = useState<WarehouseTask['taskType']>('Putaway');
  const [taskMat, setTaskMat] = useState(state.materials[0]?.materialNumber ?? 'MAT-1001');
  const [taskQty, setTaskQty] = useState(25);
  const [taskSrc, setTaskSrc] = useState(state.storageBins[13]?.binCode ?? 'WH1-GR-ZONE');
  const [taskDst, setTaskDst] = useState(state.storageBins[0]?.binCode ?? 'WH1-A01-01');
  const [taskAssignee, setTaskAssignee] = useState('Ramesh Pawar');

  // Bin-to-Bin Transfer
  const [b2bMat, setB2bMat] = useState('MAT-1002');
  const [b2bSrc, setB2bSrc] = useState('WH1-A01-01');
  const [b2bDst, setB2bDst] = useState('WH1-A01-02');
  const [b2bQty, setB2bQty] = useState(15);

  // Barcode / QR Scan simulation
  const [scanInput, setScanInput] = useState('GIM-MAT1001-B26101');
  const [scannedTask, setScannedTask] = useState<WarehouseTask | null>(null);

  const metrics = useMemo(() => {
    const totalCap = state.storageBins.reduce((s, b) => s + b.maxCapacity, 0);
    const occCap = state.storageBins.reduce((s, b) => s + b.occupiedCapacity, 0);
    const utilPct = Math.round((occCap / Math.max(1, totalCap)) * 100);
    const pendingPutaway = state.warehouseTasks.filter((t) => t.taskType === 'Putaway' && t.status !== 'Completed').length;
    const pendingPicking = state.warehouseTasks.filter((t) => t.taskType === 'Picking' && t.status !== 'Completed').length;
    const pendingDispatch = state.warehouseTasks.filter((t) => t.taskType === 'Dispatch' && t.status !== 'Completed').length;
    const completed = state.warehouseTasks.filter((t) => t.status === 'Completed').length;
    return {
      totalCap,
      occCap,
      availCap: totalCap - occCap,
      utilPct,
      pendingPutaway,
      pendingPicking,
      pendingDispatch,
      fulfilmentRate: 96.4,
      pickingAccuracy: 99.2,
      completed,
    };
  }, [state.storageBins, state.warehouseTasks]);

  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    const match = state.warehouseTasks.find(
      (t) =>
        t.barcode.toLowerCase() === scanInput.trim().toLowerCase() ||
        t.taskNumber.toLowerCase() === scanInput.trim().toLowerCase() ||
        t.handlingUnit.toLowerCase() === scanInput.trim().toLowerCase()
    );
    if (!match) {
      notify('error', 'Barcode / QR Not Matched', 'Try GIM-MAT1001-B26101 or any Task / HU number.');
      setScannedTask(null);
      return;
    }
    setScannedTask(match);
    notify('success', `Scanned ${match.barcode}`, `Matched ${match.taskNumber} (${match.taskType})`);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Warehouse Management (SAP EWM-Inspired)
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Inbound Putaway, Outbound Picking/Packing/Staging/Dispatch, Bin &amp; Handling Unit Control, FIFO/FEFO, and RF Barcode/QR Scanning
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <KPITile label="Capacity Utilization" value={`${metrics.utilPct}%`} subtext={`${formatNum(metrics.occCap)} / ${formatNum(metrics.totalCap)} units`} tone="primary" />
        <KPITile label="Available Bin Capacity" value={formatNum(metrics.availCap)} subtext={`${state.storageBins.length} active bins`} />
        <KPITile label="Pending Putaway" value={metrics.pendingPutaway} subtext="Inbound GR Zone" tone={metrics.pendingPutaway > 0 ? 'warning' : 'success'} />
        <KPITile label="Pending Picking" value={metrics.pendingPicking} subtext="Outbound waves" />
        <KPITile label="Pending Dispatch" value={metrics.pendingDispatch} subtext="Staging to Dock" />
        <KPITile label="Fulfilment / Accuracy" value={`${metrics.fulfilmentRate}% / ${metrics.pickingAccuracy}%`} subtext="EWM SLA Benchmark" tone="success" />
      </div>

      <SubTabBar
        tabs={[
          { id: 'tasks', label: `Warehouse Tasks & Orders (${state.warehouseTasks.length})` },
          { id: 'bins', label: `Storage Bins & Bin Transfers (${state.storageBins.length})` },
          { id: 'scanner', label: 'Barcode & QR Scan Simulation' },
          { id: 'fefo', label: 'FIFO / FEFO Batch Tracking' },
        ]}
        active={tab}
        onChange={(id) => setTab(id as typeof tab)}
      />

      {tab === 'tasks' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const mat = state.materials.find((m) => m.materialNumber === taskMat);
              if (!mat || taskQty <= 0) return;
              createWarehouseTask({
                warehouseNumber: taskDst.startsWith('WH2') ? 'WH2' : 'WH1',
                taskType,
                materialNumber: mat.materialNumber,
                materialDescription: mat.description,
                quantity: taskQty,
                sourceBin: taskSrc,
                destinationBin: taskDst,
                handlingUnit: `HU-${80500 + state.warehouseTasks.length}`,
                batchNumber: mat.batchNumber,
                assignedTo: taskAssignee,
                priority: 'High',
              });
            }}
            className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end"
          >
            <div>
              <label className="block text-[#556B82] mb-1">Operation Type</label>
              <select value={taskType} onChange={(e) => setTaskType(e.target.value as WarehouseTask['taskType'])} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                <option value="Putaway">Putaway</option>
                <option value="Picking">Picking</option>
                <option value="Packing">Packing</option>
                <option value="Staging">Staging</option>
                <option value="Loading">Loading</option>
                <option value="Dispatch">Dispatch</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[#556B82] mb-1">Material</label>
              <select value={taskMat} onChange={(e) => setTaskMat(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                {state.materials.map((m) => <option key={m.materialNumber} value={m.materialNumber}>{m.materialNumber} · {m.description}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Qty</label>
              <input type="number" min={1} value={taskQty} onChange={(e) => setTaskQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Source → Dest Bin</label>
              <div className="flex gap-1">
                <select value={taskSrc} onChange={(e) => setTaskSrc(e.target.value)} className="w-1/2 px-1.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                  {state.storageBins.map((b) => <option key={b.binCode} value={b.binCode}>{b.binCode}</option>)}
                </select>
                <select value={taskDst} onChange={(e) => setTaskDst(e.target.value)} className="w-1/2 px-1.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                  {state.storageBins.map((b) => <option key={b.binCode} value={b.binCode}>{b.binCode}</option>)}
                </select>
              </div>
            </div>
            <div>
              <button type="submit" className="w-full py-1.5 bg-[#0070F2] text-white rounded hover:bg-[#0058C4] inline-flex items-center justify-center gap-1 font-medium">
                <Plus className="w-3.5 h-3.5" />
                <span>Create Task</span>
              </button>
            </div>
          </form>

          <DataTable
            data={state.warehouseTasks}
            searchPlaceholder="Search Task, Warehouse Order, HU, Material, Operator..."
            searchFilter={(t, q) =>
              t.taskNumber.toLowerCase().includes(q) ||
              t.warehouseOrderNumber.toLowerCase().includes(q) ||
              t.materialNumber.toLowerCase().includes(q) ||
              t.assignedTo.toLowerCase().includes(q)
            }
            columns={[
              { key: 'wt', header: 'WT / WO', render: (t) => <div className="font-mono text-xs"><div className="font-semibold text-[#0070F2]">{t.taskNumber}</div><div className="text-[11px] text-[#556B82]">{t.warehouseOrderNumber} · {t.warehouseNumber}</div></div> },
              { key: 'type', header: 'Operation', render: (t) => <span className="text-xs font-medium">{t.taskType}</span> },
              { key: 'mat', header: 'Material & HU', render: (t) => <div><div className="text-xs font-medium">{t.materialNumber} · {t.materialDescription}</div><div className="text-[11px] font-mono text-[#556B82]">HU: {t.handlingUnit} · Batch: {t.batchNumber}</div></div> },
              { key: 'bins', header: 'Source → Destination', render: (t) => <span className="font-mono text-xs">{t.sourceBin} → {t.destinationBin}</span> },
              { key: 'qty', header: 'Qty', align: 'right', render: (t) => <span className="font-mono text-xs">{t.quantity}</span> },
              { key: 'op', header: 'Operator', render: (t) => <span className="text-xs">{t.assignedTo}</span> },
              { key: 'st', header: 'Status', render: (t) => <StatusLabel status={t.status} /> },
              {
                key: 'act',
                header: 'Execute',
                align: 'right',
                render: (t) =>
                  t.status !== 'Completed' ? (
                    <button
                      type="button"
                      onClick={() => advanceWarehouseTask(t.taskNumber)}
                      className="px-2.5 py-1 text-[11px] bg-[#0070F2] text-white rounded hover:bg-[#0058C4] inline-flex items-center gap-1"
                    >
                      <span>{t.status === 'Open' ? 'Start Task' : 'Confirm Complete'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Confirmed</span>
                  ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'bins' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              binToBinTransfer(b2bMat, b2bSrc, b2bDst, b2bQty);
            }}
            className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs items-end"
          >
            <div>
              <label className="block text-[#556B82] mb-1">Material</label>
              <select value={b2bMat} onChange={(e) => setB2bMat(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                {state.materials.slice(0, 20).map((m) => <option key={m.materialNumber} value={m.materialNumber}>{m.materialNumber}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Source Bin</label>
              <select value={b2bSrc} onChange={(e) => setB2bSrc(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                {state.storageBins.map((b) => <option key={b.binCode} value={b.binCode}>{b.binCode}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Destination Bin</label>
              <select value={b2bDst} onChange={(e) => setB2bDst(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                {state.storageBins.map((b) => <option key={b.binCode} value={b.binCode}>{b.binCode}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Transfer Quantity</label>
              <input type="number" min={1} value={b2bQty} onChange={(e) => setB2bQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
            </div>
            <button type="submit" className="py-1.5 bg-[#0070F2] text-white rounded hover:bg-[#0058C4] font-medium">
              Execute Bin-to-Bin Transfer
            </button>
          </form>

          <DataTable
            data={state.storageBins}
            searchFilter={(b, q) =>
              b.binCode.toLowerCase().includes(q) ||
              b.storageType.toLowerCase().includes(q) ||
              (b.materialNumber ?? '').toLowerCase().includes(q)
            }
            columns={[
              { key: 'bin', header: 'Storage Bin', render: (b) => <div className="font-mono text-xs font-semibold text-[#0070F2]">{b.binCode}</div> },
              { key: 'struct', header: 'Warehouse / Type / Section', render: (b) => <div><div className="text-xs font-medium">{b.warehouseNumber} · {b.storageType}</div><div className="text-[11px] text-[#556B82]">{b.storageSection} · {b.activityArea}</div></div> },
              { key: 'mat', header: 'Stored Material / HU', render: (b) => <span className="font-mono text-xs">{b.materialNumber ? `${b.materialNumber} (${b.handlingUnit ?? '—'})` : 'Empty / Staging'}</span> },
              { key: 'cap', header: 'Occupied / Max', align: 'right', render: (b) => <span className="font-mono text-xs">{b.occupiedCapacity} / {b.maxCapacity} ({Math.round((b.occupiedCapacity / b.maxCapacity) * 100)}%)</span> },
              { key: 'strat', header: 'Strategy', render: (b) => <span className="font-mono text-xs font-semibold">{b.strategy}</span> },
            ]}
          />
        </div>
      )}

      {tab === 'scanner' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleScan} className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ScanLine className="w-5 h-5 text-[#0070F2]" />
              <h3 className="text-sm font-semibold">RF Handheld Barcode &amp; QR Scanner Simulation</h3>
            </div>
            <p className="text-xs text-[#556B82]">
              Scan a Handling Unit barcode, QR payload, or Warehouse Task ID (e.g., <code className="font-mono">GIM-MAT1001-B26101</code>, <code className="font-mono">HU-80009</code>, <code className="font-mono">WT-300002</code>).
            </p>
            <div className="flex gap-2">
              <input
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                className="flex-1 px-3 py-2 text-sm border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                placeholder="Scan barcode or QR..."
              />
              <button type="submit" className="px-4 py-2 bg-[#0070F2] text-white text-xs font-medium rounded">
                Verify Scan
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {state.warehouseTasks.slice(0, 4).map((t) => (
                <button
                  key={t.taskNumber}
                  type="button"
                  onClick={() => setScanInput(t.barcode)}
                  className="text-[11px] font-mono px-2 py-1 border rounded hover:border-[#0070F2]"
                >
                  {t.barcode}
                </button>
              ))}
            </div>
          </form>

          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 flex items-center justify-center">
            {scannedTask ? (
              <div className="w-full space-y-3 text-xs">
                <div className="flex items-center justify-between border-b pb-2">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-[#0070F2]" />
                    <span className="font-mono text-sm font-semibold">{scannedTask.taskNumber}</span>
                  </div>
                  <StatusLabel status={scannedTask.status} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><span className="text-[#556B82]">Material:</span> <div className="font-semibold">{scannedTask.materialNumber}</div></div>
                  <div><span className="text-[#556B82]">Handling Unit:</span> <div className="font-mono">{scannedTask.handlingUnit}</div></div>
                  <div><span className="text-[#556B82]">Source → Dest:</span> <div className="font-mono">{scannedTask.sourceBin} → {scannedTask.destinationBin}</div></div>
                  <div><span className="text-[#556B82]">Operator:</span> <div>{scannedTask.assignedTo} ({activeUser.plantId})</div></div>
                </div>
                {scannedTask.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => {
                      advanceWarehouseTask(scannedTask.taskNumber);
                      setScannedTask(null);
                    }}
                    className="w-full py-2 bg-emerald-600 text-white rounded font-medium hover:bg-emerald-700"
                  >
                    Confirm RF Scan &amp; Advance Task
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center text-xs text-[#556B82] py-8">
                Submit a barcode or QR payload on the left to inspect and confirm the warehouse handling unit.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'fefo' && (
        <DataTable
          data={[...state.inventory].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))}
          searchPlaceholder="Filter Batch, Material, Plant..."
          searchFilter={(i, q) => i.batchNumber.toLowerCase().includes(q) || i.materialNumber.toLowerCase().includes(q)}
          columns={[
            { key: 'batch', header: 'Batch Number', render: (i) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{i.batchNumber}</span> },
            { key: 'mat', header: 'Material', render: (i) => <span className="font-mono text-xs">{i.materialNumber}</span> },
            { key: 'loc', header: 'Plant / SLoc', render: (i) => <span className="font-mono text-xs">{i.plantCode} / {i.storageLocation}</span> },
            { key: 'qty', header: 'Unrestricted Qty', align: 'right', render: (i) => <span className="font-mono text-xs">{i.unrestrictedStock}</span> },
            { key: 'exp', header: 'FEFO Expiry Date', sortValue: (i) => i.expiryDate, render: (i) => <span className="font-mono text-xs">{i.expiryDate}</span> },
            { key: 'age', header: 'FIFO Age (Days)', align: 'right', sortValue: (i) => i.ageDays, render: (i) => <span className="font-mono text-xs">{i.ageDays}d</span> },
          ]}
        />
      )}
    </div>
  );
};
