import { sendGAEvent } from '@next/third-parties/google'

type ReferralPlacement = 'vendor-review' | 'resource-hub' | 'recent'

export function trackReferralAction(
  name: 'partner_code_copied' | 'partner_redirect_clicked',
  placement: ReferralPlacement,
) {
  if (!process.env.NEXT_PUBLIC_GA_ID || navigator.doNotTrack === '1' ||
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return
  sendGAEvent('event', name, {
    partner: 'amino-club',
    source_page: placement === 'vendor-review' ? '/vendors/amino-club' : '/buy',
    placement,
  })
}
