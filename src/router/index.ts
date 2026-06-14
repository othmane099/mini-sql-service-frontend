import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/connections' },
    {
      path: '/connections',
      name: 'connections',
      component: () => import('@/views/ConnectionsView.vue'),
    },
    {
      path: '/connections/:id',
      name: 'connection-detail',
      component: () => import('@/views/ConnectionDetailView.vue'),
    },
    {
      path: '/query',
      name: 'query',
      component: () => import('@/views/QueryView.vue'),
    },
    {
      path: '/agent',
      name: 'agent',
      component: () => import('@/views/AgentView.vue'),
    },
    {
      path: '/charts',
      name: 'charts',
      component: () => import('@/views/ChartsView.vue'),
    },
  ],
})

export default router
