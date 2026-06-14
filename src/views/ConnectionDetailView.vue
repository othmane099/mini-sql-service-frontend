<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import { useConnectionsStore } from '@/stores/connections'
import { api, ApiError } from '@/lib/api'
import type { Connection, Schema, Table, TestResult } from '@/lib/types'

const route = useRoute()
const router = useRouter()
const store = useConnectionsStore()
const id = route.params.id as string

const conn = ref<Connection | null>(null)
const connError = ref<string | null>(null)

const schema = ref<Schema | null>(null)
const schemaLoading = ref(true)
const schemaError = ref<string | null>(null)

const filter = ref('')
const selected = ref<string | null>(null)

const testing = ref(false)
const testResult = ref<TestResult | null>(null)
const deleting = ref(false)
const confirmDelete = ref(false)

const tables = computed(() => schema.value?.tables ?? [])
const filtered = computed(() => {
  const q = filter.value.trim().toLowerCase()
  return q ? tables.value.filter((t) => t.name.toLowerCase().includes(q)) : tables.value
})
const activeTable = computed<Table | null>(
  () => tables.value.find((t) => t.name === selected.value) ?? null,
)

onMounted(async () => {
  try {
    conn.value = await store.getOne(id)
  } catch (e) {
    connError.value = e instanceof ApiError ? e.message : 'Connection not found'
  }
  await loadSchema()
})

async function loadSchema() {
  schemaLoading.value = true
  schemaError.value = null
  try {
    schema.value = await api.getSchema(id)
    selected.value = schema.value.tables[0]?.name ?? null
  } catch (e) {
    schemaError.value = e instanceof ApiError ? e.message : 'Failed to introspect schema'
  } finally {
    schemaLoading.value = false
  }
}

async function runTest() {
  testing.value = true
  testResult.value = null
  try {
    testResult.value = await store.test(id)
  } catch (e) {
    testResult.value = { success: false, message: e instanceof ApiError ? e.message : 'Test failed' }
  } finally {
    testing.value = false
  }
}

async function remove() {
  deleting.value = true
  try {
    await store.remove(id)
    router.push('/connections')
  } catch (e) {
    schemaError.value = e instanceof ApiError ? e.message : 'Failed to delete'
    deleting.value = false
    confirmDelete.value = false
  }
}
</script>

<template>
  <section>
    <RouterLink
      to="/connections"
      class="inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-foreground"
    >
      ← Connections
    </RouterLink>

    <div v-if="connError" class="mt-6 rounded-card border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
      {{ connError }}
    </div>

    <!-- Header -->
    <div v-if="conn" class="mt-4 flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <h1 class="text-2xl font-semibold tracking-tight">{{ conn.name }}</h1>
          <span class="rounded border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted">
            {{ conn.db_type }}
          </span>
        </div>
        <p class="mt-1 font-mono text-sm text-faint">
          {{ conn.username }}@{{ conn.host }}:{{ conn.port }}/{{ conn.database }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <span
          v-if="testResult"
          class="text-xs font-medium"
          :class="testResult.success ? 'text-accent' : 'text-danger'"
          :title="testResult.message"
        >
          {{ testResult.success ? '● Reachable' : '● Failed' }}
        </span>
        <RouterLink :to="`/query?connection=${id}`">
          <UiButton size="sm">Query →</UiButton>
        </RouterLink>
        <UiButton variant="secondary" size="sm" :loading="testing" @click="runTest">Test</UiButton>
        <UiButton variant="danger" size="sm" @click="confirmDelete = true">Delete</UiButton>
      </div>
    </div>

    <!-- Schema browser -->
    <div class="mt-8">
      <div class="mb-3 flex items-baseline gap-2">
        <h2 class="text-sm font-semibold tracking-tight">Schema</h2>
        <span v-if="schema" class="text-xs text-faint">{{ tables.length }} tables</span>
      </div>

      <div v-if="schemaLoading" class="rounded-card border border-border px-4 py-12 text-center text-sm text-muted">
        Introspecting database…
      </div>

      <div v-else-if="schemaError" class="rounded-card border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
        {{ schemaError }}
        <button class="ml-2 underline" @click="loadSchema">Retry</button>
      </div>

      <div v-else-if="!tables.length" class="rounded-card border border-dashed border-border px-6 py-12 text-center text-sm text-muted">
        No tables found in this database.
      </div>

      <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-[240px_1fr]">
        <!-- Table list -->
        <div class="rounded-card border border-border">
          <div class="border-b border-border p-2">
            <input
              v-model="filter"
              placeholder="Filter tables…"
              class="w-full rounded-md bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-faint/70"
            />
          </div>
          <ul class="max-h-[480px] overflow-y-auto p-1">
            <li v-for="t in filtered" :key="t.name">
              <button
                class="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors"
                :class="
                  selected === t.name
                    ? 'bg-hover font-medium text-foreground'
                    : 'text-muted hover:bg-hover hover:text-foreground'
                "
                @click="selected = t.name"
              >
                <span class="truncate font-mono">{{ t.name }}</span>
                <span class="shrink-0 text-[11px] text-faint">{{ t.columns.length }}</span>
              </button>
            </li>
            <li v-if="!filtered.length" class="px-2.5 py-2 text-xs text-faint">No matches</li>
          </ul>
        </div>

        <!-- Columns -->
        <div v-if="activeTable" class="overflow-hidden rounded-card border border-border">
          <div class="flex items-center gap-2 border-b border-border bg-surface px-4 py-2.5">
            <span class="font-mono text-sm font-medium">{{ activeTable.name }}</span>
            <span class="text-xs text-faint">{{ activeTable.columns.length }} columns</span>
          </div>
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-border text-left text-xs text-faint">
                <th class="px-4 py-2 font-medium">Column</th>
                <th class="px-4 py-2 font-medium">Type</th>
                <th class="px-4 py-2 font-medium">Constraints</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="col in activeTable.columns"
                :key="col.name"
                class="border-b border-border/60 last:border-0"
              >
                <td class="px-4 py-2 font-mono">
                  {{ col.name }}
                  <span v-if="!col.nullable" class="ml-1 text-faint" title="NOT NULL">*</span>
                </td>
                <td class="px-4 py-2 font-mono text-muted">{{ col.data_type }}</td>
                <td class="px-4 py-2">
                  <span class="flex flex-wrap gap-1">
                    <span
                      v-if="col.is_primary_key"
                      class="rounded border border-accent/30 bg-accent/5 px-1.5 py-0.5 text-[11px] font-medium text-accent"
                    >
                      PK
                    </span>
                    <span
                      v-if="col.foreign_key"
                      class="rounded border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted"
                      :title="`References ${col.foreign_key}`"
                    >
                      FK → {{ col.foreign_key }}
                    </span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Delete confirm -->
    <Teleport to="body">
      <div
        v-if="confirmDelete"
        class="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm"
        @click.self="confirmDelete = false"
      >
        <div class="w-full max-w-sm rounded-card border border-border bg-background p-6 shadow-2xl">
          <h2 class="text-lg font-semibold tracking-tight">Delete connection?</h2>
          <p class="mt-1 text-sm text-muted">
            <span class="font-medium text-foreground">{{ conn?.name }}</span> will be permanently removed.
            This cannot be undone.
          </p>
          <div class="mt-6 flex justify-end gap-2">
            <UiButton variant="ghost" @click="confirmDelete = false">Cancel</UiButton>
            <UiButton variant="danger" :loading="deleting" @click="remove">Delete</UiButton>
          </div>
        </div>
      </div>
    </Teleport>
  </section>
</template>
