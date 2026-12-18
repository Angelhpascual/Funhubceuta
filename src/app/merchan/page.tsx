import { Suspense } from 'react'
import type { Metadata } from 'next'
import { StoreHero } from '@/features/store/StoreHero'
import StorePage from '@/features/store/StorePage'
import { StoreContentSkeleton } from '@/features/store/StoreContentSkeleton'

export const metadata: Metadata = {
  title: 'Tienda | AD Ceuta FC Info',
  description:
    'Camisetas, equipaciones y merchandising oficial del AD Ceuta FC. Viste los colores caballas.',
}

export default function Page() {
  return (
    <div className="page">
      {/* Renders immediately — no await */}
      <StoreHero />

      {/* Client component with internal loading state; Suspense acts as boundary */}
      <Suspense fallback={<StoreContentSkeleton />}>
        <StorePage />
      </Suspense>
    </div>
  )
}
