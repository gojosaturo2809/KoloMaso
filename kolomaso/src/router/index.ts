import { createRouter, createWebHistory } from '@ionic/vue-router'
import { auth } from '@/services/firebase'

import LoginPage from '@/views/LoginPage.vue'
import RegisterPage from '@/views/RegisterPage.vue'
import TabsPage from '@/views/TabsPage.vue'
import CataloguePage from '@/views/CataloguePage.vue'
import ScanPage from '@/views/ScanPage.vue'
import ProfilePage from '@/views/ProfilePage.vue'

const routes = [
  {
    path: '/',
    redirect: '/login',
  },

  {
    path: '/login',
    component: LoginPage,
  },

  {
    path: '/register',
    component: RegisterPage,
  },

  {
    path: '/tabs',
    component: TabsPage,
    children: [
      {
        path: '',
        redirect: '/tabs/home',
      },

      {
        path: 'home',
        component: CataloguePage,
      },

      {
        path: 'scan',
        component: ScanPage,
      },

      {
        path: 'profile',
        component: ProfilePage,
      },
    ],

    meta: {
      requiresAuth: true,
    },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !auth.currentUser) {
    return '/login'
  }

  if (
    (to.path === '/login' || to.path === '/register') &&
    auth.currentUser
  ) {
    return '/tabs/home'
  }

  return true
})

export default router