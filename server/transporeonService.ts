import fs from 'fs';
import path from 'path';
import type {
  ERPState,
  ShipmentStatus,
  TransporeonAllocationRecord,
  TransporeonApiLog,
  TransporeonAuthMethod,
  TransporeonEnvironment,
  TransporeonMilestoneStage,
  TransporeonPublicConfig,
  TransporeonSyncRecord,
  TransporeonTestResult,
  TransporeonTransportOrder,
} from '../src/types/erp.ts';

const ENV_URLS: Record<
  TransporeonEnvironment,
  { carrierBaseUrl: string; visibilityBaseUrl: string; defaultOAuthTokenUrl: string }
> = {
  test: {
    carrierBaseUrl: 'https://xch.test.transporeon.com/carrier_interface/openapi',
    visibilityBaseUrl: 'https://api.test.transporeon.com/rtv',
    defaultOAuthTokenUrl: 'https://login.test.transporeon.com/oauth2/token',
  },
  production: {
    carrierBaseUrl: 'https://xch.transporeon.com/carrier_interface/openapi',
    visibilityBaseUrl: 'https://api.transporeon.com/rtv',
    defaultOAuthTokenUrl: 'https://login.transporeon.com/oauth2/token',
  },
};

const ALLOWED_TRANSPOREON_HOSTS = new Set([
  'xch.test.transporeon.com',
  'xch.transporeon.com',
  'api.test.transporeon.com',
  'api.transporeon.com',
  'login.test.transporeon.com',
  'login.transporeon.com',
  'auth.test.transporeon.com',
  'auth.transporeon.com',
  'api.sixfold.com',
  'auth.sixfold.com',
  'login.sixfold.com',
]);

export const DECLINE_REASON_QUALIFIERS = [
  'transport.declined.notruckcapacity',
  'transport.declined.assignment.toolate',
  'transport.declined.nomegatrailer',
  'transport.declined.notfirstcarrier',
  'transport.declined.noforkliftlicense',
  'transport.declined.notimeslot.atloadingstation',
] as const;

interface RuntimeSecretsConfig {
  environment: TransporeonEnvironment;
  carrierAuthMethod: TransporeonAuthMethod;
  visibilityAuthMethod: TransporeonAuthMethod;
  oauthTokenUrl: string;
  carrierClientId: string;
  carrierClientSecret: string;
  carrierUsername: string;
  carrierPassword: string;
  rtvClientId: string;
  rtvClientSecret: string;
  webhookSecret: string;
  autoSyncIntervalSec: number;
  demoMode: boolean;
}

interface TokenEntry {
  accessToken: string;
  expiresAtMs: number;
}

function resolveSecretsDir(): string {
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
      // Ignore
    }
    return fallback;
  }
}

const DATA_DIR = resolveSecretsDir();
const SECRETS_FILE = path.join(DATA_DIR, '.transporeon-secrets.json');

let runtimeConfig: RuntimeSecretsConfig = loadInitialConfig();
let carrierTokenCache: TokenEntry | null = null;
let rtvTokenCache: TokenEntry | null = null;
let connectionStatus: TransporeonPublicConfig['connectionStatus'] = 'Disconnected';
let lastSuccessfulSync: string | null = null;
let lastFailedRequest: string | null = null;
let lastErrorDetail: string | null = null;

function loadInitialConfig(): RuntimeSecretsConfig {
  const env: TransporeonEnvironment =
    process.env.TRANSPOREON_ENV === 'production' ? 'production' : 'test';
  const hasEnvCreds = Boolean(
    (process.env.TRANSPOREON_CARRIER_CLIENT_ID && process.env.TRANSPOREON_CARRIER_CLIENT_SECRET) ||
      (process.env.TRANSPOREON_CARRIER_USERNAME && process.env.TRANSPOREON_CARRIER_PASSWORD) ||
      (process.env.TRANSPOREON_RTV_CLIENT_ID && process.env.TRANSPOREON_RTV_CLIENT_SECRET)
  );
  const base: RuntimeSecretsConfig = {
    environment: env,
    carrierAuthMethod:
      process.env.TRANSPOREON_CARRIER_AUTH_METHOD === 'http_basic'
        ? 'http_basic'
        : 'oauth2_client_credentials',
    visibilityAuthMethod:
      process.env.TRANSPOREON_RTV_AUTH_METHOD === 'http_basic'
        ? 'http_basic'
        : 'oauth2_client_credentials',
    oauthTokenUrl: process.env.TRANSPOREON_OAUTH_TOKEN_URL || ENV_URLS[env].defaultOAuthTokenUrl,
    carrierClientId: process.env.TRANSPOREON_CARRIER_CLIENT_ID || '',
    carrierClientSecret: process.env.TRANSPOREON_CARRIER_CLIENT_SECRET || '',
    carrierUsername: process.env.TRANSPOREON_CARRIER_USERNAME || '',
    carrierPassword: process.env.TRANSPOREON_CARRIER_PASSWORD || '',
    rtvClientId: process.env.TRANSPOREON_RTV_CLIENT_ID || '',
    rtvClientSecret: process.env.TRANSPOREON_RTV_CLIENT_SECRET || '',
    webhookSecret: process.env.TRANSPOREON_WEBHOOK_SECRET || '',
    autoSyncIntervalSec: 0,
    demoMode: !hasEnvCreds,
  };

  try {
    if (fs.existsSync(SECRETS_FILE)) {
      const saved = JSON.parse(fs.readFileSync(SECRETS_FILE, 'utf-8')) as Partial<RuntimeSecretsConfig>;
      return {
        ...base,
        ...saved,
        // Never fall back to blank if env provides value and saved is empty
        carrierClientId: saved.carrierClientId || base.carrierClientId,
        carrierClientSecret: saved.carrierClientSecret || base.carrierClientSecret,
        carrierUsername: saved.carrierUsername || base.carrierUsername,
        carrierPassword: saved.carrierPassword || base.carrierPassword,
        rtvClientId: saved.rtvClientId || base.rtvClientId,
        rtvClientSecret: saved.rtvClientSecret || base.rtvClientSecret,
        webhookSecret: saved.webhookSecret || base.webhookSecret,
      };
    }
  } catch {
    // Use env defaults cleanly
  }
  return base;
}

function persistRuntimeConfig(cfg: RuntimeSecretsConfig) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${SECRETS_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), { encoding: 'utf-8', mode: 0o600 });
    fs.renameSync(tmp, SECRETS_FILE);
  } catch {
    // Keep configuration active in memory if disk write is unavailable
  }
}

function maskString(val: string): string {
  if (!val) return '';
  if (val.length <= 4) return '••••';
  return `${val.slice(0, 3)}••••${val.slice(-3)}`;
}

function validateTransporeonUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS Transporeon endpoints are permitted.');
  }
  const host = parsed.hostname;
  if (
    !ALLOWED_TRANSPOREON_HOSTS.has(host) &&
    !host.endsWith('.transporeon.com') &&
    !host.endsWith('.sixfold.com')
  ) {
    throw new Error(`Disallowed host ${host}. Must be an official *.transporeon.com or *.sixfold.com host.`);
  }
  return parsed.toString();
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503;
}

function formatHttpError(status: number, bodyText: string): string {
  const snippet = bodyText.slice(0, 260).trim();
  const labels: Record<number, string> = {
    400: '400 Bad Request — Payload or mandatory parameter validation failed',
    401: '401 Unauthorized — Invalid credentials or expired OAuth2 token',
    403: '403 Forbidden — Missing Transporeon API subscription or tenant permission',
    404: '404 Not Found — Transport identifier or resource not found in Transporeon',
    408: '408 Request Timeout — Transporeon API did not respond within timeout window',
    429: '429 Too Many Requests — Transporeon API rate limit exceeded',
    500: '500 Internal Server Error — Transporeon upstream error',
    502: '502 Bad Gateway — Upstream Transporeon gateway error',
    503: '503 Service Unavailable — Transporeon service temporarily unavailable',
  };
  const prefix = labels[status] || `HTTP ${status}`;
  return snippet ? `${prefix}: ${snippet}` : prefix;
}

