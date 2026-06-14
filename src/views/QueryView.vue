<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import UiButton from '@/components/ui/UiButton.vue'
import { useConnectionsStore } from '@/stores/connections'
import { api, ApiError } from '@/lib/api'
import type { QueryResult } from '@/lib/types'

const route = useRoute()
const router = useRouter()
const store = useConnectionsStore()
const { items } = storeToRefs(store)

const selectedId = ref<string>('')

const question = ref('')
const sql = ref('')
const explanation = ref('')

const generating = ref(false)
const running = ref(false)
const explaining = ref(false)

const genError = ref<string | null>(null)
const runError = ref<string | null>(null)
const result = ref<QueryResult | null>(null)

const busy = computed(() => generating.value || running.value || explaining.value)

onMounted(async () => {
  if (!items.value.length) await store.fetchAll()
  const fromQuery = route.query.connection as string | undefined
  selectedId.value = fromQuery ?? items.value[0]?.id ?? ''
})

// Keep the URL in sync so the workbench is shareable / reloadable.
watch(selectedId, (id) => {
  if (id && id !== route.query.connection) {
    router.replace({ query: { ...route.query, connection: id } })
  }
})

function fmt(v: unknown): string {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

async function generate() {
  if (!selectedId.value || !question.value.trim()) return
  generating.value = true
  genError.value = null
  try {
    const res = await api.generateSql(selectedId.value, question.value.trim())
    sql.value = res.sql
    explanation.value = res.explanation
  } catch (e) {
    genError.value = e instanceof ApiError ? e.message : 'Failed to generate SQL'
  } finally {
    generating.value = false
  }
}

async function run() {
  if (!selectedId.value || !sql.value.trim()) return
  running.value = true
  runError.value = null
  try {
    result.value = await api.executeSql(selectedId.value, sql.value.trim())
  } catch (e) {
    result.value = null
    runError.value = e instanceof ApiError ? e.message : 'Query failed'
  } finally {
    running.value = false
  }
}

async function explain() {
  if (!selectedId.value || !sql.value.trim()) return
  explaining.value = true
  genError.value = null
  try {
    const res = await api.explainSql(selectedId.value, sql.value.trim())
    explanation.value = res.explanation
  } catch (e) {
    genError.value = e instanceof ApiError ? e.message : 'Failed to explain SQL'
  } finally {
    explaining.value = false
  }
}
</script>

<template>
  <section>
    <!-- Header -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Query</h1>
        <p class="mt-1 text-sm text-muted">Ask in plain English, or run SQL directly.</p>
      </div>

      <label class="flex items-center gap-2 text-sm">
        <span class="text-muted">Connection</span>
        <select
          v-model="selectedId"
          class="h-9 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-foreground/40"
        >
          <option v-if="!items.length" value="" disabled>No connections</option>
          <option v-for="c in items" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </label>
    </div>

    <div
      v-if="!items.length"
      class="mt-10 rounded-card border border-dashed border-border px-6 py-16 text-center text-sm text-muted"
    >
      Create a connection first to start querying.
      <RouterLink to="/connections" class="ml-1 text-accent hover:underline">Connections →</RouterLink>
    </div>

    <template v-else>
      <!-- Natural language -->
      <div class="mt-8 rounded-card border border-border p-4">
        <label class="mb-2 block text-xs font-medium text-muted">Ask a question</label>
        <textarea
          v-model="question"
          rows="2"
          placeholder="How many orders were placed last month?"
          class="w-full resize-none rounded-md bg-transparent text-sm outline-none placeholder:text-faint/70"
          @keydown.meta.enter="generate"
        />
        <div class="mt-2 flex items-center justify-between">
          <span class="text-xs text-faint">⌘↵ to generate</span>
          <UiButton size="sm" :loading="generating" :disabled="busy || undefined" @click="generate">
            Generate SQL
          </UiButton>
        </div>
      </div>

      <p v-if="genError" class="mt-3 text-sm text-danger">{{ genError }}</p>

      <!-- SQL editor -->
      <div class="mt-4 overflow-hidden rounded-card border border-border">
        <div class="flex items-center justify-between border-b border-border bg-surface px-4 py-2">
          <span class="font-mono text-xs text-muted">SQL</span>
          <div class="flex gap-2">
            <UiButton variant="secondary" size="sm" :loading="explaining" :disabled="busy || undefined" @click="explain">
              Explain
            </UiButton>
            <UiButton size="sm" :loading="running" :disabled="busy || undefined" @click="run">Run</UiButton>
          </div>
        </div>
        <textarea
          v-model="sql"
          rows="5"
          spellcheck="false"
          placeholder="SELECT * FROM …"
          class="w-full resize-y bg-background p-4 font-mono text-sm outline-none placeholder:text-faint/70"
          @keydown.meta.enter="run"
        />
      </div>

      <!-- Explanation -->
      <div v-if="explanation" class="mt-4 rounded-card border border-border bg-surface px-4 py-3">
        <p class="mb-1 text-xs font-medium text-muted">Explanation</p>
        <p class="text-sm leading-relaxed">{{ explanation }}</p>
      </div>

      <!-- Results -->
      <p v-if="runError" class="mt-4 rounded-card border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
        {{ runError }}
      </p>

      <div v-if="result" class="mt-4">
        <div class="mb-2 flex items-center gap-2 text-xs text-faint">
          <span>{{ result.rows.length }} rows</span>
          <span
            v-if="result.truncated"
            class="rounded border border-border px-1.5 py-0.5 text-muted"
            title="Result was capped by the server"
          >
            truncated
          </span>
        </div>

        <div v-if="result.columns.length" class="overflow-auto rounded-card border border-border">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-border bg-surface text-left">
                <th
                  v-for="col in result.columns"
                  :key="col"
                  class="whitespace-nowrap px-4 py-2 font-mono text-xs font-medium text-muted"
                >
                  {{ col }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, i) in result.rows"
                :key="i"
                class="border-b border-border/60 last:border-0 hover:bg-surface"
              >
                <td
                  v-for="(cell, j) in row"
                  :key="j"
                  class="whitespace-nowrap px-4 py-2 font-mono"
                  :class="cell === null || cell === undefined ? 'text-faint italic' : ''"
                >
                  {{ fmt(cell) }}
                </td>
              </tr>
              <tr v-if="!result.rows.length">
                <td :colspan="result.columns.length" class="px-4 py-8 text-center text-sm text-muted">
                  Query returned no rows.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </section>
</template>
