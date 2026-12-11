import { getTransfers } from '@/lib/serverFetches'
import TransfersClient from './TransfersClient'

export const revalidate = 300

export default async function TransfersPage() {
  const transfers = await getTransfers()
  return <TransfersClient transfers={transfers} />
}
