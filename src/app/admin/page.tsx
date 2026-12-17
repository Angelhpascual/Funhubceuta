import { requireAdminPage } from '@/infrastructure/admin/auth'
import { getAdminStats } from '@/infrastructure/supabase/AdminStatsRepository'
import { AdminDashboard } from '@/features/admin/AdminDashboard'
import { getAppEnv } from '@/lib/appEnv'

export default async function AdminPage() {
  await requireAdminPage()
  const stats = await getAdminStats()
  return <AdminDashboard stats={stats} isProduction={getAppEnv() === 'production'} />
}
