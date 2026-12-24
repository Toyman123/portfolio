import { defineConfig, loadEnv } from 'vite'
// Link previews need the full web address. Vercel supplies it when it builds; elsewhere set SITE_URL.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const site = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
  return {
    // Keeps light-dark() as written, so the paper sections and focus rings are right in the dark theme.
    build: { cssTarget: ['chrome123', 'safari17.5', 'firefox120'] },
    plugins: [{ name: 'site-address', transformIndexHtml: (html: string) => html.replaceAll('__SITE__', site) }],
  }
})
