export type TrafficUnit = 'GB' | 'GiB';

export const GB_BYTES = 1_000_000_000;
export const GIB_BYTES = 1_073_741_824;
const MIB_BYTES = 1_048_576;
const DECIMAL_STEP_BYTES = 10_000_000; // 0.01 GB

export function trafficUnitFromLimitBytes(bytes?: number | null): TrafficUnit {
  if (bytes == null || !Number.isSafeInteger(bytes) || bytes <= 0) return 'GB';
  if (bytes % GIB_BYTES === 0) return 'GiB';
  if (bytes % GB_BYTES === 0) return 'GB';
  if (bytes % MIB_BYTES === 0 && bytes % DECIMAL_STEP_BYTES !== 0) return 'GiB';
  if (
    bytes % DECIMAL_STEP_BYTES !== 0 &&
    Math.round(Number((bytes / GIB_BYTES).toFixed(2)) * GIB_BYTES) === bytes
  ) {
    return 'GiB';
  }
  return 'GB';
}

export function resolveAggregateTrafficUnit(limits: Array<number | null | undefined>): TrafficUnit {
  let binary = 0;
  let decimal = 0;
  for (const limit of limits) {
    if (typeof limit === 'number' && limit > 0) {
      if (trafficUnitFromLimitBytes(limit) === 'GiB') binary++;
      else decimal++;
    }
  }
  return binary > 0 && decimal === 0 ? 'GiB' : 'GB';
}

// Billing traffic uses the node's quota base unit: decimal GB (1,000,000,000)
// for GB/TB quotas, or binary GiB (1,073,741,824) for GiB/TiB quotas. RAM,
// disks and transfer rates keep their existing binary formatting.
export function formatTraffic(bytes = 0, unit: TrafficUnit = 'GB'): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return `0.00 ${unit}`;
  const divisor = unit === 'GiB' ? GIB_BYTES : GB_BYTES;
  return `${(Math.max(0, bytes) / divisor).toFixed(2)} ${unit}`;
}

export function formatNodeTraffic(bytes = 0, trafficLimit?: number | null): string {
  return formatTraffic(bytes, trafficUnitFromLimitBytes(trafficLimit));
}

export function formatTrafficGB(bytes = 0): string {
  return formatTraffic(bytes, 'GB');
}
