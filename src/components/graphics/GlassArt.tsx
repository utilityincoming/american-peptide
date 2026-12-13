import Image from 'next/image'
import { SequenceWave } from './SequenceWave'

export function GlassArt({ sequence }: { sequence?: string }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden rounded-2xl bg-surface-deep ${sequence
      ? 'mb-4 h-32'
      : 'h-40 sm:h-56 lg:h-auto lg:self-stretch'}`}>
      <Image src="/glass-chain.jpg" alt="" fill unoptimized loading="eager"
        className={sequence ? 'object-cover' : 'object-cover object-[62%_center]'} />
      <div className={sequence
        ? 'absolute inset-0 bg-linear-to-r from-black/90 via-black/60 to-transparent'
        : 'absolute inset-0 bg-linear-to-r from-black/90 via-black/60 to-transparent lg:bg-linear-to-t lg:via-transparent'} />
      <SequenceWave sequence={sequence} className={sequence
        ? 'absolute left-[4%] top-1/2 max-h-[85%] w-[52%] -translate-y-1/2'
        : 'absolute left-[4%] top-1/2 w-[52%] -translate-y-1/2 lg:bottom-[6%] lg:left-[6%] lg:top-auto lg:w-[88%] lg:translate-y-0'} />
    </div>
  )
}
