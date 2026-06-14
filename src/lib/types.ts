// Types mirroring the mini-sql-service backend API contract.

export interface Connection {
  id: string
  name: string
  db_type: string
  host: string
  port: number
  database: string
  username: string
  created_at: string
}

export interface ConnectionCreate {
  name: string
  host: string
  port: number
  database: string
  username: string
  password: string
}

export interface TestResult {
  success: boolean
  message: string
}

export interface Column {
  name: string
  data_type: string
  nullable: boolean
  is_primary_key: boolean
  /** Target as "table.column", or null when not a foreign key. */
  foreign_key: string | null
}

export interface Table {
  name: string
  columns: Column[]
}

export interface Schema {
  connection_id: string
  connection_name: string
  tables: Table[]
}

export interface QueryResult {
  columns: string[]
  rows: unknown[][]
  truncated: boolean
}

export interface GeneratedQuery {
  sql: string
  explanation: string
}

export type HistoryEventType = 'GENERATE' | 'EXECUTE' | 'EXPLAIN'

export interface HistoryEntry {
  id: string
  event_type: HistoryEventType
  question?: string
  sql?: string
  created_at: string
}

// Events streamed by the chart-agent WebSocket.
export type AgentEventType =
  | 'message'
  | 'tool_start'
  | 'tool_end'
  | 'tool_error'
  | 'error'
  | 'done'

export interface AgentEvent {
  type: AgentEventType
  content?: string
  name?: string
}