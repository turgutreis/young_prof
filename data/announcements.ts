export interface AnnouncementMeeting {
  title: string
  dateRange: string
  monthYear: string
}

export interface AnnouncementData {
  id?: string
  kind?: 'urgent' | 'general'
  image?: string
  active?: boolean
  eyebrow: string
  title: string
  description: string
  meetings: AnnouncementMeeting[]
  buttonText: string
  buttonHref: string
}

export const initialAnnouncement: AnnouncementData = {
  id: 'duyuru-1',
  kind: 'urgent',
  active: true,
  image: '',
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

export const initialGeneralAnnouncement: AnnouncementData = {
  id: 'duyuru-genel-1',
  kind: 'general',
  active: true,
  image: '',
  eyebrow: 'Genel duyuru',
  title: 'Young Professionals 2026–27 Dönemi',
  description: 'Güncel sohbet müfredatı, yeni okuma planı kitapları ve şehir rehberleriyle yeni döneme hazırız.',
  meetings: [],
  buttonText: 'Kütüphaneyi incele →',
  buttonHref: '#kutuphane'
}

export function ensureAnnouncementsList(
  announcement?: AnnouncementData | null,
  announcements?: AnnouncementData[] | null
): AnnouncementData[] {
  let source: AnnouncementData[]

  if (Array.isArray(announcements) && announcements.length > 0) {
    source = announcements
  } else if (announcement) {
    source = [
      { ...announcement, kind: announcement.kind || 'urgent', active: announcement.active !== false },
      initialGeneralAnnouncement
    ]
  } else {
    source = [initialAnnouncement, initialGeneralAnnouncement]
  }

  return source.map((a, idx) => ({
    id: a.id || `duyuru-${idx + 1}`,
    kind: a.kind || (idx === 0 ? 'urgent' : 'general'),
    image: a.image || '',
    active: a.active !== false,
    eyebrow: a.eyebrow || '',
    title: a.title || '',
    description: a.description || '',
    meetings: Array.isArray(a.meetings) ? a.meetings : [],
    buttonText: a.buttonText || 'Bilgi al ↗',
    buttonHref: a.buttonHref || 'mailto:info@young-professionals.eu'
  }))
}
