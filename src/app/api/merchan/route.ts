import { NextResponse } from 'next/server'
import { getStoreProducts } from '@/infrastructure/supabase/StoreRepository'
import { withApi } from '@/lib/apiError'

export const GET = withApi(async () => {
  const products = await getStoreProducts()
  return NextResponse.json(
    { products },
    {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    }
  )
})
