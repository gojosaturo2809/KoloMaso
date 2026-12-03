import { createRouter, createWebHistory } from '@ionic/vue-router'
import { auth } from '@/services/firebase'

import LoginPage from '@/views/LoginPage.vue'
import RegisterPage from '@/views/RegisterPage.vue'
import TabsPage from '@/views/TabsPage.vue'
import HomePage from '@/views/HomePage.vue'
import CataloguePage from '@/views/CataloguePage.vue'
import FrameDetailPage from '@/views/FrameDetailPage.vue'
import QuoteRequestPage from '@/views/QuoteRequestPage.vue'
import QuoteRequestsPage from '@/views/QuoteRequestsPage.vue'
import OpticianQuotesPage from '@/views/OpticianQuotesPage.vue'
import ScanPage from '@/views/ScanPage.vue'
import ProfilePage from '@/views/ProfilePage.vue'
import { getAppUser, getUserLandingRoute } from '@/services/users'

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
    path: '/quotes',
    redirect: '/tabs/quotes',
  },



  {
    path: '/optician/quotes',
    component: OpticianQuotesPage,
    meta: {
      requiresAuth: true,
      requiresOptician: true,
    },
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
        component: HomePage,
      },

      {
        path: 'catalogue',
        component: CataloguePage,
      },

      {
        path: 'frame/:id',
        name: 'frame-detail',
        component: FrameDetailPage,
      },

      {
        path: 'quote-request/:frameId',
        component: QuoteRequestPage,
      },

      {
        path: 'quotes',
        component: QuoteRequestsPage,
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
      requiresClient: true,
    },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to) => {
  await auth.authStateReady()
  const currentUser = auth.currentUser

  if (to.meta.requiresAuth && !currentUser) {
    return '/login'
  }

  if (to.meta.requiresOptician) {
    if (!currentUser) {
      return '/login'
    }

    const appUser = await getAppUser(currentUser.uid)
    if (appUser?.role !== 'optician') {
      return '/tabs/home'
    }
  }

  if (to.meta.requiresClient && currentUser) {
    const appUser = await getAppUser(currentUser.uid)
    if (appUser?.role === 'optician') {
      return '/optician/quotes'
    }
  }

  if ((to.path === '/login' || to.path === '/register') && currentUser) {
    return getUserLandingRoute(currentUser)
  }

  return true
})

export default router