import { verifyAdminSession } from '~/server/utils/auth'
import { parseBulkStopsText } from '~/utils/cityGuides'
import type { CityStop } from '~/types'

interface ExtractedTripData {
  city?: string
  stops: CityStop[]
  food: string[]
  prayerPlaces: string[]
  institutions: string[]
}

function parseTripTextLocally(rawText: string): ExtractedTripData {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  let currentSection: 'stops' | 'food' | 'prayer' | 'institutions' = 'stops'
  const stopLines: string[] = []
  const food: string[] = []
  const prayerPlaces: string[] = []
  const institutions: string[] = []

  for (const line of lines) {
    const lower = line.toLowerCase()

    // Detect section headers
    if (
      /^(?:gezilecek|duraklar|güzerg[aâ]h|sehenswürdigkeiten|places|route|program)/i.test(lower) &&
      line.length < 60
    ) {
      currentSection = 'stops'
      continue
    }
    if (
      /^(?:yemek|restoran|lezzet|kafe|cafe|essen|food|kahvaltı)/i.test(lower) &&
      line.length < 60
    ) {
      currentSection = 'food'
      continue
    }
    if (
      /^(?:cami|namaz|mescit|moschee|prayer|ibadet)/i.test(lower) &&
      line.length < 60
    ) {
      currentSection = 'prayer'
      continue
    }
    if (
      /^(?:kurum|dernek|vakıf|institutionen|institutions)/i.test(lower) &&
      line.length < 60
    ) {
      currentSection = 'institutions'
      continue
    }

    const cleaned = line.replace(/^(?:\d+[.)]\s*|[-•*–—]\s+)/, '').trim()
    if (!cleaned || cleaned.length < 2) continue

    if (currentSection === 'food') {
      food.push(cleaned)
    } else if (currentSection === 'prayer') {
      prayerPlaces.push(cleaned)
    } else if (currentSection === 'institutions') {
      institutions.push(cleaned)
    } else {
      stopLines.push(line)
    }
  }

  return {
    stops: parseBulkStopsText(stopLines.join('\n')),
    food,
    prayerPlaces,
    institutions
  }
}

async function parseTripWithGemini(pdfBuffer: Buffer, apiKey: string): Promise<ExtractedTripData | null> {
  const base64Pdf = pdfBuffer.toString('base64')
  const prompt = `Extrahiere aus diesem Reise-PDF alle strukturierten Reisedaten als reines JSON-Objekt (ohne Markdown-Codeblock) mit exakt diesen Feldern:
{
  "city": "Name der Stadt oder Reise (falls erkennbar, sonst leerer String)",
  "stops": [{ "name": "Ortsname", "note": "Kurze Beschreibung/Kategorie (optional)", "href": "Google Maps Link falls vorhanden (optional)" }],
  "food": ["Restaurant oder Café Name"],
  "prayerPlaces": ["Moschee oder Gebetsraum Name"],
  "institutions": ["Institution oder Verein Name"]
}
Gib nur valides JSON zurück.`

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: base64Pdf
                }
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    }
  )

  if (!res.ok) {
    return null
  }

  const data: any = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) return null

  try {
    const parsed = JSON.parse(text)
    return {
      city: typeof parsed.city === 'string' ? parsed.city.trim() : '',
      stops: Array.isArray(parsed.stops) ? parsed.stops : [],
      food: Array.isArray(parsed.food) ? parsed.food : [],
      prayerPlaces: Array.isArray(parsed.prayerPlaces) ? parsed.prayerPlaces : [],
      institutions: Array.isArray(parsed.institutions) ? parsed.institutions : []
    }
  } catch {
    return null
  }
}

export default defineEventHandler(async (event) => {
  verifyAdminSession(event)

  const formData = await readMultipartFormData(event)
  const filePart = formData?.find((part) => part.name === 'file' && part.data)

  if (!filePart || !filePart.data) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Lütfen bir PDF dosyası yükleyin.'
    })
  }

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim()
  if (geminiApiKey) {
    try {
      const aiResult = await parseTripWithGemini(Buffer.from(filePart.data), geminiApiKey)
      if (aiResult) {
        return {
          success: true,
          source: 'gemini',
          extracted: aiResult
        }
      }
    } catch {
      // Fallback to local parser if Gemini fails or hits free tier limit
    }
  }

  try {
    const { extractText } = await import('unpdf')
    const { text } = await extractText(new Uint8Array(filePart.data), { mergePages: true })
    const rawText = Array.isArray(text) ? text.join('\n') : String(text || '')

    if (!rawText.trim()) {
      throw createError({
        statusCode: 422,
        statusMessage:
          'PDF içinden okunabilir metin çıkarılamadı (taranmış görsel PDF olabilir).'
      })
    }

    const extracted = parseTripTextLocally(rawText)
    return {
      success: true,
      source: 'local-pdf',
      extracted,
      rawPreview: rawText.slice(0, 600)
    }
  } catch (err: any) {
    if (err?.statusCode) throw err
    throw createError({
      statusCode: 500,
      statusMessage: 'PDF okunurken bir hata oluştu: ' + (err?.message || 'Bilinmeyen hata')
    })
  }
})
