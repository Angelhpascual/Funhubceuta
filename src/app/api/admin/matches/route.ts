import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { MatchesSupabaseRepository } from '@/infrastructure/supabase/MatchesSupabaseRepository'
import { checkAdminAuth, unauthorizedResponse } from '@/infrastructure/admin/auth'
import { weekdayOf } from '@/lib/weekday'
import { withApi } from '@/lib/apiError'

const repo = new MatchesSupabaseRepository()

export const PATCH = withApi(async (req: NextRequest) => {
  if (!(await checkAdminAuth())) return unauthorizedResponse()
  const { id, date, time } = await req.json()
  if (!id || !date) return NextResponse.json({ error: 'id and date required' }, { status: 400 })

  await repo.updateMatchSchedule(id, date, time ?? '', weekdayOf(date))

  revalidatePath('/')
  revalidatePath('/partidos')

  return NextResponse.json({ ok: true })
})
