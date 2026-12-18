'use client'

import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { Topbar } from '@/components/layout/Topbar'
import { BottomNav } from '@/components/layout/BottomNav'
import { isSSRRoute } from '@/components/layout/nav.config'
import { useHtmlLoader } from '@/hooks/useHtmlLoader'

const InstallModal = dynamic(
  () => import('@/components/ui/InstallModal').then((m) => m.InstallModal),
  { ssr: false }
)

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  useHtmlLoader(pathname)

  if (pathname.startsWith('/admin')) return <>{children}</>

  // Home page: Topbar overlay on desktop; page.tsx handles its own mobile topbar
  if (!isSSRRoute(pathname)) {
    return (
      <>
        <InstallModal />
        <div className="desktop-topbar-overlay">
          <Topbar />
        </div>
        {children}
      </>
    )
  }

  return (
    <div id="app-root">
      <InstallModal />
      <Topbar />
      <div className="scroll-area">{children}</div>
      <BottomNav />
    </div>
  )
}