export function getPublicTransporeonConfig(appBaseUrl: string): TransporeonPublicConfig {
  const urls = ENV_URLS[runtimeConfig.environment];
  const activeToken = carrierTokenCache || rtvTokenCache;
  const now = Date.now();
  const accessTokenStatus: TransporeonPublicConfig['accessTokenStatus'] = !activeToken
    ? 'Not Acquired'
    : activeToken.expiresAtMs > now
      ? 'Active'
      : 'Expired';

  const carrierConfigured =
    runtimeConfig.carrierAuthMethod === 'http_basic'
      ? Boolean(runtimeConfig.carrierUsername && runtimeConfig.carrierPassword)
      : Boolean(runtimeConfig.carrierClientId && runtimeConfig.carrierClientSecret);

  const rtvConfigured = Boolean(
    (runtimeConfig.rtvClientId || runtimeConfig.carrierClientId) &&
      (runtimeConfig.rtvClientSecret || runtimeConfig.carrierClientSecret)
  );

  return {
    environment: runtimeConfig.environment,
    carrierBaseUrl: urls.carrierBaseUrl,
    visibilityBaseUrl: urls.visibilityBaseUrl,
    carrierAuthMethod: runtimeConfig.carrierAuthMethod,
    visibilityAuthMethod: runtimeConfig.visibilityAuthMethod,
    oauthTokenUrl: runtimeConfig.oauthTokenUrl || urls.defaultOAuthTokenUrl,
    carrierClientIdMasked:
      runtimeConfig.carrierAuthMethod === 'http_basic'
        ? maskString(runtimeConfig.carrierUsername)
        : maskString(runtimeConfig.carrierClientId),
    rtvClientIdMasked: maskString(runtimeConfig.rtvClientId || runtimeConfig.carrierClientId),
    carrierCredentialsConfigured: carrierConfigured,
    rtvCredentialsConfigured: rtvConfigured,
    accessTokenStatus,
    tokenMaskedPreview: activeToken ? maskString(activeToken.accessToken) : 'Not acquired',
    tokenExpiry: activeToken ? new Date(activeToken.expiresAtMs).toISOString() : null,
    connectionStatus: runtimeConfig.demoMode && connectionStatus === 'Disconnected' ? 'Auth Required' : connectionStatus,
    lastSuccessfulSync,
    lastFailedRequest,
    lastErrorDetail,
    autoSyncIntervalSec: runtimeConfig.autoSyncIntervalSec,
    demoMode: runtimeConfig.demoMode,
    webhookEndpointUrl: `${appBaseUrl.replace(/\/$/, '')}/api/transporeon/webhook`,
  };
}

export function updateTransporeonConfig(input: {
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
}) {
  const nextEnv: TransporeonEnvironment =
    input.environment === 'production' || input.environment === 'test'
      ? input.environment
      : runtimeConfig.environment;

  const envChanged = nextEnv !== runtimeConfig.environment;
  let nextOAuthUrl = input.oauthTokenUrl?.trim() || runtimeConfig.oauthTokenUrl;
  if (envChanged && (!input.oauthTokenUrl || input.oauthTokenUrl === ENV_URLS[runtimeConfig.environment].defaultOAuthTokenUrl)) {
    nextOAuthUrl = ENV_URLS[nextEnv].defaultOAuthTokenUrl;
  }
  validateTransporeonUrl(nextOAuthUrl);

  runtimeConfig = {
    ...runtimeConfig,
    environment: nextEnv,
    carrierAuthMethod: input.carrierAuthMethod ?? runtimeConfig.carrierAuthMethod,
    visibilityAuthMethod: input.visibilityAuthMethod ?? runtimeConfig.visibilityAuthMethod,
    oauthTokenUrl: nextOAuthUrl,
    carrierClientId: input.carrierClientId?.trim() ? input.carrierClientId.trim() : runtimeConfig.carrierClientId,
    carrierClientSecret: input.carrierClientSecret?.trim()
      ? input.carrierClientSecret.trim()
      : runtimeConfig.carrierClientSecret,
    carrierUsername: input.carrierUsername?.trim() ? input.carrierUsername.trim() : runtimeConfig.carrierUsername,
    carrierPassword: input.carrierPassword?.trim() ? input.carrierPassword.trim() : runtimeConfig.carrierPassword,
    rtvClientId: input.rtvClientId?.trim() ? input.rtvClientId.trim() : runtimeConfig.rtvClientId,
    rtvClientSecret: input.rtvClientSecret?.trim() ? input.rtvClientSecret.trim() : runtimeConfig.rtvClientSecret,
    webhookSecret: input.webhookSecret?.trim() ? input.webhookSecret.trim() : runtimeConfig.webhookSecret,
    autoSyncIntervalSec:
      typeof input.autoSyncIntervalSec === 'number'
        ? Math.max(0, input.autoSyncIntervalSec)
        : runtimeConfig.autoSyncIntervalSec,
    demoMode: typeof input.demoMode === 'boolean' ? input.demoMode : runtimeConfig.demoMode,
  };

  if (envChanged || input.carrierClientSecret || input.rtvClientSecret || input.carrierClientId || input.rtvClientId) {
    carrierTokenCache = null;
    rtvTokenCache = null;
  }

  persistRuntimeConfig(runtimeConfig);
}

async function acquireOAuthToken(scopeType: 'carrier' | 'rtv'): Promise<{ token: string; expiresAtMs: number }> {
  const clientId =
    scopeType === 'rtv'
      ? runtimeConfig.rtvClientId || runtimeConfig.carrierClientId
      : runtimeConfig.carrierClientId;
  const clientSecret =
    scopeType === 'rtv'
      ? runtimeConfig.rtvClientSecret || runtimeConfig.carrierClientSecret
      : runtimeConfig.carrierClientSecret;

  if (!clientId || !clientSecret) {
    throw new Error(
      `Missing ${scopeType.toUpperCase()} OAuth 2.0 Client ID / Client Secret. Configure credentials in Integration Settings or server environment variables.`
    );
  }

  const cached = scopeType === 'rtv' ? rtvTokenCache : carrierTokenCache;
  if (cached && cached.expiresAtMs > Date.now() + 30_000) {
    return { token: cached.accessToken, expiresAtMs: cached.expiresAtMs };
  }

  const tokenUrl = validateTransporeonUrl(
    runtimeConfig.oauthTokenUrl || ENV_URLS[runtimeConfig.environment].defaultOAuthTokenUrl
  );

  const form = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
  });

  const resp = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: form.toString(),
    signal: AbortSignal.timeout(12000),
  });

  const rawText = await resp.text();
  if (!resp.ok) {
    throw new Error(formatHttpError(resp.status, rawText));
  }

  let parsed: { access_token?: string; expires_in?: number };
  try {
    parsed = JSON.parse(rawText) as { access_token?: string; expires_in?: number };
  } catch {
    throw new Error('OAuth 2.0 token endpoint returned non-JSON response.');
  }

  if (!parsed.access_token) {
    throw new Error('OAuth 2.0 token response did not contain access_token.');
  }

  const expiresInSec = Number(parsed.expires_in) || 3600;
  const expiresAtMs = Date.now() + expiresInSec * 1000;
  const entry: TokenEntry = { accessToken: parsed.access_token, expiresAtMs };

  if (scopeType === 'rtv') rtvTokenCache = entry;
  else carrierTokenCache = entry;

  return { token: entry.accessToken, expiresAtMs };
}

