<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'

const nav: { to: string; label: string; disabled?: boolean }[] = [
  { to: '/connections', label: 'Connections' },
  { to: '/query', label: 'Query' },
  { to: '/agent', label: 'Agent' },
  { to: '/charts', label: 'Charts' },
]
</script>

<template>
  <div class="flex min-h-full flex-col">
    <header class="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-md">
      <div class="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6">
        <RouterLink
          to="/"
          class="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight"
        >
          <span class="grid size-6 place-items-center rounded-md bg-foreground text-background">▲</span>
          mini-sql
        </RouterLink>

        <nav class="flex items-center gap-1 text-sm">
          <template v-for="item in nav" :key="item.to">
            <RouterLink
              v-if="!item.disabled"
              :to="item.to"
              class="rounded-md px-3 py-1.5 text-muted transition-colors hover:bg-hover hover:text-foreground"
              active-class="!text-foreground bg-hover"
            >
              {{ item.label }}
            </RouterLink>
            <span
              v-else
              class="cursor-not-allowed rounded-md px-3 py-1.5 text-faint/60"
              title="Coming soon"
            >
              {{ item.label }}
            </span>
          </template>
        </nav>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
      <RouterView />
    </main>
  </div>
</template>
