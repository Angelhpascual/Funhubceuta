import { StoreHero } from '@/features/store/StoreHero'
import { StoreContentSkeleton } from '@/features/store/StoreContentSkeleton'

export default function Loading() {
  return (
    <div className="page">
      <StoreHero />
      <StoreContentSkeleton />
    </div>
  )
}
