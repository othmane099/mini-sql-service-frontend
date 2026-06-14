import type {
  Connection,
  ConnectionCreate,
  GeneratedQuery,
  HistoryEntry,
  HistoryEventType,
  QueryResult,
  Schema,
  TestResult,
} from './types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

/** WebSocket URL for the chart agent, derived from the REST base. */
export function agentWsUrl(): string {
  if (/^https?:\/\//i.test(BASE_URL)) {
    return BASE_URL.replace(/^http/i, 'ws') + '/agent/chart'
  }
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${location.host}${BASE_URL}/agent/chart`
}

export class ApiError extends Error {
  status: number
  requestId?: string

  constructor(status: number, message: string, requestId?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.requestId = requestId
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  })

  const requestId = res.headers.get('X-Request-ID') ?? undefined

  if (!res.ok) {
    let detail = res.statusText
    try {
      const body = (await res.json()) as { detail?: string }
      detail = body.detail ?? detail
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, detail, requestId)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  // Connections
  listConnections: () => request<Connection[]>('/connections'),
  getConnection: (id: string) => request<Connection>(`/connections/${id}`),
  createConnection: (body: ConnectionCreate) =>
    request<Connection>('/connections', { method: 'POST', body: JSON.stringify(body) }),
  deleteConnection: (id: string) =>
    request<void>(`/connections/${id}`, { method: 'DELETE' }),
  testConnection: (id: string) =>
    request<TestResult>(`/connections/${id}/test`, { method: 'POST' }),
  getSchema: (id: string) => request<Schema>(`/connections/${id}/schema`),

  // Queries
  generateSql: (id: string, question: string) =>
    request<GeneratedQuery>(`/connections/${id}/query`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),
  executeSql: (id: string, sql: string) =>
    request<QueryResult>(`/connections/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ sql }),
    }),
  explainSql: (id: string, sql: string) =>
    request<{ explanation: string }>(`/connections/${id}/explain`, {
      method: 'POST',
      body: JSON.stringify({ sql }),
    }),

  // History
  getHistory: (id: string, eventType?: HistoryEventType) => {
    const qs = eventType ? `?event_type=${eventType}` : ''
    return request<HistoryEntry[]>(`/connections/${id}/history${qs}`)
  },

  // Charts
  listCharts: () => request<unknown[]>('/agent/charts'),
  chartUrl: (chartId: string) => `${BASE_URL}/agent/charts/${chartId}`,
}
