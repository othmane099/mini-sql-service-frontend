<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useChartAgent, toolLabel } from '@/composables/useChartAgent'

const { items, thinking, send, disconnect } = useChartAgent()

onBeforeUnmount(disconnect)

const draft = ref('')
const scroller = ref<HTMLElement | null>(null)

const suggestions = [
  'Show me monthly revenue for 2025',
  'What data can you visualize?',
  'Plot the top 10 customers by order count',
]

function submit() {
  if (!draft.value.trim() || thinking.value) return
  send(draft.value)
  draft.value = ''
}

function ask(text: string) {
  send(text)
}

watch(
  () => items.value.length,
  async () => {
    await nextTick()
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior: 'smooth' })
  },
)
</script>

<template>
  <section class="flex h-[calc(100vh-9rem)] flex-col">
    <div class="flex items-end justify-between gap-4 pb-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Chart agent</h1>
        <p class="mt-1 text-sm text-muted">Describe what you want to see — the agent writes SQL and builds the chart.</p>
      </div>
    </div>

    <!-- Transcript -->
    <div
      ref="scroller"
      class="flex-1 space-y-4 overflow-y-auto rounded-card border border-border bg-surface/40 p-4"
    >
      <!-- Empty state -->
      <div v-if="!items.length" class="grid h-full place-items-center">
        <div class="max-w-md text-center">
          <div class="mx-auto grid size-10 place-items-center rounded-lg bg-foreground text-background">▲</div>
          <p class="mt-4 text-sm font-medium">Ask the agent to visualize your data</p>
          <p class="mt-1 text-sm text-muted">It will pick a connection, query it, and render a chart.</p>
          <div class="mt-5 flex flex-wrap justify-center gap-2">
            <button
              v-for="s in suggestions"
              :key="s"
              class="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-muted transition-colors hover:bg-hover hover:text-foreground"
              @click="ask(s)"
            >
              {{ s }}
            </button>
          </div>
        </div>
      </div>

      <!-- Items -->
      <template v-for="(it, i) in items" :key="i">
        <!-- User -->
        <div v-if="it.kind === 'user'" class="flex justify-end">
          <div class="max-w-[80%] rounded-2xl rounded-br-sm bg-foreground px-4 py-2 text-sm text-background">
            {{ it.text }}
          </div>
        </div>

        <!-- Assistant -->
        <div v-else-if="it.kind === 'assistant'" class="flex justify-start">
          <div class="max-w-[80%] rounded-2xl rounded-bl-sm border border-border bg-background px-4 py-2 text-sm whitespace-pre-wrap">
            {{ it.text }}
          </div>
        </div>

        <!-- Tool activity -->
        <details
          v-else-if="it.kind === 'tool'"
          class="group rounded-lg border border-border bg-background px-3 py-2 text-xs"
        >
          <summary class="flex cursor-pointer list-none items-center gap-2 text-muted">
            <span
              v-if="it.status === 'running'"
              class="size-3 animate-spin rounded-full border-[1.5px] border-current border-t-transparent"
            />
            <span v-else :class="it.status === 'error' ? 'text-danger' : 'text-accent'">
              {{ it.status === 'error' ? '✕' : '✓' }}
            </span>
            <span class="font-medium">{{ toolLabel(it.name) }}</span>
            <span v-if="it.status === 'running'" class="text-faint">…</span>
          </summary>
          <pre
            v-if="it.content"
            class="mt-2 max-h-48 overflow-auto rounded bg-surface p-2 font-mono text-[11px] text-muted"
          >{{ it.content }}</pre>
        </details>

        <!-- Chart -->
        <div v-else-if="it.kind === 'chart'" class="overflow-hidden rounded-card border border-border bg-background">
          <div class="flex items-center justify-between border-b border-border px-3 py-2">
            <span class="font-mono text-xs text-muted">chart · {{ it.chartId }}</span>
            <a :href="it.url" target="_blank" rel="noopener" class="text-xs text-accent hover:underline">
              Open ↗
            </a>
          </div>
          <iframe
            :src="it.url"
            sandbox="allow-scripts"
            class="h-96 w-full bg-white"
            title="Generated chart"
          />
        </div>

        <!-- Error -->
        <div v-else-if="it.kind === 'error'" class="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          {{ it.text }}
        </div>
      </template>

      <!-- Thinking indicator -->
      <div v-if="thinking" class="flex items-center gap-2 text-xs text-faint">
        <span class="size-3 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" />
        Thinking…
      </div>
    </div>

    <!-- Composer -->
    <form class="mt-4 flex items-end gap-2" @submit.prevent="submit">
      <textarea
        v-model="draft"
        rows="1"
        placeholder="Message the chart agent…"
        class="max-h-40 min-h-[42px] flex-1 resize-none rounded-card border border-border bg-background px-4 py-2.5 text-sm outline-none placeholder:text-faint/70 focus:border-foreground/40"
        @keydown.enter.exact.prevent="submit"
      />
      <UiButton type="submit" :loading="thinking" :disabled="!draft.trim() || undefined">Send</UiButton>
    </form>
  </section>
</template>
