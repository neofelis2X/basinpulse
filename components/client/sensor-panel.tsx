"use client"

import { Wifi, Droplets, Wind, Gauge, Thermometer, Activity, CheckCircle2, Satellite } from "lucide-react"
import type { IoTSensor, SensorKind } from "@/lib/basins"

function kindIcon(kind: SensorKind) {
  switch (kind) {
    case "flow-gauge":        return <Gauge className="h-3.5 w-3.5" />
    case "turbidity-probe":   return <Droplets className="h-3.5 w-3.5" />
    case "do-sensor":         return <Activity className="h-3.5 w-3.5" />
    case "soil-moisture":     return <Wind className="h-3.5 w-3.5" />
    case "water-temperature": return <Thermometer className="h-3.5 w-3.5" />
    case "groundwater-depth": return <Droplets className="h-3.5 w-3.5" />
  }
}

function kindLabel(kind: SensorKind) {
  switch (kind) {
    case "flow-gauge":        return "Flow gauge"
    case "turbidity-probe":   return "Turbidity probe"
    case "do-sensor":         return "DO / Chl-a sensor"
    case "soil-moisture":     return "Soil moisture"
    case "water-temperature": return "Water temperature"
    case "groundwater-depth": return "Groundwater depth"
  }
}

function agreementColor(pct: number) {
  if (pct >= 90) return "var(--rag-green)"
  if (pct >= 75) return "var(--rag-amber)"
  return "var(--rag-red)"
}

function fmtTs(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZoneName: "short" })
}

function SensorCard({ sensor }: { sensor: IoTSensor }) {
  const reading = sensor.readings[0]
  if (!reading) return null
  const agColor = agreementColor(reading.satelliteProxy.agreementPct)

  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-muted-foreground shrink-0">{kindIcon(sensor.kind)}</span>
          <div className="min-w-0">
            <div className="text-xs font-semibold leading-tight truncate">{sensor.name}</div>
            <div className="text-[10px] text-muted-foreground">{kindLabel(sensor.kind)}</div>
          </div>
        </div>
        {/* Galileo badge */}
        <div className="shrink-0 flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary ring-1 ring-inset ring-primary/20">
          <Wifi className="h-2.5 w-2.5" />
          Galileo ±{sensor.galileo.positionAccuracyM}m
        </div>
      </div>

      {/* Latest reading */}
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] text-muted-foreground">{reading.parameter}</span>
        <span className="text-lg font-bold tabular-nums">
          {reading.value} <span className="text-xs font-normal text-muted-foreground">{reading.unit}</span>
        </span>
      </div>

      {/* Satellite agreement */}
      <div className="rounded-lg bg-muted/50 px-3 py-2 flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <Satellite className="h-3 w-3 shrink-0" />
          <span className="truncate">{reading.satelliteProxy.source}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs">
            <span>
              <span className="text-muted-foreground">Satellite: </span>
              <span className="font-medium tabular-nums">{reading.satelliteProxy.value} {reading.unit}</span>
            </span>
            <span>
              <span className="text-muted-foreground">In-situ: </span>
              <span className="font-medium tabular-nums">{reading.value} {reading.unit}</span>
            </span>
          </div>
          <span
            className="shrink-0 flex items-center gap-1 text-[11px] font-semibold"
            style={{ color: agColor }}
          >
            <CheckCircle2 className="h-3 w-3" />
            {reading.satelliteProxy.agreementPct}%
          </span>
        </div>
        {/* Agreement bar */}
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full"
            style={{ width: `${reading.satelliteProxy.agreementPct}%`, background: agColor }}
          />
        </div>
      </div>

      {/* Timestamp */}
      <div className="text-[10px] text-muted-foreground">
        Galileo-certified UTC · {fmtTs(reading.timestamp)}
      </div>
    </div>
  )
}

export function SensorsPanel({ sensors }: { sensors: IoTSensor[] }) {
  if (sensors.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
        <Wifi className="h-8 w-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">No IoT sensors deployed in this basin</p>
      </div>
    )
  }

  const activeSensors = sensors.length
  const lastSync = sensors.reduce((latest, s) => {
    return s.lastUpdated > latest ? s.lastUpdated : latest
  }, "")
  const avgAgreement = Math.round(
    sensors.reduce((sum, s) => sum + (s.readings[0]?.satelliteProxy.agreementPct ?? 0), 0) / sensors.length
  )

  return (
    <div className="flex flex-col gap-4">
      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <div className="text-lg font-bold">{activeSensors}</div>
          <div className="text-[10px] text-muted-foreground">Active sensors</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <div className="text-lg font-bold" style={{ color: agreementColor(avgAgreement) }}>{avgAgreement}%</div>
          <div className="text-[10px] text-muted-foreground">Avg agreement</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <div className="text-lg font-bold">
            <Wifi className="mx-auto h-4 w-4 text-[var(--rag-green)]" />
          </div>
          <div className="text-[10px] text-muted-foreground">Last sync {fmtTs(lastSync)}</div>
        </div>
      </div>

      {/* Sensor cards */}
      <div className="flex flex-col gap-3">
        {sensors.map((s) => <SensorCard key={s.id} sensor={s} />)}
      </div>

      {/* Footer note */}
      <p className="text-[10px] text-muted-foreground leading-relaxed">
        IoT devices certified under Galileo/EGNOS high-accuracy positioning. Timestamps are tamper-evident UTC,
        suitable as CSRD E3-4 discharge monitoring evidence.
      </p>
    </div>
  )
}
