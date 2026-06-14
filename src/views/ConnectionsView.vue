<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { storeToRefs } from 'pinia'
import UiButton from '@/components/ui/UiButton.vue'
import { useConnectionsStore } from '@/stores/connections'
import { ApiError } from '@/lib/api'
import type { ConnectionCreate, TestResult } from '@/lib/types'

const inputClass =
  'w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none ' +
  'placeholder:text-faint/70 transition-colors focus:border-foreground/40 focus:ring-2 focus:ring-accent/20'

const store = useConnectionsStore()
const { items, loading, error } = storeToRefs(store)

onMounted(() => store.fetchAll())

// --- Create form -----------------------------------------------------------
const showForm = ref(false)
const submitting = ref(false)
const formError = ref<string | null>(null)

const blank = (): ConnectionCreate => ({
  name: '',
  host: '',
  port: 5432,
  database: '',
  username: '',
  password: '',
})
const form = reactive<ConnectionCreate>(blank())

function openForm() {
  Object.assign(form, blank())
  formError.value = null
  showForm.value = true
}

async function submit() {
  submitting.value = true
  formError.value = null
  try {
    await store.create({ ...form })
    showForm.value = false
  } catch (e) {
    formError.value = e instanceof ApiError ? e.message : 'Failed to create connection'
  } finally {
    submitting.value = false
  }
}

// --- Test connection -------------------------------------------------------
const testing = ref<string | null>(null)
const results = reactive<Record<string, TestResult>>({})

async function runTest(id: string) {
  testing.value = id
  try {
    results[id] = await store.test(id)
  } catch (e) {
    results[id] = { success: false, message: e instanceof ApiError ? e.message : 'Test failed' }
  } finally {
    testing.value = null
  }
}
</script>

<template>
  <section>
    <!-- Page header -->
    <div class="flex items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Connections</h1>
        <p class="mt-1 text-sm text-muted">
          Database connections the service can query and visualize.
        </p>
      </div>
      <UiButton @click="openForm">＋ New connection</UiButton>
    </div>

    <!-- States -->
    <div v-if="loading" class="mt-10 text-sm text-muted">Loading connections…</div>

    <div
      v-else-if="error"
      class="mt-10 rounded-card border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
    >
      {{ error }}
    </div>

    <div
      v-else-if="!items.length"
      class="mt-10 rounded-card border border-dashed border-border px-6 py-16 text-center"
    >
      <p class="text-sm font-medium">No connections yet</p>
      <p class="mt-1 text-sm text-muted">Add a database connection to get started.</p>
      <UiButton variant="secondary" size="sm" class="mt-5" @click="openForm">
        ＋ New connection
      </UiButton>
    </div>

    <!-- List -->
    <ul v-else class="mt-8 divide-y divide-border overflow-hidden rounded-card border border-border">
      <li
        v-for="c in items"
        :key="c.id"
        class="flex items-center gap-4 bg-background px-5 py-4 transition-colors hover:bg-surface"
      >
        <RouterLink
          :to="`/connections/${c.id}`"
          class="flex min-w-0 flex-1 items-center gap-4 outline-none"
        >
          <div class="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-surface font-mono text-xs text-muted">
            {{ c.db_type?.slice(0, 2).toUpperCase() || 'DB' }}
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="truncate font-medium">{{ c.name }}</span>
              <span class="rounded border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted">
                {{ c.db_type }}
              </span>
            </div>
            <p class="truncate font-mono text-xs text-faint">
              {{ c.username }}@{{ c.host }}:{{ c.port }}/{{ c.database }}
            </p>
          </div>
        </RouterLink>

        <span
          v-if="results[c.id]"
          class="text-xs font-medium"
          :class="results[c.id].success ? 'text-accent' : 'text-danger'"
          :title="results[c.id].message"
        >
          {{ results[c.id].success ? '● Reachable' : '● ' + results[c.id].message }}
        </span>

        <UiButton
          variant="secondary"
          size="sm"
          :loading="testing === c.id"
          @click="runTest(c.id)"
        >
          Test
        </UiButton>
      </li>
    </ul>

    <!-- Create dialog -->
    <Teleport to="body">
      <div
        v-if="showForm"
        class="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm"
        @click.self="showForm = false"
      >
        <div class="w-full max-w-md rounded-card border border-border bg-background shadow-2xl">
          <form class="p-6" @submit.prevent="submit">
            <h2 class="text-lg font-semibold tracking-tight">New connection</h2>
            <p class="mt-1 text-sm text-muted">Credentials are stored by the backend.</p>

            <div class="mt-5 space-y-4">
              <label class="block">
                <span class="mb-1.5 block text-xs font-medium text-muted">Name</span>
                <input v-model="form.name" required placeholder="production-db" :class="inputClass" />
              </label>

              <div class="grid grid-cols-[1fr_88px] gap-3">
                <label class="block">
                  <span class="mb-1.5 block text-xs font-medium text-muted">Host</span>
                  <input v-model="form.host" required placeholder="db.example.com" :class="inputClass" />
                </label>
                <label class="block">
                  <span class="mb-1.5 block text-xs font-medium text-muted">Port</span>
                  <input v-model.number="form.port" type="number" required :class="inputClass" />
                </label>
              </div>

              <label class="block">
                <span class="mb-1.5 block text-xs font-medium text-muted">Database</span>
                <input v-model="form.database" required placeholder="myapp" :class="inputClass" />
              </label>

              <div class="grid grid-cols-2 gap-3">
                <label class="block">
                  <span class="mb-1.5 block text-xs font-medium text-muted">Username</span>
                  <input v-model="form.username" required placeholder="alice" :class="inputClass" />
                </label>
                <label class="block">
                  <span class="mb-1.5 block text-xs font-medium text-muted">Password</span>
                  <input v-model="form.password" type="password" :class="inputClass" />
                </label>
              </div>
            </div>

            <p v-if="formError" class="mt-4 text-sm text-danger">{{ formError }}</p>

            <div class="mt-6 flex justify-end gap-2">
              <UiButton variant="ghost" type="button" @click="showForm = false">Cancel</UiButton>
              <UiButton type="submit" :loading="submitting">Create</UiButton>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </section>
</template>
