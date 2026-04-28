"use client"

import dynamic from "next/dynamic"

const SubBasinMapDynamic = dynamic(
  () => import("@/components/projects/sub-basin-map").then((m) => m.SubBasinMap),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-xl bg-muted" /> },
)

export function SubBasinMapClient(props: { hybCode: string; center: [number, number]; subBasinName: string }) {
  return <SubBasinMapDynamic {...props} />
}
