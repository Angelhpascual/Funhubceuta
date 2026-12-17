import { NextResponse } from 'next/server'
import { sendPush, type PushPayload } from '@/infrastructure/push/sendPush'
import { withApi } from '@/lib/apiError'
import { checkAdminAuth, unauthorizedResponse } from '@/infrastructure/admin/auth'

export const POST = withApi(async (request: Request) => {
  if (!(await checkAdminAuth())) return unauthorizedResponse()
  const payload: PushPayload = await request.json()
  return NextResponse.json({ ok: true, ...(await sendPush(payload)) })
})
