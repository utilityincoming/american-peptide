import { floorFilters, type DiscoveryFields } from '@/lib/catalog-discovery'

export default function CatalogFloor({ floor, plain }: Pick<DiscoveryFields, 'floor'> & { plain?: boolean }) {
  const tier = floorFilters.find(([key]) => key === floor)
  if (!tier) return null
  if (plain) {
    return <span data-floor={floor}>Evidence floor · {tier[1]}</span>
  }
  return (
    <span data-floor={floor} className="mt-1.5 block w-fit rounded bg-[#d9f4e9] px-2 py-1 font-sans text-xs leading-tight font-medium text-[#075c4d] data-[floor=preclinical]:bg-[#ffebd8] data-[floor=preclinical]:text-[#863d1f]">
      Evidence floor · {tier[1]}
    </span>
  )
}
