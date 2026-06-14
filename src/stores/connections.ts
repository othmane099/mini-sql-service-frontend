import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, ApiError } from '@/lib/api'
import type { Connection, ConnectionCreate, TestResult } from '@/lib/types'

export const useConnectionsStore = defineStore('connections', () => {
  const items = ref<Connection[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchAll() {
    loading.value = true
    error.value = null
    try {
      items.value = await api.listConnections()
    } catch (e) {
      error.value = e instanceof ApiError ? e.message : 'Failed to load connections'
    } finally {
      loading.value = false
    }
  }

  async function create(payload: ConnectionCreate): Promise<Connection> {
    const created = await api.createConnection(payload)
    items.value = [created, ...items.value]
    return created
  }

  function getOne(id: string): Promise<Connection> {
    const cached = items.value.find((c) => c.id === id)
    return cached ? Promise.resolve(cached) : api.getConnection(id)
  }

  async function remove(id: string): Promise<void> {
    await api.deleteConnection(id)
    items.value = items.value.filter((c) => c.id !== id)
  }

  function test(id: string): Promise<TestResult> {
    return api.testConnection(id)
  }

  return { items, loading, error, fetchAll, create, getOne, remove, test }
})
