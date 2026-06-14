import { ref, shallowRef } from 'vue'
import { agentWsUrl, api } from '@/lib/api'
import type { AgentEvent } from '@/lib/types'

export type TranscriptItem =
  | { kind: 'user'; text: string }
  | { kind: 'assistant'; text: string }
  | { kind: 'tool'; name: string; status: 'running' | 'done' | 'error'; content?: string }
  | { kind: 'chart'; chartId: string; url: string }
  | { kind: 'error'; text: string }

const TOOL_LABELS: Record<string, string> = {
  list_connections: 'Listing connections',
  get_schema: 'Reading schema',
  run_sql: 'Running SQL',
  generate_chart: 'Generating chart',
  read_chart: 'Reading chart',
  fetch_chartjs_docs: 'Reading Chart.js docs',
}

export function toolLabel(name: string): string {
  return TOOL_LABELS[name] ?? name
}

export function useChartAgent() {
  const items = ref<TranscriptItem[]>([])
  const connected = ref(false)
  const thinking = ref(false)

  const socket = shallowRef<WebSocket | null>(null)
  const sessionId = crypto.randomUUID()
  let pending: string | null = null

  function connect(): WebSocket {
    const ws = new WebSocket(agentWsUrl())
    socket.value = ws

    ws.onopen = () => {
      connected.value = true
      if (pending !== null) {
        ws.send(JSON.stringify({ session_id: sessionId, message: pending }))
        pending = null
      }
    }
    ws.onmessage = (e) => handleEvent(JSON.parse(e.data) as AgentEvent)
    ws.onclose = () => {
      connected.value = false
      socket.value = null
      if (thinking.value) {
        items.value.push({ kind: 'error', text: 'Connection closed.' })
        thinking.value = false
      }
    }
    ws.onerror = () => {
      if (thinking.value) {
        items.value.push({ kind: 'error', text: 'WebSocket error. Is the backend running?' })
        thinking.value = false
      }
    }
    return ws
  }

  function handleEvent(ev: AgentEvent) {
    switch (ev.type) {
      case 'message':
        if (ev.content) items.value.push({ kind: 'assistant', text: ev.content })
        break
      case 'tool_start':
        items.value.push({ kind: 'tool', name: ev.name ?? '', status: 'running' })
        break
      case 'tool_end':
      case 'tool_error': {
        finalizeTool(ev.name ?? '', ev.type === 'tool_error' ? 'error' : 'done', ev.content)
        if (ev.type === 'tool_end' && ev.name === 'generate_chart' && ev.content) {
          const m = ev.content.match(/chart_id=(\S+)/)
          if (m) items.value.push({ kind: 'chart', chartId: m[1], url: api.chartUrl(m[1]) })
        }
        break
      }
      case 'error':
        items.value.push({ kind: 'error', text: ev.content ?? 'Agent error' })
        thinking.value = false
        break
      case 'done':
        thinking.value = false
        break
    }
  }

  function finalizeTool(name: string, status: 'done' | 'error', content?: string) {
    for (let i = items.value.length - 1; i >= 0; i--) {
      const it = items.value[i]
      if (it.kind === 'tool' && it.name === name && it.status === 'running') {
        items.value[i] = { ...it, status, content }
        return
      }
    }
  }

  function send(message: string) {
    const text = message.trim()
    if (!text || thinking.value) return
    items.value.push({ kind: 'user', text })
    thinking.value = true

    const ws = socket.value
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ session_id: sessionId, message: text }))
    } else {
      pending = text
      connect()
    }
  }

  function disconnect() {
    socket.value?.close()
  }

  return { items, connected, thinking, sessionId, send, disconnect }
}
