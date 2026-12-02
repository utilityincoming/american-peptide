'use client'

import type { ComponentPropsWithoutRef } from 'react'
import { trackReferralAction } from '@/lib/referralActions'

export function ReviewPartnerLink(props: ComponentPropsWithoutRef<'a'>) {
  return <a {...props} onClick={() => trackReferralAction('partner_redirect_clicked', 'vendor-review')} />
}
