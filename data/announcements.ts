export interface AnnouncementMeeting {
  title: string
  dateRange: string
  monthYear: string
}

export interface AnnouncementData {
  id?: string
  eyebrow: string
  title: string
  description: string
  meetings: AnnouncementMeeting[]
  buttonText: string
  buttonHref: string
}

export const initialAnnouncement: AnnouncementData = {
  id: 'duyuru-1',
  eyebrow: 'Son duyuru',
  title: 'Yeni dönem buluşması',
  description: 'Yeni dönem planını birlikte şekillendirmek için fikirlerinle aramıza katıl.',
  meetings: [
    {
      title: '1. Buluşma',
      dateRange: '16–18',
      monthYear: 'EKİM 2026'
    },
    {
      title: '2. Buluşma',
      dateRange: '30 EKİM – 1 KASIM',
      monthYear: '2026'
    }
  ],
  buttonText: 'Bilgi al ↗',
  buttonHref: 'mailto:info@young-professionals.eu'
}

export function ensureAnnouncementsList(
  announcement?: AnnouncementData | null,
  announcements?: AnnouncementData[] | null
): AnnouncementData[] {
  const source =
    Array.isArray(announcements) && announcements.length > 0
      ? announcements
      : announcement
        ? [announcement]
        : [initialAnnouncement]

  return source.map((a, idx) => ({
    id: a.id || `duyuru-${idx + 1}`,
    eyebrow: a.eyebrow || '',
    title: a.title || '',
    description: a.description || '',
    meetings: Array.isArray(a.meetings) ? a.meetings : [],
    buttonText: a.buttonText || 'Bilgi al ↗',
    buttonHref: a.buttonHref || 'mailto:info@young-professionals.eu'
  }))
}
