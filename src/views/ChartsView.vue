<script setup lang="ts">
import { onMounted, ref } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import { api, ApiError } from '@/lib/api'

const ids = ref<string[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

async function load() {
  loading.value = true
  error.value = null
  try {
    ids.value = await api.listCharts()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Failed to load charts'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <section>
    <div class="flex items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Charts</h1>
        <p class="mt-1 text-sm text-muted">Every chart the agent has generated, newest first.</p>
      </div>
      <UiButton variant="secondary" size="sm" :loading="loading" @click="load">Refresh</UiButton>
    </div>

    <div v-if="loading" class="mt-10 text-sm text-muted">Loading charts…</div>

    <div
      v-else-if="error"
      class="mt-10 rounded-card border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
    >
      {{ error }}
    </div>

    <div
      v-else-if="!ids.length"
      class="mt-10 rounded-card border border-dashed border-border px-6 py-16 text-center"
    >
      <p class="text-sm font-medium">No charts yet</p>
      <p class="mt-1 text-sm text-muted">Generate one from the chart agent.</p>
      <RouterLink to="/agent">
        <UiButton variant="secondary" size="sm" class="mt-5">Open agent →</UiButton>
      </RouterLink>
    </div>

    <div v-else class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="id in ids"
        :key="id"
        class="overflow-hidden rounded-card border border-border bg-background transition-shadow hover:shadow-sm"
      >
        <div class="flex items-center justify-between border-b border-border px-3 py-2">
          <span class="truncate font-mono text-xs text-muted" :title="id">{{ id }}</span>
          <a :href="api.chartUrl(id)" target="_blank" rel="noopener" class="shrink-0 text-xs text-accent hover:underline">
            Open ↗
          </a>
        </div>
        <iframe
          :src="api.chartUrl(id)"
          sandbox="allow-scripts"
          loading="lazy"
          class="h-64 w-full bg-white"
          :title="`Chart ${id}`"
        />
      </div>
    </div>
  </section>
</template>