async function buildAuthHeader(apiGroup: 'carrier' | 'rtv'): Promise<string> {
  const method =
    apiGroup === 'carrier' ? runtimeConfig.carrierAuthMethod : runtimeConfig.visibilityAuthMethod;
  if (method === 'http_basic') {
    const user =
      apiGroup === 'carrier'
        ? runtimeConfig.carrierUsername || runtimeConfig.carrierClientId
        : runtimeConfig.rtvClientId;
    const pass =
      apiGroup === 'carrier'
        ? runtimeConfig.carrierPassword || runtimeConfig.carrierClientSecret
        : runtimeConfig.rtvClientSecret;
    if (!user || !pass) {
      throw new Error(`Missing HTTP Basic username/password for ${apiGroup.toUpperCase()} API.`);
    }
    return `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
  }
  const { token } = await acquireOAuthToken(apiGroup);
  return `Bearer ${token}`;
}

async function callLiveTransporeonApi(opts: {
  apiGroup: 'carrier' | 'rtv';
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: Record<string, unknown>;
  query?: Record<string, string | undefined>;
  transactionRef?: string;
  retryAction?: TransporeonApiLog['retryAction'];
}): Promise<{ ok: boolean; status: number; data: unknown; rawText: string; log: TransporeonApiLog }> {
  const urls = ENV_URLS[runtimeConfig.environment];
  const base = opts.apiGroup === 'carrier' ? urls.carrierBaseUrl : urls.visibilityBaseUrl;
  const url = new URL(`${base}${opts.path}`);
  if (opts.query) {
    Object.entries(opts.query).forEach(([k, v]) => {
      if (v) url.searchParams.set(k, v);
    });
  }
  const safeUrl = validateTransporeonUrl(url.toString());
  const requestTime = new Date().toISOString();
  const requestId = `TP-REQ-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;

  let authHeader = '';
  try {
    authHeader = await buildAuthHeader(opts.apiGroup);
  } catch (err) {
    const responseTime = new Date().toISOString();
    const message = err instanceof Error ? err.message : 'Authentication failed';
    connectionStatus = 'Auth Required';
    lastFailedRequest = responseTime;
    lastErrorDetail = message;
    const log: TransporeonApiLog = {
      requestId,
      endpoint: `${opts.apiGroup === 'carrier' ? 'Carrier' : 'RTV'} ${opts.path}`,
      method: opts.method,
      requestTime,
      responseTime,
      httpStatusCode: 401,
      responseMessage: message,
      transactionRef: opts.transactionRef,
      success: false,
      retryable: false,
      retriedCount: 0,
      sourceMode: 'live',
      payloadSummary: opts.body ? JSON.stringify(opts.body).slice(0, 180) : undefined,
      retryAction: opts.retryAction,
    };
    return { ok: false, status: 401, data: null, rawText: message, log };
  }

  let attempts = 0;
  let lastStatus = 500;
  let lastText = '';
  let retriedToken = false;

  while (attempts < 3) {
    attempts += 1;
    try {
      const resp = await fetch(safeUrl, {
        method: opts.method,
        headers: {
          Authorization: authHeader,
          Accept: 'application/json',
          ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(12000),
      });

      lastStatus = resp.status;
      lastText = await resp.text();

      // Refresh OAuth token once on 401
      if (
        resp.status === 401 &&
        !retriedToken &&
        (opts.apiGroup === 'carrier' ? runtimeConfig.carrierAuthMethod : runtimeConfig.visibilityAuthMethod) ===
          'oauth2_client_credentials'
      ) {
        retriedToken = true;
        if (opts.apiGroup === 'rtv') rtvTokenCache = null;
        else carrierTokenCache = null;
        try {
          authHeader = await buildAuthHeader(opts.apiGroup);
          continue;
        } catch {
          break;
        }
      }

      if (resp.ok) {
        const responseTime = new Date().toISOString();
        connectionStatus = 'Connected';
        lastSuccessfulSync = responseTime;
        lastErrorDetail = null;
        let parsed: unknown = null;
        try {
          parsed = lastText ? JSON.parse(lastText) : {};
        } catch {
          parsed = { raw: lastText };
        }
        const log: TransporeonApiLog = {
          requestId,
          endpoint: `${opts.apiGroup === 'carrier' ? 'Carrier' : 'RTV'} ${opts.path}`,
          method: opts.method,
          requestTime,
          responseTime,
          httpStatusCode: resp.status,
          responseMessage: `OK (${resp.status})`,
          transactionRef: opts.transactionRef,
          success: true,
          retryable: false,
          retriedCount: attempts - 1,
          sourceMode: 'live',
          payloadSummary: opts.body ? JSON.stringify(opts.body).slice(0, 180) : undefined,
        };
        return { ok: true, status: resp.status, data: parsed, rawText: lastText, log };
      }

      if (isRetryableStatus(resp.status) && attempts < 3) {
        const delayMs = resp.status === 429 ? 1000 * attempts : 500 * attempts;
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      break;
    } catch (err) {
      const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      lastStatus = isTimeout ? 408 : 503;
      lastText = err instanceof Error ? err.message : 'Network error calling Transporeon';
      if (attempts < 3) {
        await new Promise((r) => setTimeout(r, 500 * attempts));
        continue;
      }
      break;
    }
  }

  const responseTime = new Date().toISOString();
  const formattedMsg = formatHttpError(lastStatus, lastText);
  connectionStatus = lastStatus === 401 || lastStatus === 403 ? 'Auth Required' : 'Error';
  lastFailedRequest = responseTime;
  lastErrorDetail = formattedMsg;

  const log: TransporeonApiLog = {
    requestId,
    endpoint: `${opts.apiGroup === 'carrier' ? 'Carrier' : 'RTV'} ${opts.path}`,
    method: opts.method,
    requestTime,
    responseTime,
    httpStatusCode: lastStatus,
    responseMessage: formattedMsg,
    transactionRef: opts.transactionRef,
    success: false,
    retryable: isRetryableStatus(lastStatus),
    retriedCount: attempts - 1,
    sourceMode: 'live',
    payloadSummary: opts.body ? JSON.stringify(opts.body).slice(0, 180) : undefined,
    retryAction: opts.retryAction,
  };

  return { ok: false, status: lastStatus, data: null, rawText: lastText, log };
}

function appendApiLog(state: ERPState, log: TransporeonApiLog) {
  state.transporeonApiLogs = [log, ...(state.transporeonApiLogs || [])].slice(0, 200);
}

function appendSyncRecord(state: ERPState, rec: TransporeonSyncRecord) {
  state.transporeonSyncHistory = [rec, ...(state.transporeonSyncHistory || [])].slice(0, 100);
}

export function mapRawTransportToModel(
  raw: Record<string, unknown>,
  existing?: TransporeonTransportOrder,
  sourceMode: 'live' | 'demo' = 'live'
): TransporeonTransportOrder {
  const str = (keys: string[], fallback = ''): string => {
    for (const k of keys) {
      const v = raw[k];
      if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
    }
    return fallback;
  };
  const num = (keys: string[], fallback = 0): number => {
    for (const k of keys) {
      const v = raw[k];
      if (v !== undefined && v !== null && !Number.isNaN(Number(v))) return Number(v);
    }
    return fallback;
  };

  const transportId = str(['transport_id', 'transportId', 'id', 'platform_transport_number'], existing?.transportId || `TP-${Date.now()}`);
  const statusStr = str(['transport_status', 'status', 'state'], existing?.transportStatus || 'OPEN');
  const lower = statusStr.toLowerCase();

  let acceptanceStatus: TransporeonTransportOrder['acceptanceStatus'] = existing?.acceptanceStatus || 'Pending Offer';
  if (lower.includes('accept') || lower.includes('assign') || lower.includes('transit') || lower.includes('deliver')) {
    acceptanceStatus = 'Accepted';
  } else if (lower.includes('declin') || lower.includes('reject')) {
    acceptanceStatus = 'Declined';
  }

  let milestoneStage: TransporeonMilestoneStage = existing?.milestoneStage || 'Transport Created';
  if (lower.includes('deliver')) milestoneStage = 'Delivered';
  else if (lower.includes('near')) milestoneStage = 'Near Destination';
  else if (lower.includes('transit')) milestoneStage = 'In Transit';
  else if (lower.includes('pick')) milestoneStage = 'Picked Up';
  else if (existing?.allocationStatus === 'Allocated') milestoneStage = 'Vehicle Allocated';
  else if (existing?.linkedSapShipmentId) milestoneStage = 'Vehicle Assigned';
  else if (acceptanceStatus === 'Accepted') milestoneStage = 'Transport Accepted';

  const nowIso = new Date().toISOString();

  return {
    transportId,
    transportReference: str(['transport_reference', 'transportReference', 'shipper_transport_number', 'reference'], existing?.transportReference || transportId),
    shipper: str(['shipper', 'shipper_name', 'shipperName'], existing?.shipper || 'Global Industrial Manufacturing Ltd. (GIM001)'),
    carrier: str(['carrier', 'carrier_name', 'carrierName'], existing?.carrier || 'Assigned Carrier'),
    pickupLocation: str(['pickup_location', 'pickupLocation', 'loading_location', 'origin'], existing?.pickupLocation || 'Pune Plant 1000'),
    deliveryLocation: str(['delivery_location', 'deliveryLocation', 'unloading_location', 'destination'], existing?.deliveryLocation || 'Customer Site'),
    pickupDate: str(['pickup_date', 'pickupDate', 'loading_date'], existing?.pickupDate || '2026-12-02'),
    deliveryDate: str(['delivery_date', 'deliveryDate', 'unloading_date'], existing?.deliveryDate || '2026-12-04'),
    materialDescription: str(['material_description', 'cargo_description', 'description'], existing?.materialDescription || 'Industrial Equipment Cargo'),
    cargoQuantity: num(['cargo_quantity', 'quantity'], existing?.cargoQuantity || 10),
    cargoUnit: str(['cargo_unit', 'unit'], existing?.cargoUnit || 'EA'),
    weightKg: num(['weight', 'weight_kg', 'gross_weight'], existing?.weightKg || 4500),
    volumeCbm: num(['volume', 'volume_cbm'], existing?.volumeCbm || 18),
    transportMode: str(['transport_mode', 'mode'], existing?.transportMode || 'FTL Road'),
    vehicleRequirements: str(['vehicle_requirements', 'vehicleRequirements', 'equipment_type'], existing?.vehicleRequirements || '32ft MXL / 20ft Container'),
    freightInformation: str(['freight_information', 'freightInformation', 'incoterms'], existing?.freightInformation || 'Prepaid · GST Included'),
    freightCost: num(['freight_cost', 'price', 'amount'], existing?.freightCost || 0),
    currency: str(['currency'], existing?.currency || 'INR'),
    transportStatus: statusStr,
    acceptanceStatus,
    rejectionReasonQualifier: existing?.rejectionReasonQualifier,
    rejectionReasonComment: existing?.rejectionReasonComment,
    apiResponseReference: existing?.apiResponseReference,
    transactionTimestamp: existing?.transactionTimestamp,
    linkedSapShipmentId: existing?.linkedSapShipmentId,
    internalLogisticsRef: existing?.internalLogisticsRef,
    assignmentStatus: existing?.assignmentStatus || (acceptanceStatus === 'Accepted' ? 'Assigned' : 'Unassigned'),
    allocatedVehicleNumber: existing?.allocatedVehicleNumber,
    allocatedRegistrationNumber: existing?.allocatedRegistrationNumber,
    allocatedDriverName: existing?.allocatedDriverName,
    allocationStatus: existing?.allocationStatus || 'Not Allocated',
    currentLocation: str(['current_location', 'currentLocation'], existing?.currentLocation || ''),
    latitude: raw.latitude !== undefined ? Number(raw.latitude) : existing?.latitude,
    longitude: raw.longitude !== undefined ? Number(raw.longitude) : existing?.longitude,
    eta: str(['eta', 'estimated_arrival'], existing?.eta || ''),
    lastTrackingUpdate: str(['tracking_timestamp', 'lastTrackingUpdate'], existing?.lastTrackingUpdate || ''),
    milestoneStage,
    trackingHistory: existing?.trackingHistory || [],
    sourceMode,
    lastSyncedAt: nowIso,
    rawPayload: raw,
  };
}

function buildDemoTransportOffers(state: ERPState): TransporeonTransportOrder[] {
  const now = new Date().toISOString();
  const baseSamples: Partial<TransporeonTransportOrder>[] = [
    {
      transportId: 'TP-90418201',
      transportReference: 'NTO-GIM-4401',
      shipper: 'Global Industrial Manufacturing Ltd. (GIM001)',
      carrier: 'TCI Freight Logistics',
      pickupLocation: 'Pune Chakan Plant 1000, MH',
      deliveryLocation: 'Surat Hazira Industrial Park, GJ',
      pickupDate: '2026-12-02',
      deliveryDate: '2026-12-04',
      materialDescription: 'Centrifugal Process Pumps 15kW (MAT-3001)',
      cargoQuantity: 6,
      cargoUnit: 'EA',
      weightKg: 4200,
      volumeCbm: 16.5,
      transportMode: 'FTL Road',
      vehicleRequirements: '20ft Closed Container · Tail Lift',
      freightInformation: 'Contract Lane NH-48 · INR 14,800',
      freightCost: 14800,
      transportStatus: 'NTO_OFFERED',
      acceptanceStatus: 'Pending Offer',
      milestoneStage: 'Transport Created',
    },
    {
      transportId: 'TP-90418202',
      transportReference: 'NTO-GIM-4402',
      shipper: 'Global Industrial Manufacturing Ltd. (GIM001)',
      carrier: 'BlueDart Surface Express',
      pickupLocation: 'Mumbai Taloja DC 2000, MH',
      deliveryLocation: 'Bengaluru Peenya Phase II, KA',
      pickupDate: '2026-12-02',
      deliveryDate: '2026-12-05',
      materialDescription: 'Smart VFD Automation Panels 22kW (MAT-3005)',
      cargoQuantity: 4,
      cargoUnit: 'EA',
      weightKg: 2850,
      volumeCbm: 11.2,
      transportMode: 'FTL Road',
      vehicleRequirements: '20ft Container · Air Ride',
      freightInformation: 'Express SLA · INR 28,400',
      freightCost: 28400,
      transportStatus: 'NTO_OFFERED',
      acceptanceStatus: 'Pending Offer',
      milestoneStage: 'Transport Created',
    },
    {
      transportId: 'TP-90418203',
      transportReference: 'NTO-GIM-4403',
      shipper: 'Global Industrial Manufacturing Ltd. (GIM001)',
      carrier: 'Rivigo Relay Fleet',
      pickupLocation: 'Pune Chakan Plant 1000, MH',
      deliveryLocation: 'Chennai Sriperumbudur SIPCOT, TN',
      pickupDate: '2026-12-01',
      deliveryDate: '2026-12-03',
      materialDescription: 'Helical Inline Geared Motors 7.5kW (MAT-3003)',
      cargoQuantity: 8,
      cargoUnit: 'EA',
      weightKg: 6400,
      volumeCbm: 24.0,
      transportMode: 'Relay FTL',
      vehicleRequirements: '32ft MXL Truck',
      freightInformation: 'Golden Quad Express · INR 34,900',
      freightCost: 34900,
      transportStatus: 'IN_TRANSIT',
      acceptanceStatus: 'Accepted',
      linkedSapShipmentId: state.shipments[9]?.shipmentId || 'SHP-700010',
      assignmentStatus: 'In Execution',
      allocatedVehicleNumber: 'TRK-MH12-01',
      allocatedRegistrationNumber: 'MH-12-PQ-4410',
      allocatedDriverName: 'Santosh Shinde',
      allocationStatus: 'Allocated',
      currentLocation: 'Kolhapur NH-48 Toll Plaza, MH',
      latitude: 16.705,
      longitude: 74.2433,
      eta: '2026-12-03T14:30:00Z',
      lastTrackingUpdate: now,
      milestoneStage: 'In Transit',
      trackingHistory: [
        { timestamp: '2026-12-01T08:00:00Z', location: 'Pune Chakan Plant 1000', status: 'Picked Up', milestone: 'Picked Up', latitude: 18.7606, longitude: 73.8636, source: 'Demo' },
        { timestamp: now, location: 'Kolhapur NH-48 Toll Plaza, MH', status: 'In Transit', milestone: 'In Transit', latitude: 16.705, longitude: 74.2433, source: 'Demo' },
      ],
    },
    {
      transportId: 'TP-90418204',
      transportReference: 'NTO-GIM-4404',
      shipper: 'Global Industrial Manufacturing Ltd. (GIM001)',
      carrier: 'Gati-KWE Supply Chain',
      pickupLocation: 'Mumbai Taloja DC 2000, MH',
      deliveryLocation: 'Ahmedabad Naroda GIDC, GJ',
      pickupDate: '2026-12-01',
      deliveryDate: '2026-12-03',
      materialDescription: 'Heavy Cast Iron Impeller Assemblies (MAT-1004)',
      cargoQuantity: 18,
      cargoUnit: 'EA',
      weightKg: 9100,
      volumeCbm: 22.0,
      transportMode: 'FTL Road',
      vehicleRequirements: 'Flatbed Trailer · Tarpaulin',
      freightInformation: 'NE-1 Corridor · INR 17,600',
      freightCost: 17600,
      transportStatus: 'DELAYED',
      acceptanceStatus: 'Accepted',
      linkedSapShipmentId: state.shipments[8]?.shipmentId || 'SHP-700009',
      assignmentStatus: 'In Execution',
      allocatedVehicleNumber: 'TRK-MH12-02',
      allocatedRegistrationNumber: 'MH-12-RS-7812',
      allocatedDriverName: 'Mahesh Kale',
      allocationStatus: 'Allocated',
      currentLocation: 'Vapi Border Checkpost, GJ (Congestion +4h)',
      latitude: 20.3893,
      longitude: 72.9106,
      eta: '2026-12-03T21:15:00Z',
      lastTrackingUpdate: now,
      milestoneStage: 'In Transit',
      trackingHistory: [
        { timestamp: '2026-12-01T09:30:00Z', location: 'Mumbai Taloja DC 2000', status: 'Picked Up', milestone: 'Picked Up', latitude: 19.076, longitude: 73.112, source: 'Demo' },
        { timestamp: now, location: 'Vapi Border Checkpost, GJ', status: 'Delayed', milestone: 'In Transit', latitude: 20.3893, longitude: 72.9106, source: 'Demo' },
      ],
    },
    {
      transportId: 'TP-90418205',
      transportReference: 'NTO-GIM-4405',
      shipper: 'Global Industrial Manufacturing Ltd. (GIM001)',
      carrier: 'TCI Freight Logistics',
      pickupLocation: 'Chennai Assembly Plant 3000, TN',
      deliveryLocation: 'Hyderabad Zaheerabad Industrial Area, TS',
      pickupDate: '2026-11-29',
      deliveryDate: '2026-12-01',
      materialDescription: 'Hydraulic Valve Manifold Blocks (MAT-3004)',
      cargoQuantity: 10,
      cargoUnit: 'EA',
      weightKg: 3600,
      volumeCbm: 12.0,
      transportMode: 'FTL Road',
      vehicleRequirements: '14ft LCV',
      freightInformation: 'Deccan Highway · INR 16,200',
      freightCost: 16200,
      transportStatus: 'DELIVERED',
      acceptanceStatus: 'Accepted',
      linkedSapShipmentId: state.shipments[0]?.shipmentId || 'SHP-700001',
      assignmentStatus: 'Completed',
      allocatedVehicleNumber: 'TRK-KA01-05',
      allocatedRegistrationNumber: 'KA-01-EF-5512',
      allocatedDriverName: 'Manjunath K',
      allocationStatus: 'Allocated',
      currentLocation: 'Hyderabad Zaheerabad Receiving Dock',
      latitude: 17.6813,
      longitude: 77.6074,
      eta: '2026-12-01T16:00:00Z',
      lastTrackingUpdate: now,
      milestoneStage: 'Delivered',
      trackingHistory: [
        { timestamp: '2026-11-29T07:45:00Z', location: 'Chennai Plant 3000', status: 'Picked Up', milestone: 'Picked Up', source: 'Demo' },
        { timestamp: '2026-12-01T15:50:00Z', location: 'Hyderabad Zaheerabad Receiving Dock', status: 'Delivered', milestone: 'Delivered', latitude: 17.6813, longitude: 77.6074, source: 'Demo' },
      ],
    },
  ];

  return baseSamples.map((s) => ({
    transportId: s.transportId!,
    transportReference: s.transportReference!,
    shipper: s.shipper!,
    carrier: s.carrier!,
    pickupLocation: s.pickupLocation!,
    deliveryLocation: s.deliveryLocation!,
    pickupDate: s.pickupDate!,
    deliveryDate: s.deliveryDate!,
    materialDescription: s.materialDescription!,
    cargoQuantity: s.cargoQuantity!,
    cargoUnit: s.cargoUnit!,
    weightKg: s.weightKg!,
    volumeCbm: s.volumeCbm!,
    transportMode: s.transportMode!,
    vehicleRequirements: s.vehicleRequirements!,
    freightInformation: s.freightInformation!,
    freightCost: s.freightCost!,
    currency: 'INR',
    transportStatus: s.transportStatus!,
    acceptanceStatus: s.acceptanceStatus!,
    linkedSapShipmentId: s.linkedSapShipmentId,
    internalLogisticsRef: s.linkedSapShipmentId ? `LOG-${s.linkedSapShipmentId}` : undefined,
    assignmentStatus: s.assignmentStatus || 'Unassigned',
    allocatedVehicleNumber: s.allocatedVehicleNumber,
    allocatedRegistrationNumber: s.allocatedRegistrationNumber,
    allocatedDriverName: s.allocatedDriverName,
    allocationStatus: s.allocationStatus || 'Not Allocated',
    currentLocation: s.currentLocation,
    latitude: s.latitude,
    longitude: s.longitude,
    eta: s.eta,
    lastTrackingUpdate: s.lastTrackingUpdate,
    milestoneStage: s.milestoneStage!,
    trackingHistory: s.trackingHistory || [],
    sourceMode: 'demo',
    lastSyncedAt: now,
  }));
}

export function propagateTransportToSapShipment(state: ERPState, tp: TransporeonTransportOrder) {
  if (!tp.linkedSapShipmentId) return;
  const statusMap: Record<TransporeonMilestoneStage, ShipmentStatus> = {
    'Transport Created': 'Created',
    'Transport Accepted': 'Planned',
    'Vehicle Assigned': 'Vehicle Assigned',
    'Vehicle Allocated': 'Vehicle Assigned',
    'Picked Up': 'Picked Up',
    'In Transit': tp.transportStatus.toLowerCase().includes('delay') ? 'Delayed' : 'In Transit',
    'Near Destination': 'Out for Delivery',
    Delivered: 'Delivered',
  };

  state.shipments = state.shipments.map((sh) => {
    if (sh.shipmentId !== tp.linkedSapShipmentId) return sh;
    return {
      ...sh,
      transporeonTransportId: tp.transportId,
      transporeonAssignmentStatus: tp.assignmentStatus,
      transporeonEta: tp.eta || sh.transporeonEta,
      transporeonLastTrackingUpdate: tp.lastTrackingUpdate || sh.transporeonLastTrackingUpdate,
      transporeonLatitude: tp.latitude ?? sh.transporeonLatitude,
      transporeonLongitude: tp.longitude ?? sh.transporeonLongitude,
      vehicleNumber: tp.allocatedVehicleNumber || sh.vehicleNumber,
      driverName: tp.allocatedDriverName || sh.driverName,
      currentCheckpoint: tp.currentLocation || sh.currentCheckpoint,
      status: statusMap[tp.milestoneStage] || sh.status,
      actualDeliveryDate: tp.milestoneStage === 'Delivered' ? '2026-12-02' : sh.actualDeliveryDate,
      trackingHistory: tp.trackingHistory.length > 0 ? tp.trackingHistory : sh.trackingHistory,
    };
  });

  if (tp.allocatedVehicleNumber) {
    state.vehicles = state.vehicles.map((v) =>
      v.vehicleNumber === tp.allocatedVehicleNumber
        ? {
            ...v,
            allocatedTransporeonId: tp.allocationStatus === 'Allocated' ? tp.transportId : undefined,
            status:
              tp.allocationStatus === 'Allocated'
                ? tp.milestoneStage === 'In Transit' || tp.milestoneStage === 'Picked Up'
                  ? 'In Transit'
                  : 'Assigned'
                : 'Available',
          }
        : v
    );
  }
}

export function ensureDemoSandboxPopulated(state: ERPState): boolean {
  if (!runtimeConfig.demoMode || state.transporeonTransports.length > 0) {
    return false;
  }
  const now = new Date().toISOString();
  const demos = buildDemoTransportOffers(state);
  state.transporeonTransports = demos;
  demos.forEach((tp) => propagateTransportToSapShipment(state, tp));

  const initialAllocations: TransporeonAllocationRecord[] = demos
    .filter((d) => d.allocationStatus === 'Allocated' && d.allocatedVehicleNumber)
    .map((d, idx) => ({
      id: `ALLOC-DEMO-${100 + idx}`,
      transportId: d.transportId,
      identifierType: 'transport_id',
      identifierValue: d.transportId,
      vehicleNumber: d.allocatedVehicleNumber!,
      registrationNumber: d.allocatedRegistrationNumber || '',
      driverName: d.allocatedDriverName || '',
      action: 'ALLOCATE',
      status: 'Success',
      apiResponseRef: `DEMO-ALLOC-${100 + idx}`,
      timestamp: now,
      sourceMode: 'demo',
      notes: 'Initial Demo Sandbox vehicle allocation',
    }));

  if (state.transporeonAllocations.length === 0) {
    state.transporeonAllocations = initialAllocations;
  }

  if (state.transporeonSyncHistory.length === 0) {
    state.transporeonSyncHistory = [
      {
        syncId: 'SYNC-DEMO-INIT',
        mode: 'ALL_TRANSPORTS',
        endpoint: '/v1/transport (Demo Mode)',
        requestTimestamp: now,
        responseTimestamp: now,
        httpStatusCode: 200,
        status: 'Success',
        recordsReceived: demos.length,
        recordsUpdated: demos.length,
        recordsFailed: 0,
        sourceMode: 'demo',
      },
    ];
  }

  if (state.transporeonApiLogs.length === 0) {
    state.transporeonApiLogs = [
      {
        requestId: 'TP-DEMO-INIT',
        endpoint: 'DEMO Carrier GET /v1/transport',
        method: 'GET',
        requestTime: now,
        responseTime: now,
        httpStatusCode: 200,
        responseMessage: `DEMO MODE: Initialized ${demos.length} sample transports (no live Transporeon credentials configured)`,
        transactionRef: 'DEMO-INIT',
        success: true,
        retryable: false,
        retriedCount: 0,
        sourceMode: 'demo',
      },
    ];
  }

  lastSuccessfulSync = now;
  return true;
}

export async function testTransporeonConnection(state: ERPState, appBaseUrl: string) {
  const now = new Date().toISOString();
  if (runtimeConfig.demoMode) {
    const log: TransporeonApiLog = {
      requestId: `TP-DEMO-${Date.now().toString().slice(-6)}`,
      endpoint: 'DEMO Carrier /v1/transport?limit=1',
      method: 'GET',
      requestTime: now,
      responseTime: now,
      httpStatusCode: 200,
      responseMessage: 'DEMO MODE: Simulated sandbox handshake succeeded (not a live Transporeon API call)',
      transactionRef: 'DEMO-CONN-OK',
      success: true,
      retryable: false,
      retriedCount: 0,
      sourceMode: 'demo',
    };
    appendApiLog(state, log);
    return {
      ok: true,
      status: 200,
      mode: 'demo' as const,
      message: 'Demo Testing Mode handshake passed. Disable Demo Mode and enter real Transporeon credentials to test live API.',
      config: getPublicTransporeonConfig(appBaseUrl),
      log,
    };
  }

  const probe = await callLiveTransporeonApi({
    apiGroup: 'carrier',
    path: '/v1/transport',
    method: 'GET',
    query: { limit: '1' },
    transactionRef: 'CONN-TEST',
    retryAction: { operation: 'TEST_CONNECTION', body: {} },
  });
  appendApiLog(state, probe.log);

  return {
    ok: probe.ok,
    status: probe.status,
    mode: 'live' as const,
    message: probe.ok
      ? `Connected to Transporeon ${runtimeConfig.environment.toUpperCase()} environment successfully.`
      : probe.log.responseMessage,
    config: getPublicTransporeonConfig(appBaseUrl),
    log: probe.log,
  };
}

export async function fetchTransporeonTransports(
  state: ERPState,
  filters: {
    status?: string;
    pickup_location?: string;
    delivery_location?: string;
    pickup_date?: string;
    delivery_date?: string;
    transport_id?: string;
    mode?: 'ALL_TRANSPORTS' | 'ASSIGNED_TRANSPORTS' | 'SELECTED_TRANSPORT';
  }
) {
  const reqTs = new Date().toISOString();
  if (runtimeConfig.demoMode) {
    const demos = buildDemoTransportOffers(state);
    let updated = 0;
    const existingMap = new Map(state.transporeonTransports.map((t) => [t.transportId, t]));
    demos.forEach((d) => {
      const prev = existingMap.get(d.transportId);
      if (prev) {
        existingMap.set(d.transportId, { ...d, ...prev, lastSyncedAt: reqTs });
      } else {
        existingMap.set(d.transportId, d);
        updated += 1;
      }
    });
    state.transporeonTransports = Array.from(existingMap.values());
    state.transporeonTransports.forEach((tp) => propagateTransportToSapShipment(state, tp));

    const log: TransporeonApiLog = {
      requestId: `TP-DEMO-${Date.now().toString().slice(-6)}`,
      endpoint: 'DEMO Carrier GET /v1/transport',
      method: 'GET',
      requestTime: reqTs,
      responseTime: reqTs,
      httpStatusCode: 200,
      responseMessage: `DEMO MODE: Synchronized ${demos.length} sample transports`,
      success: true,
      retryable: false,
      retriedCount: 0,
      sourceMode: 'demo',
    };
    appendApiLog(state, log);
    appendSyncRecord(state, {
      syncId: `SYNC-${Date.now().toString().slice(-6)}`,
      mode: filters.mode || 'ALL_TRANSPORTS',
      endpoint: '/v1/transport (Demo Mode)',
      requestTimestamp: reqTs,
      responseTimestamp: reqTs,
      httpStatusCode: 200,
      status: 'Success',
      recordsReceived: demos.length,
      recordsUpdated: updated,
      recordsFailed: 0,
      sourceMode: 'demo',
    });
    return { ok: true, status: 200, records: state.transporeonTransports, log };
  }

  const query: Record<string, string | undefined> = {
    status: filters.status || (filters.mode === 'ASSIGNED_TRANSPORTS' ? 'ASSIGNED' : undefined),
    pickup_date: filters.pickup_date,
    delivery_date: filters.delivery_date,
    transport_id: filters.transport_id,
    page: '1',
    limit: '50',
  };

  const result = await callLiveTransporeonApi({
    apiGroup: 'carrier',
    path: '/v1/transport',
    method: 'GET',
    query,
    transactionRef: filters.transport_id || 'SYNC-ALL',
    retryAction: { operation: 'FETCH_TRANSPORTS', body: filters as Record<string, unknown> },
  });
  appendApiLog(state, result.log);

  if (!result.ok) {
    appendSyncRecord(state, {
      syncId: `SYNC-${Date.now().toString().slice(-6)}`,
      mode: filters.mode || 'ALL_TRANSPORTS',
      endpoint: '/v1/transport',
      requestTimestamp: reqTs,
      responseTimestamp: result.log.responseTime,
      httpStatusCode: result.status,
      status: 'Failed',
      recordsReceived: 0,
      recordsUpdated: 0,
      recordsFailed: 1,
      errorDescription: result.log.responseMessage,
      sourceMode: 'live',
    });
    return { ok: false, status: result.status, error: result.log.responseMessage, log: result.log };
  }

  // Extract array regardless of wrapper key (`transports`, `items`, `data`, or direct array)
  const payload = result.data as Record<string, unknown> | Record<string, unknown>[];
  const rawList: Record<string, unknown>[] = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as Record<string, unknown>)?.transports)
      ? ((payload as Record<string, unknown>).transports as Record<string, unknown>[])
      : Array.isArray((payload as Record<string, unknown>)?.items)
        ? ((payload as Record<string, unknown>).items as Record<string, unknown>[])
        : Array.isArray((payload as Record<string, unknown>)?.data)
          ? ((payload as Record<string, unknown>).data as Record<string, unknown>[])
          : [];

  const existingMap = new Map(state.transporeonTransports.map((t) => [t.transportId, t]));
  let updated = 0;
  let failed = 0;

  rawList.forEach((raw) => {
    try {
      const tempId = String(raw.transport_id || raw.transportId || raw.id || '');
      const mapped = mapRawTransportToModel(raw, tempId ? existingMap.get(tempId) : undefined, 'live');
      existingMap.set(mapped.transportId, mapped);
      propagateTransportToSapShipment(state, mapped);
      updated += 1;
    } catch {
      failed += 1;
    }
  });

  state.transporeonTransports = Array.from(existingMap.values());
  appendSyncRecord(state, {
    syncId: `SYNC-${Date.now().toString().slice(-6)}`,
    mode: filters.mode || 'ALL_TRANSPORTS',
    endpoint: '/v1/transport',
    requestTimestamp: reqTs,
    responseTimestamp: result.log.responseTime,
    httpStatusCode: result.status,
    status: failed > 0 ? 'Partial' : 'Success',
    recordsReceived: rawList.length,
    recordsUpdated: updated,
    recordsFailed: failed,
    sourceMode: 'live',
  });

  return { ok: true, status: result.status, records: state.transporeonTransports, log: result.log };
}

export async function respondToNtoTransport(
  state: ERPState,
  action: 'accept' | 'decline',
  input: {
    transport_id: string;
    scheduler_email?: string;
    reason_qualifier?: string;
    reason_comment?: string;
  }
) {
  const target = state.transporeonTransports.find((t) => t.transportId === input.transport_id);
  if (!target) {
    return { ok: false, status: 404, error: `Transport ${input.transport_id} not found in local repository.` };
  }
  if (action === 'accept' && target.acceptanceStatus === 'Accepted') {
    return { ok: false, status: 409, error: `Duplicate acceptance blocked: Transport ${input.transport_id} is already Accepted.` };
  }
  if (action === 'decline' && target.acceptanceStatus === 'Declined') {
    return { ok: false, status: 409, error: `Duplicate rejection blocked: Transport ${input.transport_id} is already Declined.` };
  }

  const endpointPath = action === 'accept' ? '/v1/nto/accept' : '/v1/nto/decline';
  const payload: Record<string, unknown> =
    action === 'accept'
      ? {
          transport_id: input.transport_id,
          ...(input.scheduler_email ? { scheduler_email: input.scheduler_email } : {}),
        }
      : {
          transport_id: input.transport_id,
          ...(input.scheduler_email ? { scheduler_email: input.scheduler_email } : {}),
          ...(input.reason_qualifier ? { reason_qualifier: input.reason_qualifier } : {}),
          ...(input.reason_comment ? { reason_comment: input.reason_comment } : {}),
        };

  const now = new Date().toISOString();

  if (runtimeConfig.demoMode) {
    const apiRef = `DEMO-NTO-${Date.now().toString().slice(-6)}`;
    state.transporeonTransports = state.transporeonTransports.map((t) =>
      t.transportId === input.transport_id
        ? {
            ...t,
            acceptanceStatus: action === 'accept' ? 'Accepted' : 'Declined',
            transportStatus: action === 'accept' ? 'ACCEPTED' : 'DECLINED',
            rejectionReasonQualifier: action === 'decline' ? input.reason_qualifier : undefined,
            rejectionReasonComment: action === 'decline' ? input.reason_comment : undefined,
            apiResponseReference: apiRef,
            transactionTimestamp: now,
            assignmentStatus: action === 'accept' ? 'Assigned' : 'Unassigned',
            milestoneStage: action === 'accept' ? 'Transport Accepted' : t.milestoneStage,
          }
        : t
    );
    const log: TransporeonApiLog = {
      requestId: `TP-DEMO-${Date.now().toString().slice(-6)}`,
      endpoint: `DEMO Carrier ${endpointPath}`,
      method: 'POST',
      requestTime: now,
      responseTime: now,
      httpStatusCode: 200,
      responseMessage: `DEMO MODE: ${action.toUpperCase()} recorded for ${input.transport_id}`,
      transactionRef: apiRef,
      success: true,
      retryable: false,
      retriedCount: 0,
      sourceMode: 'demo',
      payloadSummary: JSON.stringify(payload),
    };
    appendApiLog(state, log);
    return { ok: true, status: 200, transportId: input.transport_id, apiResponseReference: apiRef, log };
  }

  const result = await callLiveTransporeonApi({
    apiGroup: 'carrier',
    path: endpointPath,
    method: 'POST',
    body: payload,
    transactionRef: input.transport_id,
    retryAction: {
      operation: action === 'accept' ? 'ACCEPT_NTO' : 'DECLINE_NTO',
      body: input as Record<string, unknown>,
    },
  });
  appendApiLog(state, result.log);

  if (!result.ok) {
    // Retain previous transport status on failure!
    return { ok: false, status: result.status, error: result.log.responseMessage, log: result.log };
  }

  const apiRef =
    String((result.data as Record<string, unknown>)?.reference_id || (result.data as Record<string, unknown>)?.id || result.log.requestId);

  state.transporeonTransports = state.transporeonTransports.map((t) =>
    t.transportId === input.transport_id
      ? {
          ...t,
          acceptanceStatus: action === 'accept' ? 'Accepted' : 'Declined',
          transportStatus: action === 'accept' ? 'ACCEPTED' : 'DECLINED',
          rejectionReasonQualifier: action === 'decline' ? input.reason_qualifier : undefined,
          rejectionReasonComment: action === 'decline' ? input.reason_comment : undefined,
          apiResponseReference: apiRef,
          transactionTimestamp: result.log.responseTime,
          assignmentStatus: action === 'accept' ? 'Assigned' : 'Unassigned',
          milestoneStage: action === 'accept' ? 'Transport Accepted' : t.milestoneStage,
        }
      : t
  );

  return { ok: true, status: result.status, transportId: input.transport_id, apiResponseReference: apiRef, log: result.log };
}

export async function allocateVehicleToTransporeon(
  state: ERPState,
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
) {
  if (!input.identifier_type || !input.identifier_value) {
    return { ok: false, status: 400, error: 'identifier_type and identifier_value are mandatory.' };
  }
  if (action === 'allocate' && !input.registration_number.trim()) {
    return { ok: false, status: 400, error: 'Vehicle registration number (license_plate) is mandatory for allocation.' };
  }

  const encodedType = encodeURIComponent(input.identifier_type);
  const encodedVal = encodeURIComponent(input.identifier_value);
  const pathSuffix =
    action === 'deallocate'
      ? `/v1/transports/${encodedType}/${encodedVal}/deallocation`
      : `/v1/transports/${encodedType}/${encodedVal}/allocation`;
  const method: 'POST' | 'DELETE' = action === 'clear' ? 'DELETE' : 'POST';
  const now = new Date().toISOString();

  const body: Record<string, unknown> | undefined =
    action === 'allocate'
      ? {
          license_plate: input.registration_number,
          vehicle_number: input.vehicle_number,
          driver_name: input.driver_name,
          driver_phone: input.driver_phone,
          allocated_at: now,
        }
      : action === 'deallocate'
        ? {
            license_plate: input.registration_number,
            reason: input.reason || 'Deallocated from SAP TMS',
          }
        : undefined;

  let status = 200;
  let ok = true;
  let apiRef = `DEMO-ALLOC-${Date.now().toString().slice(-5)}`;
  let errorMsg = '';
  let log: TransporeonApiLog;

  if (runtimeConfig.demoMode) {
    log = {
      requestId: `TP-DEMO-${Date.now().toString().slice(-6)}`,
      endpoint: `DEMO RTV ${pathSuffix}`,
      method,
      requestTime: now,
      responseTime: now,
      httpStatusCode: 200,
      responseMessage: `DEMO MODE: Vehicle ${action.toUpperCase()} executed`,
      transactionRef: apiRef,
      success: true,
      retryable: false,
      retriedCount: 0,
      sourceMode: 'demo',
      payloadSummary: body ? JSON.stringify(body) : undefined,
    };
    appendApiLog(state, log);
  } else {
    const res = await callLiveTransporeonApi({
      apiGroup: 'rtv',
      path: pathSuffix,
      method,
      body,
      transactionRef: input.transport_id,
      retryAction: {
        operation: action === 'allocate' ? 'ALLOCATE_VEHICLE' : action === 'deallocate' ? 'DEALLOCATE_VEHICLE' : 'CLEAR_ALLOCATION',
        body: input as Record<string, unknown>,
      },
    });
    appendApiLog(state, res.log);
    ok = res.ok;
    status = res.status;
    log = res.log;
    apiRef = res.log.requestId;
    errorMsg = res.log.responseMessage;
  }

  const record: TransporeonAllocationRecord = {
    id: `ALLOC-${Date.now().toString().slice(-6)}`,
    transportId: input.transport_id,
    identifierType: input.identifier_type,
    identifierValue: input.identifier_value,
    vehicleNumber: input.vehicle_number,
    registrationNumber: input.registration_number,
    driverName: input.driver_name || 'Assigned Driver',
    action: action === 'allocate' ? 'ALLOCATE' : action === 'deallocate' ? 'DEALLOCATE' : 'CLEAR',
    status: ok ? 'Success' : 'Failed',
    apiResponseRef: apiRef,
    timestamp: now,
    sourceMode: runtimeConfig.demoMode ? 'demo' : 'live',
    notes: ok ? undefined : errorMsg,
  };
  state.transporeonAllocations = [record, ...(state.transporeonAllocations || [])].slice(0, 100);

  if (!ok) {
    return { ok: false, status, error: errorMsg, log, record };
  }

  state.transporeonTransports = state.transporeonTransports.map((t) => {
    if (t.transportId !== input.transport_id) return t;
    const updated: TransporeonTransportOrder =
      action === 'allocate'
        ? {
            ...t,
            allocatedVehicleNumber: input.vehicle_number,
            allocatedRegistrationNumber: input.registration_number,
            allocatedDriverName: input.driver_name || t.allocatedDriverName,
            allocationStatus: 'Allocated',
            assignmentStatus: t.assignmentStatus === 'Unassigned' ? 'Allocated' : t.assignmentStatus,
            milestoneStage:
              t.milestoneStage === 'Transport Created' || t.milestoneStage === 'Transport Accepted' || t.milestoneStage === 'Vehicle Assigned'
                ? 'Vehicle Allocated'
                : t.milestoneStage,
          }
        : {
            ...t,
            allocatedVehicleNumber: undefined,
            allocatedRegistrationNumber: undefined,
            allocatedDriverName: undefined,
            allocationStatus: 'Deallocated',
          };
    propagateTransportToSapShipment(state, updated);
    return updated;
  });

  if (action !== 'allocate' && input.vehicle_number) {
    state.vehicles = state.vehicles.map((v) =>
      v.vehicleNumber === input.vehicle_number
        ? { ...v, allocatedTransporeonId: undefined, status: 'Available' }
        : v
    );
  }

  return { ok: true, status, record, log };
}

export async function sendTransporeonStatusUpdate(
  state: ERPState,
  input: {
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
  }
) {
  const now = new Date().toISOString();
  const payload: Record<string, unknown> = {
    identifier_type: input.identifier_type,
    identifier_value: input.identifier_value,
    transport_id: input.transport_id,
    vehicle: {
      vehicle_number: input.vehicle_number,
      license_plate: input.license_plate,
    },
    ...(typeof input.latitude === 'number' && typeof input.longitude === 'number'
      ? { position: { latitude: input.latitude, longitude: input.longitude } }
      : {}),
    current_location: input.current_location,
    timestamp: now,
    ...(input.eta ? { eta: input.eta } : {}),
    milestone: input.milestone,
    delivery_status: input.delivery_status,
  };

  let ok = true;
  let status = 200;
  let log: TransporeonApiLog;

  if (runtimeConfig.demoMode) {
    log = {
      requestId: `TP-DEMO-${Date.now().toString().slice(-6)}`,
      endpoint: 'DEMO RTV /v1/transports/status',
      method: 'POST',
      requestTime: now,
      responseTime: now,
      httpStatusCode: 200,
      responseMessage: `DEMO MODE: Tracking milestone '${input.milestone}' dispatched`,
      transactionRef: input.transport_id,
      success: true,
      retryable: false,
      retriedCount: 0,
      sourceMode: 'demo',
      payloadSummary: JSON.stringify(payload).slice(0, 180),
    };
    appendApiLog(state, log);
  } else {
    const res = await callLiveTransporeonApi({
      apiGroup: 'rtv',
      path: '/v1/transports/status',
      method: 'POST',
      body: payload,
      transactionRef: input.transport_id,
      retryAction: { operation: 'SEND_STATUS', body: input as Record<string, unknown> },
    });
    appendApiLog(state, res.log);
    ok = res.ok;
    status = res.status;
    log = res.log;
    if (!ok) {
      return { ok: false, status, error: res.log.responseMessage, log };
    }
  }

  state.transporeonTransports = state.transporeonTransports.map((t) => {
    if (t.transportId !== input.transport_id) return t;
    const updated: TransporeonTransportOrder = {
      ...t,
      currentLocation: input.current_location,
      latitude: input.latitude ?? t.latitude,
      longitude: input.longitude ?? t.longitude,
      eta: input.eta ?? t.eta,
      lastTrackingUpdate: now,
      transportStatus: input.delivery_status,
      milestoneStage: input.milestone,
      trackingHistory: [
        ...t.trackingHistory,
        {
          timestamp: now,
          location: input.current_location,
          status: input.delivery_status,
          milestone: input.milestone,
          latitude: input.latitude,
          longitude: input.longitude,
          source: runtimeConfig.demoMode ? 'Demo' : 'Transporeon',
        },
      ],
    };
    propagateTransportToSapShipment(state, updated);
    return updated;
  });

  return { ok: true, status, log };
}

export async function runTransporeonIntegrationTests(state: ERPState, mode: 'live' | 'demo', appBaseUrl: string) {
  const now = new Date().toISOString();
  const prevDemo = runtimeConfig.demoMode;
  runtimeConfig.demoMode = mode === 'demo';
  const labelMode: TransporeonTestResult['mode'] = mode === 'demo' ? 'Demo Mock Mode' : 'Live API';

  const results: TransporeonTestResult[] = [];

  try {
    // TEST 1: API CONNECTION
    const t1 = await testTransporeonConnection(state, appBaseUrl);
    results.push({
      testId: 'TEST-1',
      name: 'API Connection & Authentication',
      endpoint: `${ENV_URLS[runtimeConfig.environment].carrierBaseUrl}/v1/transport`,
      inputParameters: `env=${runtimeConfig.environment}, auth=${runtimeConfig.carrierAuthMethod}`,
      expectedResult: 'HTTP 200 OK with valid authentication handshake',
      actualResult: t1.message,
      httpStatusCode: t1.status,
      status: t1.ok ? 'Pass' : 'Fail',
      mode: labelMode,
      executedAt: now,
    });

    // TEST 2: TRANSPORT RETRIEVAL
    const t2 = await fetchTransporeonTransports(state, { mode: 'ALL_TRANSPORTS' });
    results.push({
      testId: 'TEST-2',
      name: 'Transport Retrieval (GET /v1/transport)',
      endpoint: '/v1/transport',
      inputParameters: 'limit=50',
      expectedResult: 'Retrieve transport orders and map to SAP repository',
      actualResult: t2.ok
        ? `Retrieved ${(t2.records || []).length} transport order(s)`
        : t2.error || 'Failed to retrieve transports',
      httpStatusCode: t2.status,
      status: t2.ok ? 'Pass' : 'Fail',
      mode: labelMode,
      executedAt: now,
    });

    const candidate =
      state.transporeonTransports.find((t) => t.acceptanceStatus === 'Pending Offer') ||
      state.transporeonTransports[0];

    // TEST 3: TRANSPORT ACCEPTANCE
    if (candidate && candidate.acceptanceStatus === 'Pending Offer') {
      const t3 = await respondToNtoTransport(state, 'accept', {
        transport_id: candidate.transportId,
        scheduler_email: 'devendra.patel@gim-erp.in',
      });
      results.push({
        testId: 'TEST-3',
        name: 'Transport Acceptance (POST /v1/nto/accept)',
        endpoint: '/v1/nto/accept',
        inputParameters: `transport_id=${candidate.transportId}`,
        expectedResult: 'Eligible NTO accepted and local status updated',
        actualResult: t3.ok ? `Accepted ${candidate.transportId} (Ref: ${t3.apiResponseReference})` : t3.error || 'Acceptance failed',
        httpStatusCode: t3.status,
        status: t3.ok ? 'Pass' : 'Fail',
        mode: labelMode,
        executedAt: now,
      });
    } else {
      results.push({
        testId: 'TEST-3',
        name: 'Transport Acceptance (POST /v1/nto/accept)',
        endpoint: '/v1/nto/accept',
        inputParameters: candidate ? `transport_id=${candidate.transportId}` : 'None available',
        expectedResult: 'Eligible Pending Offer transport accepted',
        actualResult: candidate ? `Transport ${candidate.transportId} already ${candidate.acceptanceStatus}` : 'No transport order retrieved in Test 2',
        httpStatusCode: candidate ? 200 : 404,
        status: 'Fail',
        mode: labelMode,
        executedAt: now,
      });
    }

    // TEST 4: VEHICLE ALLOCATION
    const targetForAlloc = candidate || state.transporeonTransports[0];
    const veh = state.vehicles.find((v) => v.status === 'Available') || state.vehicles[0];
    if (targetForAlloc && veh) {
      const t4 = await allocateVehicleToTransporeon(state, 'allocate', {
        identifier_type: 'transport_id',
        identifier_value: targetForAlloc.transportId,
        transport_id: targetForAlloc.transportId,
        vehicle_number: veh.vehicleNumber,
        registration_number: veh.registrationNumber,
        driver_name: veh.driverName,
        driver_phone: veh.driverPhone,
      });
      results.push({
        testId: 'TEST-4',
        name: 'Vehicle Allocation (RTV POST allocation)',
        endpoint: `/v1/transports/transport_id/${targetForAlloc.transportId}/allocation`,
        inputParameters: `vehicle=${veh.vehicleNumber}, reg=${veh.registrationNumber}`,
        expectedResult: 'Vehicle allocated via RTV API and linked to SAP Fleet',
        actualResult: t4.ok ? `Allocated ${veh.registrationNumber} to ${targetForAlloc.transportId}` : t4.error || 'Allocation failed',
        httpStatusCode: t4.status,
        status: t4.ok ? 'Pass' : 'Fail',
        mode: labelMode,
        executedAt: now,
      });
    } else {
      results.push({
        testId: 'TEST-4',
        name: 'Vehicle Allocation (RTV POST allocation)',
        endpoint: '/v1/transports/{identifier_type}/{identifier_value}/allocation',
        inputParameters: 'No transport available',
        expectedResult: 'Vehicle allocated via RTV API',
        actualResult: 'Skipped / Failed: No transport record available from Test 2',
        httpStatusCode: 404,
        status: 'Fail',
        mode: labelMode,
        executedAt: now,
      });
    }

    // TEST 5: SHIPMENT VISIBILITY
    if (targetForAlloc && veh) {
      const t5 = await sendTransporeonStatusUpdate(state, {
        identifier_type: 'transport_id',
        identifier_value: targetForAlloc.transportId,
        transport_id: targetForAlloc.transportId,
        vehicle_number: veh.vehicleNumber,
        license_plate: veh.registrationNumber,
        latitude: 18.7606,
        longitude: 73.8636,
        current_location: 'Pune Chakan Dispatch Gate, MH',
        eta: '2026-12-04T15:00:00Z',
        milestone: 'In Transit',
        delivery_status: 'IN_TRANSIT',
      });
      results.push({
        testId: 'TEST-5',
        name: 'Shipment Visibility (POST /v1/transports/status)',
        endpoint: '/v1/transports/status',
        inputParameters: `transport_id=${targetForAlloc.transportId}, milestone=In Transit`,
        expectedResult: 'Tracking update accepted and SAP Shipment synchronized',
        actualResult: t5.ok ? `Status updated for ${targetForAlloc.transportId}` : t5.error || 'Status update failed',
        httpStatusCode: t5.status,
        status: t5.ok ? 'Pass' : 'Fail',
        mode: labelMode,
        executedAt: now,
      });
    } else {
      results.push({
        testId: 'TEST-5',
        name: 'Shipment Visibility (POST /v1/transports/status)',
        endpoint: '/v1/transports/status',
        inputParameters: 'No transport available',
        expectedResult: 'Tracking update submitted via RTV API',
        actualResult: 'Skipped / Failed: No transport record available from Test 2',
        httpStatusCode: 404,
        status: 'Fail',
        mode: labelMode,
        executedAt: now,
      });
    }
  } finally {
    runtimeConfig.demoMode = prevDemo;
  }

  state.transporeonTestResults = results;
  return results;
}

export function verifyWebhookSecret(providedSecret: string | undefined): boolean {
  if (!runtimeConfig.webhookSecret) return true;
  return providedSecret === runtimeConfig.webhookSecret;
}

export function processWebhookPush(state: ERPState, payload: Record<string, unknown>) {
  const now = new Date().toISOString();
  const tpId = String(payload.transport_id || payload.transportId || payload.platform_transport_number || '');
  if (!tpId) {
    return { ok: false, status: 400, error: 'Webhook payload missing transport_id.' };
  }

  const existing = state.transporeonTransports.find((t) => t.transportId === tpId);
  const mapped = mapRawTransportToModel(payload, existing, 'live');
  if (payload.current_location || payload.latitude || payload.milestone) {
    mapped.trackingHistory = [
      ...mapped.trackingHistory,
      {
        timestamp: now,
        location: mapped.currentLocation || 'Transporeon Webhook Event',
        status: mapped.transportStatus,
        milestone: String(payload.milestone || mapped.milestoneStage),
        latitude: mapped.latitude,
        longitude: mapped.longitude,
        source: 'Transporeon',
      },
    ];
    mapped.lastTrackingUpdate = now;
  }

  if (existing) {
    state.transporeonTransports = state.transporeonTransports.map((t) => (t.transportId === tpId ? mapped : t));
  } else {
    state.transporeonTransports = [mapped, ...state.transporeonTransports];
  }
  propagateTransportToSapShipment(state, mapped);

  appendSyncRecord(state, {
    syncId: `WH-${Date.now().toString().slice(-6)}`,
    mode: 'WEBHOOK_PUSH',
    endpoint: '/api/transporeon/webhook',
    requestTimestamp: now,
    responseTimestamp: now,
    httpStatusCode: 200,
    status: 'Success',
    recordsReceived: 1,
    recordsUpdated: 1,
    recordsFailed: 0,
    sourceMode: 'live',
  });

  appendApiLog(state, {
    requestId: `WH-EVT-${Date.now().toString().slice(-6)}`,
    endpoint: 'Webhook /api/transporeon/webhook',
    method: 'POST',
    requestTime: now,
    responseTime: now,
    httpStatusCode: 200,
    responseMessage: `Processed push update for ${tpId}`,
    transactionRef: tpId,
    success: true,
    retryable: false,
    retriedCount: 0,
    sourceMode: 'live',
  });

  return { ok: true, status: 200, transport: mapped };
}
