import type { ComponentProps } from 'react'

type Props = ComponentProps<'img'> & { src: string; alt: string; width: number; height: number }

// Fixed-size local illustrations already ship in their final format. Preserve
// their dimensions and lazy decoding without loading the image optimizer client.
export default function LocalImage({ alt, ...props }: Props) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt} loading="lazy" decoding="async" {...props} />
}
