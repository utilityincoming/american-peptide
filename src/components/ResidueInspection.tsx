'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

function useInspectionState() {
  const [selected, setSelected] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  function select(index: number) {
    setHovered(null)
    setSelected(index)
  }
  return { selected, active: hovered ?? selected, select, hover: setHovered }
}

const Inspection = createContext<ReturnType<typeof useInspectionState> | null>(null)

export function ResidueInspectionProvider({ children }: { children: ReactNode }) {
  return <Inspection.Provider value={useInspectionState()}>{children}</Inspection.Provider>
}

export function useResidueInspection() {
  const shared = useContext(Inspection)
  const local = useInspectionState()
  return shared ?? local
}
