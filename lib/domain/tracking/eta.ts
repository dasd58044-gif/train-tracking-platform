export function calculateRailEtaMinutes(
  progressKm: number | null,
  targetKm: number | null,
  rollingSpeedKmh: number | null,
  scheduledDwellMinutes = 0,
): number | null {
  if (
    progressKm === null ||
    targetKm === null ||
    rollingSpeedKmh === null ||
    !Number.isFinite(progressKm) ||
    !Number.isFinite(targetKm) ||
    !Number.isFinite(rollingSpeedKmh) ||
    !Number.isFinite(scheduledDwellMinutes) ||
    progressKm < 0 ||
    targetKm < progressKm ||
    rollingSpeedKmh <= 0 ||
    rollingSpeedKmh > 180 ||
    scheduledDwellMinutes < 0 ||
    scheduledDwellMinutes > 1440
  ) {
    return null;
  }

  const travelMinutes = ((targetKm - progressKm) / rollingSpeedKmh) * 60;
  return Math.max(0, Math.round(travelMinutes + scheduledDwellMinutes));
}