export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  UPDATE_PASSWORD: '/update-password',
  DASHBOARD: '/dashboard',
  ABOUT: '/about',
  CONTACT: '/contact',
  BLOG: '/blog',
  PRIVACY: '/privacy',
  TERMS: '/terms',
  COOKIES: '/cookies',
  SECURITY: '/security',
  MOBILE_APP: '/app',
} as const;

export function getSignupState(plan?: string, interval: 'monthly' | 'annual' = 'monthly') {
  return { mode: 'signup' as const, plan, interval };
}

export function getLoginState() {
  return { mode: 'login' as const };
}
