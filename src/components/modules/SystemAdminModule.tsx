import React, { useEffect, useState } from 'react';
import { Check, RefreshCw, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ROLE_DEFINITIONS } from '../../data/tcodeRegistry';
import { ApprovalWorkflowItem, AuditLogEntry, RoleId, UserAccount } from '../../types/erp';
import { formatINR } from '../../utils/exportUtils';
import { ColumnDef, DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

export const SystemAdminModule: React.FC = () => {
  const {
    state,
    activeUser,
    activeRole,
    activeSubTab,
    decideApproval,
    switchUser,
    resetDemoData,
    navigateToModule,
  } = useERP();

  const [subTab, setSubTab] = useState(
    activeSubTab && ['workflows', 'users', 'roles', 'audit', 'org'].includes(activeSubTab)
      ? activeSubTab
      : 'workflows'
  );
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (activeSubTab && ['workflows', 'users', 'roles', 'audit', 'org'].includes(activeSubTab)) {
      setSubTab(activeSubTab);
    }
  }, [activeSubTab]);

  const pendingApprovals = state.approvals.filter((a) => a.status === 'Pending Approval');
  const roleList = Object.values(ROLE_DEFINITIONS);

  const canApproveItem = (item: ApprovalWorkflowItem) => {
    if (activeRole.id === 'SYS_ADMIN') return true;
    if (item.documentType === 'Purchase Requisition') return activeRole.permissions.approvePR;
    if (item.documentType === 'Purchase Order') return activeRole.permissions.approvePO;
    if (item.documentType === 'Vendor Invoice') return activeRole.permissions.approveInvoice;
    return activeRole.id === item.approverRole;
  };

  const userColumns: ColumnDef<UserAccount>[] = [
    { key: 'username', header: 'User ID', render: (u) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{u.username}</span> },
    { key: 'fullName', header: 'Full Name', render: (u) => <span className="text-sm font-medium">{u.fullName}</span> },
    { key: 'roleId', header: 'Assigned Role', render: (u) => <span className="text-xs font-medium">{ROLE_DEFINITIONS[u.roleId].name}</span> },
    { key: 'department', header: 'Department', render: (u) => <span className="text-xs text-[#556B82]">{u.department}</span> },
    { key: 'plantId', header: 'Default Plant', render: (u) => <span className="font-mono text-xs">{u.plantId}</span> },
    { key: 'lastLogin', header: 'Last Login', render: (u) => <span className="font-mono text-xs">{u.lastLogin}</span> },
    {
      key: 'action',
      header: 'Session Switch',
      render: (u) =>
        u.id === activeUser.id ? (
          <StatusLabel status="Active Session" />
        ) : (
          <button
            type="button"
            onClick={() => switchUser(u.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Switch User</span>
          </button>
        ),
    },
  ];

  const auditColumns: ColumnDef<AuditLogEntry>[] = [
    { key: 'timestamp', header: 'Timestamp', render: (a) => <span className="font-mono text-xs">{a.timestamp.slice(0, 19).replace('T', ' ')}</span> },
    { key: 'user', header: 'Actor', render: (a) => <span className="text-xs font-medium">{a.user}</span> },
    { key: 'role', header: 'Role', render: (a) => <span className="text-xs text-[#556B82]">{a.role}</span> },
    { key: 'tcode', header: 'T-Code', render: (a) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{a.tcode}</span> },
    { key: 'action', header: 'Action', render: (a) => <span className="text-xs">{a.action}</span> },
    { key: 'documentNumber', header: 'Document #', render: (a) => <span className="font-mono text-xs">{a.documentNumber}</span> },
    { key: 'details', header: 'Details', render: (a) => <span className="text-xs text-[#556B82] dark:text-slate-300">{a.details}</span> },
  ];

  const permissionKeys: (keyof typeof ROLE_DEFINITIONS.SYS_ADMIN.permissions)[] = [
    'createPR',
    'approvePR',
    'createRFQ',
    'createPO',
    'approvePO',
    'postGoodsMovement',
    'reverseGoodsMovement',
    'verifyInvoice',
    'approveInvoice',
    'manageWarehouse',
    'manageTransport',
    'manageSales',
    'manageProduction',
    'runMRP',
    'manageQuality',
    'manageReturns',
    'manageMasterData',
    'administerSystem',
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#1D2D3E] dark:text-slate-100">
            System Administration &amp; Governance
          </h1>
          <p className="text-xs text-[#556B82] dark:text-slate-400">
            Approval Workflow Inbox (SBWP), 12-Role RBAC Matrix, Simulated User Switching, Audit Logs &amp; Dataset Reset
          </p>
        </div>
        <div className="text-xs text-[#556B82] dark:text-slate-400">
          Active Session: <span className="font-semibold text-[#1D2D3E] dark:text-slate-100">{activeUser.fullName}</span> ({activeRole.name})
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile
          label="Pending Approvals"
          value={pendingApprovals.length}
          tone={pendingApprovals.length > 0 ? 'warning' : 'success'}
          subtext="PRs, POs & Invoices"
        />
        <KPITile label="Active User Accounts" value={state.users.length} subtext="12 distinct SAP roles" tone="primary" />
        <KPITile label="Org Structure Entities" value={state.orgEntities.length} subtext="Company Code GIM001" />
        <KPITile label="Audit Trail Events" value={state.auditLogs.length} subtext="Immutable transaction log" />
      </div>

      <SubTabBar
        tabs={[
          { id: 'workflows', label: `Approval Inbox (${pendingApprovals.length})`, tcode: 'SBWP' },
          { id: 'users', label: 'User Accounts & Role Switch', tcode: 'SU01' },
          { id: 'roles', label: '12-Role RBAC Matrix', tcode: 'PFCG' },
          { id: 'audit', label: 'System Audit Trail', tcode: 'SM20' },
          { id: 'org', label: 'Environment & Reset' },
        ]}
        active={subTab}
        onChange={setSubTab}
      />

      {subTab === 'workflows' && (
        <div className="space-y-4">
          {state.approvals.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-8 text-center text-sm text-[#556B82]">
              No approval workflow records found.
            </div>
          ) : (
            state.approvals.map((wf) => {
              const allowed = canApproveItem(wf);
              return (
                <div
                  key={wf.id}
                  className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#556B82] dark:text-slate-400">
                        <span className="font-mono font-semibold text-[#0070F2]">{wf.documentNumber}</span>
                        <span>·</span>
                        <span>{wf.documentType}</span>
                        <span>·</span>
                        <span>Submitted {wf.submissionDate} by {wf.requester}</span>
                      </div>
                      <div className="mt-1 text-base font-semibold text-[#1D2D3E] dark:text-slate-100 tabular-nums">
                        Amount: {formatINR(wf.amount)}
                      </div>
                      <p className="text-xs text-[#556B82] dark:text-slate-300 mt-0.5">{wf.comments}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#556B82]">Approver: {ROLE_DEFINITIONS[wf.approverRole]?.name}</span>
                      <StatusLabel status={wf.status} />
                    </div>
                  </div>

                  {wf.status === 'Pending Approval' && (
                    <div className="pt-2 border-t border-[#E5E9EE] dark:border-slate-800 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={commentMap[wf.id] ?? ''}
                        onChange={(e) => setCommentMap((prev) => ({ ...prev, [wf.id]: e.target.value }))}
                        placeholder="Approval / rejection remarks..."
                        className="flex-1 min-w-[220px] px-3 py-1.5 text-xs bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded focus:outline-none focus:border-[#0070F2]"
                      />
                      <button
                        type="button"
                        disabled={!allowed}
                        onClick={() => decideApproval(wf.id, 'Approved', commentMap[wf.id] || 'Approved in SBWP')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-40"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={!allowed}
                        onClick={() => decideApproval(wf.id, 'Rejected', commentMap[wf.id] || 'Rejected in SBWP')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-40"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                      {!allowed && (
                        <span className="text-xs text-amber-600">
                          Switch to {ROLE_DEFINITIONS[wf.approverRole]?.name} or System Admin to approve.
                        </span>
                      )}
                    </div>
                  )}

                  {wf.history.length > 0 && (
                    <div className="pt-2 border-t border-[#E5E9EE] dark:border-slate-800">
                      <div className="text-xs font-medium text-[#556B82] mb-1">Workflow History</div>
                      <div className="space-y-1">
                        {wf.history.map((h, i) => (
                          <div key={i} className="text-xs text-[#556B82] dark:text-slate-400 flex flex-wrap gap-2">
                            <span className="font-mono">{h.timestamp}</span>
                            <span>·</span>
                            <span className="font-medium text-[#1D2D3E] dark:text-slate-200">{h.actor}</span>
                            <span>·</span>
                            <span>{h.action}</span>
                            {h.comment && <span>({h.comment})</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'users' && (
        <DataTable
          data={state.users}
          columns={userColumns}
          pageSize={12}
          searchPlaceholder="Search user name, username, or department..."
          searchFilter={(u, q) =>
            u.fullName.toLowerCase().includes(q) ||
            u.username.toLowerCase().includes(q) ||
            u.department.toLowerCase().includes(q)
          }
        />
      )}

      {subTab === 'roles' && (
        <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] dark:bg-slate-950 border-b border-[#D9E0E6] dark:border-slate-800">
                <th className="px-3 py-2.5 font-semibold text-[#556B82] sticky left-0 bg-[#F5F6F7] dark:bg-slate-950">
                  Role (12)
                </th>
                <th className="px-3 py-2.5 font-semibold text-[#556B82]">Modules</th>
                {permissionKeys.map((pk) => (
                  <th key={pk} className="px-2 py-2.5 font-semibold text-[#556B82] whitespace-nowrap">
                    {pk}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9EE] dark:divide-slate-800">
              {roleList.map((role) => (
                <tr
                  key={role.id}
                  className={role.id === activeRole.id ? 'bg-[#EBF4FF]/60 dark:bg-sky-950/30' : 'hover:bg-[#F5F6F7]/60 dark:hover:bg-slate-800/40'}
                >
                  <td className="px-3 py-2.5 font-medium sticky left-0 bg-inherit whitespace-nowrap">
                    <div className="text-[#1D2D3E] dark:text-slate-100">{role.name}</div>
                    <div className="font-mono text-[11px] text-[#556B82]">{role.id}</div>
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums">{role.allowedModules.length} / 18</td>
                  {permissionKeys.map((pk) => (
                    <td key={pk} className="px-2 py-2.5 text-center">
                      {role.permissions[pk] ? (
                        <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-600" title="Allowed" />
                      ) : (
                        <span className="inline-block w-2.5 h-2.5 rounded-sm bg-slate-200 dark:bg-slate-700" title="Restricted" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'audit' && (
        <DataTable
          data={state.auditLogs}
          columns={auditColumns}
          searchPlaceholder="Search audit entries by actor, T-Code, or document..."
          searchFilter={(a, q) =>
            a.user.toLowerCase().includes(q) ||
            a.tcode.toLowerCase().includes(q) ||
            a.documentNumber.toLowerCase().includes(q) ||
            a.details.toLowerCase().includes(q)
          }
        />
      )}

      {subTab === 'org' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
              <ShieldCheck className="w-4 h-4 text-[#0070F2]" />
              <span>Enterprise Structure &amp; Prototype Scope</span>
            </div>
            <p className="text-xs text-[#556B82] dark:text-slate-400 leading-relaxed">
              Global Industrial Manufacturing Ltd. (Company Code <span className="font-mono">GIM001</span>) is configured with 3 Plants (1000 Pune, 2000 Mumbai, 3000 Chennai), 4 Storage Locations, 2 Warehouses, and 24 organizational hierarchy units. This educational prototype is inspired by SAP S/4HANA and stores persistent state locally via Express without connecting to live SAP infrastructure.
            </p>
            <button
              type="button"
              onClick={() => navigateToModule('master-data', 'org')}
              className="px-3 py-1.5 text-xs font-medium border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
            >
              Open Organizational Structure Editor
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
              <RefreshCw className="w-4 h-4 text-amber-600" />
              <span>Reset Preloaded Enterprise Dataset</span>
            </div>
            <p className="text-xs text-[#556B82] dark:text-slate-400 leading-relaxed">
              Restore all 54 materials, 16 vendors, 22 customers, procurement cycles, deliveries, shipments, production orders, and GL postings back to the clean GIM001 baseline.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3.5 py-1.5 text-xs font-medium bg-amber-600 text-white rounded hover:bg-amber-700"
              >
                Reset Demo Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setConfirmReset(false);
                  }}
                  className="px-3.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded hover:bg-red-700"
                >
                  Confirm Full Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 text-xs border border-[#D9E0E6] dark:border-slate-700 rounded"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
