<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'sm' | 'md'
    loading?: boolean
    type?: 'button' | 'submit'
  }>(),
  { variant: 'primary', size: 'md', loading: false, type: 'button' },
)

const base =
  'inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap ' +
  'transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ' +
  'disabled:cursor-not-allowed disabled:opacity-50'

const sizes = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-9 px-4 text-sm',
}

const variants = {
  primary: 'bg-foreground text-background hover:opacity-85',
  secondary: 'bg-background text-foreground border border-border hover:bg-hover',
  ghost: 'bg-transparent text-muted hover:bg-hover hover:text-foreground',
  danger: 'bg-danger text-white hover:opacity-90',
}

const classes = computed(() => [base, sizes[props.size], variants[props.variant]])
</script>

<template>
  <button :type="type" :class="classes" :disabled="loading || undefined">
    <span
      v-if="loading"
      class="size-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent"
    />
    <slot />
  </button>
</template>
