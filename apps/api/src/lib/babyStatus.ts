export function computeBabyStatus(data: {
  temperature?: number
  feedCount: number
  wetDiapers?: number
}): 'GOOD' | 'OBSERVE' | 'DANGER' {
  const { temperature, feedCount, wetDiapers } = data

  if (
    (temperature !== undefined && (temperature > 38 || temperature < 36)) ||
    feedCount < 3 ||
    (wetDiapers !== undefined && wetDiapers === 0)
  ) {
    return 'DANGER'
  }

  if (
    (temperature !== undefined && temperature >= 37.5 && temperature <= 38) ||
    feedCount < 6 ||
    (wetDiapers !== undefined && wetDiapers < 4)
  ) {
    return 'OBSERVE'
  }

  return 'GOOD'
}
