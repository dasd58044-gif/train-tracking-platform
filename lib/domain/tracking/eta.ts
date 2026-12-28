export function calculateRailEtaMinutes(
  progressKm: number | null,
  targetKm: number | null,
  rollingSpeedKmh: number | null,
): number | null {
  if (
    progressKm === null ||
    targetKm === null ||
    rollingSpeedKmh === null ||
    !Number.isFinite(progressKm) ||
    !Number.isFinite(targetKm) ||
    !Number.isFinite(rollingSpeedKmh) ||
    progressKm < 0 ||
    targetKm < progressKm ||
    rollingSpeedKmh <= 0 ||
    rollingSpeedKmh > 180
  ) {
    return null;
  }

  return Math.max(0, Math.round(((targetKm - progressKm) / rollingSpeedKmh) * 60));
}