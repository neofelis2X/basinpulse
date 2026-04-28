"use client"

import { useEffect, useRef } from "react"

interface SubBasinMapProps {
  hybCode: string
  center: [number, number]
  subBasinName: string
}

export function SubBasinMap({ hybCode, center, subBasinName }: SubBasinMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    // Guard against StrictMode double-invoke — Leaflet sets _leaflet_id on init
    if ((el as HTMLDivElement & { _leaflet_id?: number })._leaflet_id) return

    let map: import("leaflet").Map | null = null

    async function init() {
      const L = (await import("leaflet")).default

      if (!el || (el as HTMLDivElement & { _leaflet_id?: number })._leaflet_id) return

      // Fix default marker icon paths for bundlers
      // @ts-expect-error private
      delete L.Icon.Default.prototype._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      })

      map = L.map(el, {
        zoomControl: true,
        scrollWheelZoom: false,
        attributionControl: true,
      })

      // ESRI World Imagery — satellite tiles, no API key required
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          attribution:
            "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, USDA FSA, USGS, Aerogrid, IGN, IGP, and the GIS User Community",
          maxZoom: 18,
        },
      ).addTo(map)

      // Label overlay (roads + place names on top of satellite)
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 18, opacity: 0.7 },
      ).addTo(map)

      // Load HydroBASINS polygon
      try {
        const res = await fetch(`/hydrobasins/${hybCode}.geojson`)
        if (res.ok) {
          const geojson = await res.json()
          const layer = L.geoJSON(geojson, {
            style: {
              color: "#38bdf8",
              weight: 2.5,
              opacity: 1,
              fillColor: "#38bdf8",
              fillOpacity: 0.18,
              dashArray: undefined,
            },
          }).addTo(map)
          map.fitBounds(layer.getBounds(), { padding: [28, 28] })
        } else {
          map.setView([center[1], center[0]], 9)
        }
      } catch {
        map.setView([center[1], center[0]], 9)
      }

      // Custom project marker — bright cyan pin for contrast on satellite
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:14px;height:14px;border-radius:50%;background:#38bdf8;border:3px solid #fff;box-shadow:0 0 0 2px #38bdf8,0 2px 6px rgba(0,0,0,0.5)"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      })

      L.marker([center[1], center[0]], { icon })
        .addTo(map)
        .bindPopup(`<b style="font-size:12px">${subBasinName}</b>`, { maxWidth: 180 })
    }

    init()

    return () => {
      if (map) {
        map.remove()
        map = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hybCode])

  return (
    <>
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
        crossOrigin=""
      />
      <div ref={containerRef} className="h-full w-full rounded-xl" />
    </>
  )
}
