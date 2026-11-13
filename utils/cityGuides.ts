import type { CityGuide, CityGuidesData, CityPrayerPlace, CityStop } from '~/types'

export function ensureCityTrips(cityGuides?: CityGuidesData | null): CityGuide[] {
  if (!cityGuides) return []

  if (Array.isArray(cityGuides.trips) && cityGuides.trips.length > 0) {
    return cityGuides.trips.map((trip) => ({
      ...trip,
      stops: Array.isArray(trip.stops) ? trip.stops : [],
      food: Array.isArray(trip.food) ? trip.food : [],
      prayerPlaces: Array.isArray(trip.prayerPlaces) ? trip.prayerPlaces : [],
      institutions: Array.isArray(trip.institutions) ? trip.institutions : []
    }))
  }

  // Migrate legacy Hamburg & Frankfurt fields automatically
  const legacyTrips: CityGuide[] = []

  if (
    (cityGuides.hamburgStops && cityGuides.hamburgStops.length) ||
    (cityGuides.hamburgFood && cityGuides.hamburgFood.length) ||
    (cityGuides.hamburgMosques && cityGuides.hamburgMosques.length)
  ) {
    legacyTrips.push({
      id: 'hamburg',
      name: 'Hamburg',
      country: 'ALMANYA · ŞEHİR REHBERİ',
      subtitle: 'Liman, şehir merkezi, kültür ve lezzet durakları',
      description: 'Duraklar şehir merkezinden liman ve HafenCity yönüne doğru düzenlendi.',
      coverImage:
        'https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/HamburgSpeicherstadt.jpg/1280px-HamburgSpeicherstadt.jpg',
      coverAlt: 'Hamburg Speicherstadt gece manzarası',
      mapsQueryUrl: 'https://www.google.com/maps/search/?api=1&query=Hamburg',
      placesIntro: 'Her durağa dokunarak Google Haritalar’da açabilirsiniz.',
      instagramUrl: '',
      stops: cityGuides.hamburgStops || [],
      food: cityGuides.hamburgFood || [],
      prayerPlaces: cityGuides.hamburgMosques || [],
      institutions: cityGuides.hamburgInstitutions || []
    })
  }

  if (
    (cityGuides.frankfurtStops && cityGuides.frankfurtStops.length) ||
    (cityGuides.frankfurtFood && cityGuides.frankfurtFood.length) ||
    (cityGuides.frankfurtPrayer && cityGuides.frankfurtPrayer.length)
  ) {
    legacyTrips.push({
      id: 'frankfurt',
      name: 'Frankfurt',
      country: 'ALMANYA · ŞEHİR REHBERİ',
      subtitle: 'Main Nehri, kültür, etkinlik ve lezzet durakları',
      description: 'Main Nehri çevresindeki gezi, yemek, kurum ve namaz imkânları düzenlendi.',
      coverImage:
        'https://upload.wikimedia.org/wikipedia/commons/1/1c/Frankfurt_am_Main_2011_Skyline_origres.jpg',
      coverAlt: 'Frankfurt silüeti ve Main Nehri gece manzarası',
      mapsQueryUrl: 'https://www.google.com/maps/search/?api=1&query=Frankfurt',
      placesIntro: 'Frankfurt gezi durakları ve öne çıkan etkinlikler aşağıda sıralanmıştır.',
      instagramUrl: '',
      stops: cityGuides.frankfurtStops || [],
      food: cityGuides.frankfurtFood || [],
      prayerPlaces: cityGuides.frankfurtPrayer || [],
      institutions: cityGuides.frankfurtInstitutions || []
    })
  }

  return legacyTrips
}

export function getStopMapHref(stop: CityStop, cityName = ''): string {
  if (stop.href && stop.href.trim()) {
    return stop.href.trim()
  }
  const query = stop.query?.trim() || `${stop.name} ${cityName}`.trim()
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

export function getPlaceMapHref(place: CityPrayerPlace | string, cityName = ''): string {
  if (typeof place !== 'string' && place.href && place.href.trim()) {
    return place.href.trim()
  }
  const name = typeof place === 'string' ? place : place.name
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${cityName}`.trim())}`
}

export function getPlaceName(place: CityPrayerPlace | string): string {
  return typeof place === 'string' ? place : place.name
}

export function parseBulkStopsText(rawText: string): CityStop[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const stops: CityStop[] = []

  for (const rawLine of lines) {
    // Strip leading bullets or numbering like "01.", "1)", "-", "•", "*"
    let line = rawLine.replace(/^(?:\d+[.)]\s*|[-•*–—]\s+)/, '').trim()
    if (!line) continue

    // Extract any embedded http(s) URL
    let href = ''
    const urlMatch = line.match(/https?:\/\/\S+/i)
    if (urlMatch) {
      href = urlMatch[0].replace(/[),.;]+$/, '')
      line = line.replace(urlMatch[0], '').trim()
    }

    // Split by pipe "|" or " - " or " — "
    let name = line
    let note = ''

    if (line.includes('|')) {
      const parts = line
        .split('|')
        .map((p) => p.trim())
        .filter(Boolean)
      name = parts[0] || ''
      note = parts[1] || ''
    } else if (/\s+[-–—]\s+/.test(line)) {
      const parts = line.split(/\s+[-–—]\s+/)
      name = (parts[0] || '').trim()
      note = parts.slice(1).join(' - ').trim()
    }

    if (name) {
      stops.push({
        name,
        ...(note ? { note } : {}),
        ...(href ? { href } : {})
      })
    }
  }

  return stops
}
