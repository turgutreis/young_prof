<template>
  <div class="appleApp" id="top">
    <!-- 1. Sticky Frosted-Glass Header -->
    <header :class="['appleHeader', { 'is-scrolled': isScrolled }]">
      <div class="appleHeaderInner">
        <button
          type="button"
          class="appleBrand"
          aria-label="Young Professionals ana sayfa"
          @click="setActiveTab('curriculum')"
        >
          <img src="/young-professionals-logo.png" alt="Young Professionals" />
          <span>Young Professionals</span>
        </button>

        <nav class="appleDesktopNav" aria-label="Ana bölümler">
          <button
            v-for="tab in navTabs"
            :key="tab.id"
            type="button"
            :class="['appleNavTab', { active: activeTab === tab.id }]"
            @click="setActiveTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        </nav>

        <div class="appleHeaderActions">
          <NuxtLink to="/admin" class="appleAdminLink" title="Yönetici Paneli">
            Admin
          </NuxtLink>
        </div>
      </div>

      <!-- Mobile Scrollable Tab Strip -->
      <nav class="appleMobileNav" aria-label="Mobil bölümler">
        <button
          v-for="tab in navTabs"
          :key="`mob-${tab.id}`"
          type="button"
          :class="['appleMobileTab', { active: activeTab === tab.id }]"
          @click="setActiveTab(tab.id)"
        >
          {{ tab.label }}
        </button>
      </nav>
    </header>

    <!-- 2. Main Tabbed Stage (Strict 1-Context-Per-Tab) -->
    <main class="appleMain">
      <!-- TAB 1: MÜFREDAT -->
      <section v-if="activeTab === 'curriculum'" class="appleSection" aria-label="Müfredat">
        <!-- Duyurular Carousel Slider (Son Duyuru + Genel Duyurular) -->
        <div
          v-if="showAnnouncementBanner && activeAnnouncements.length > 0"
          class="appleCarousel"
          @mouseenter="sliderPaused = true"
          @mouseleave="sliderPaused = false"
          @focusin="sliderPaused = true"
          @focusout="sliderPaused = false"
          @touchstart.passive="onSliderTouchStart"
          @touchend.passive="onSliderTouchEnd"
        >
          <button
            type="button"
            class="appleSpotlightClose"
            aria-label="Duyuruları gizle"
            title="Gizle"
            @click="showAnnouncementBanner = false"
          >
            ✕
          </button>

          <div class="appleCarouselViewport">
            <div
              class="appleCarouselTrack"
              :style="{ transform: `translateX(-${safeSlideIdx * 100}%)` }"
            >
              <div
                v-for="(slide, sIdx) in activeAnnouncements"
                :key="slide.id || sIdx"
                :class="[
                  'appleCarouselSlide',
                  slide.kind === 'general' ? 'kind-general' : 'kind-urgent'
                ]"
              >
                <div class="appleSpotlightBody">
                  <div class="appleSpotlightCopy">
                    <span v-if="slide.eyebrow" class="appleSpotlightEyebrow">
                      <span
                        :class="slide.kind === 'general' ? 'appleInfoDot' : 'applePulseDot'"
                      ></span>
                      {{ slide.eyebrow }}
                    </span>
                    <h2>{{ slide.title }}</h2>
                    <p v-if="slide.description">{{ slide.description }}</p>
                  </div>

                  <div
                    v-if="slide.meetings && slide.meetings.length"
                    class="appleSpotlightDates"
                  >
                    <div
                      v-for="(meeting, mIdx) in slide.meetings"
                      :key="mIdx"
                      class="appleDatePill"
                    >
                      <span class="appleDateLabel">{{ meeting.title }}</span>
                      <strong>{{ meeting.dateRange }}</strong>
                      <small v-if="meeting.monthYear">{{ meeting.monthYear }}</small>
                    </div>
                  </div>

                  <img
                    v-if="slide.image"
                    :src="slide.image"
                    :alt="slide.title"
                    class="appleSlideThumb"
                  />

                  <div v-if="slide.buttonHref" class="appleSpotlightCta">
                    <a
                      :href="slide.buttonHref"
                      :target="slide.buttonHref.startsWith('http') ? '_blank' : undefined"
                      rel="noreferrer"
                      class="appleSpotlightBtn"
                      @click="handleAnnouncementCta(slide.buttonHref, $event)"
                    >
                      {{ slide.buttonText || 'Bilgi al ↗' }}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="activeAnnouncements.length > 1" class="appleSliderFooter">
            <div class="appleSliderControls">
              <button
                type="button"
                class="appleSliderArrow"
                aria-label="Önceki duyuru"
                @click="prevSlide"
              >
                ‹
              </button>
              <div class="appleSliderDots" role="tablist" aria-label="Duyurular">
                <button
                  v-for="(ann, idx) in activeAnnouncements"
                  :key="ann.id || idx"
                  type="button"
                  :class="['appleSliderDot', { active: safeSlideIdx === idx }]"
                  :aria-label="`${idx + 1}. duyuru`"
                  :aria-selected="safeSlideIdx === idx"
                  @click="goToSlide(idx)"
                ></button>
              </div>
              <button
                type="button"
                class="appleSliderArrow"
                aria-label="Sonraki duyuru"
                @click="nextSlide"
              >
                ›
              </button>
            </div>
            <span class="appleSliderCounter">
              {{ safeSlideIdx + 1 }} / {{ activeAnnouncements.length }}
            </span>
          </div>
        </div>

        <!-- Müfredat Page Header -->
        <div class="appleSectionHeader">
          <div>
            <h1>Müfredat</h1>
            <p>Sohbet grubunuza göre kategori seçin ve PDF dosyalarına tek tıkla ulaşın.</p>
          </div>
          <button
            v-if="!showAnnouncementBanner && activeAnnouncements.length > 0"
            type="button"
            class="appleRestoreBannerBtn"
            @click="showAnnouncementBanner = true"
          >
            📢 Duyuruları göster
          </button>
        </div>

        <!-- Control Bar: Apple Segmented Control + Spotlight Search -->
        <div class="appleControlBar">
          <div class="appleSegmented" role="tablist" aria-label="Sohbet kategorileri">
            <button
              v-for="step in curriculumSteps"
              :key="step"
              type="button"
              role="tab"
              :aria-selected="openStep === step && !topicSearchQuery.trim()"
              :class="['appleSegmentBtn', { active: openStep === step }]"
              @click="selectStep(step)"
            >
              <span :class="['appleGroupDot', getStepDotClass(step)]"></span>
              <span class="appleSegmentLabel">
                {{ step === 'ÖZEL GÜNLER' ? 'Özel Günler' : `${step} Kategorisi` }}
              </span>
              <span class="appleSegmentCount">{{ getStepCount(step) }}</span>
            </button>
          </div>

          <div class="appleSearchBox">
            <svg class="appleSearchIcon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8" />
              <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
            <input
              v-model="topicSearchQuery"
              type="text"
              placeholder="Tüm konularda ara (örn: İhlas, 23, Namaz)..."
              aria-label="Tüm müfredat konularında ara"
            />
            <button
              v-if="topicSearchQuery"
              type="button"
              class="appleSearchClear"
              aria-label="Aramayı temizle"
              @click="topicSearchQuery = ''"
            >
              ✕
            </button>
          </div>
        </div>

        <!-- Global Search Status Banner -->
        <div v-if="topicSearchQuery.trim()" class="appleSearchStatus">
          <span>
            <strong>{{ displayedTopics.length }}</strong> sonuç bulundu (tüm kategorilerde arandı)
          </span>
          <button type="button" @click="topicSearchQuery = ''">Aramayı temizle</button>
        </div>

        <!-- Content Skeleton while loading initial data -->
        <div v-if="showContentSkeleton" class="appleCurriculumSplit" aria-busy="true">
          <div class="appleTopicMasterCard">
            <div class="appleMasterHeader">
              <span class="skelShimmer skelLine" style="width: 110px; height: 14px;"></span>
              <span class="skelShimmer skelLine" style="width: 50px; height: 12px;"></span>
            </div>
            <div class="appleMasterListBody">
              <div v-for="n in 8" :key="`skel-t-${n}`" class="appleSkelRow">
                <span class="skelShimmer skelBox" style="width: 32px; height: 26px; border-radius: 8px;"></span>
                <span class="skelShimmer skelLine" :style="{ width: `${55 + (n % 3) * 14}%`, height: '14px' }"></span>
                <span class="skelShimmer skelBox" style="width: 48px; height: 20px; border-radius: 9999px;"></span>
              </div>
            </div>
          </div>
          <aside class="appleTopicDetailPane">
            <div class="appleDetailHeader">
              <div class="appleDetailMetaRow">
                <span class="skelShimmer skelBox" style="width: 36px; height: 26px; border-radius: 8px;"></span>
                <span class="skelShimmer skelLine" style="width: 90px; height: 14px;"></span>
              </div>
              <span class="skelShimmer skelLine" style="width: 70%; height: 28px;"></span>
            </div>
            <div class="appleDetailPdfList">
              <div v-for="n in 4" :key="`skel-p-${n}`" class="skelShimmer appleSkelPdfBar"></div>
            </div>
          </aside>
        </div>

        <!-- Adaptive Master-Detail Split View (Desktop Split / Mobile Clean Accordion) -->
        <div v-else-if="displayedTopics.length" class="appleCurriculumSplit">
          <!-- Left Column: Compact Topic List -->
          <div class="appleTopicMasterCard">
            <div class="appleMasterHeader">
              <span>
                {{
                  topicSearchQuery.trim()
                    ? 'Arama Sonuçları'
                    : openStep === 'ÖZEL GÜNLER'
                      ? 'Özel Günler'
                      : `${openStep} Kategorisi`
                }}
              </span>
              <strong>{{ displayedTopics.length }} konu</strong>
            </div>

            <div class="appleMasterListBody">
              <div
                v-for="item in displayedTopics"
                :key="getTopicKey(item)"
                class="appleMasterItem"
              >
                <button
                  type="button"
                  :class="[
                    'appleMasterRow',
                    {
                      'is-selected': activeTopicItem && getTopicKey(activeTopicItem) === getTopicKey(item),
                      'is-expanded': mobileExpandedTopicKey === getTopicKey(item)
                    }
                  ]"
                  @click="handleTopicClick(item)"
                >
                  <span :class="['appleTopicNo', getStepDotClass(item.step)]">
                    {{ item.topic.no }}
                  </span>

                  <div class="appleMasterTitleCol">
                    <span class="appleMasterTitle">{{ item.topic.title }}</span>
                    <span v-if="topicSearchQuery.trim()" class="appleTopicStepTag">
                      {{ item.step === 'ÖZEL GÜNLER' ? 'Özel' : `${item.step} Kat.` }}
                    </span>
                  </div>

                  <div class="appleMasterMeta">
                    <span class="appleFileCountPill">
                      {{ item.topic.files?.length ? `${item.topic.files.length} dosya` : 'Yakında' }}
                    </span>
                    <span class="appleRowChevron" aria-hidden="true">›</span>
                  </div>
                </button>

                <!-- Mobile-only Inline Accordion Drawer -->
                <div
                  v-if="mobileExpandedTopicKey === getTopicKey(item)"
                  class="appleMobileTopicDrawer"
                >
                  <div v-if="item.topic.files && item.topic.files.length" class="applePdfList">
                    <div
                      v-for="file in item.topic.files"
                      :key="file.href"
                      class="applePdfRow"
                      role="button"
                      tabindex="0"
                      @click="openPdf(file)"
                      @keydown.enter.prevent="openPdf(file)"
                    >
                      <span class="applePdfBadge">PDF</span>
                      <span class="applePdfTitle">{{ file.title }}</span>
                      <div class="applePdfActions" @click.stop>
                        <button
                          type="button"
                          class="appleIconBtn"
                          title="Önizle"
                          aria-label="Önizle"
                          @click="openPdf(file)"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>
                        <a
                          :href="getDownloadHref(file.href)"
                          target="_blank"
                          rel="noreferrer"
                          class="appleIconBtn"
                          title="İndir"
                          aria-label="İndir"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                        </a>
                      </div>
                    </div>
                  </div>
                  <div v-else class="appleTopicEmpty">
                    Dosyalar yakında eklenecek
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Column: Sticky Desktop PDF Detail Pane -->
          <aside v-if="activeTopicItem" class="appleTopicDetailPane" aria-label="Konu dosyaları">
            <div class="appleDetailHeader">
              <div class="appleDetailMetaRow">
                <span :class="['appleTopicNo', getStepDotClass(activeTopicItem.step)]">
                  {{ activeTopicItem.topic.no }}
                </span>
                <span class="appleDetailGroupLabel">
                  {{
                    activeTopicItem.step === 'ÖZEL GÜNLER'
                      ? 'Özel Günler'
                      : `${activeTopicItem.step} Kategorisi`
                  }}
                </span>
                <span class="appleFileCountPill">
                  {{
                    activeTopicItem.topic.files?.length
                      ? `${activeTopicItem.topic.files.length} PDF dosyası`
                      : 'Dosya yok'
                  }}
                </span>
              </div>
              <h2>{{ activeTopicItem.topic.title }}</h2>
            </div>

            <div
              v-if="activeTopicItem.topic.files && activeTopicItem.topic.files.length"
              class="appleDetailPdfList"
            >
              <div
                v-for="file in activeTopicItem.topic.files"
                :key="file.href"
                class="appleDetailPdfRow"
                role="button"
                tabindex="0"
                @click="openPdf(file)"
                @keydown.enter.prevent="openPdf(file)"
              >
                <div class="appleDetailPdfInfo">
                  <span class="applePdfBadge">PDF</span>
                  <span class="appleDetailPdfTitle">{{ file.title }}</span>
                </div>

                <div class="appleDetailActions" @click.stop>
                  <button
                    type="button"
                    class="applePreviewPillBtn"
                    @click="openPdf(file)"
                  >
                    Önizle
                  </button>
                  <a
                    :href="getDownloadHref(file.href)"
                    target="_blank"
                    rel="noreferrer"
                    class="appleDownloadPillBtn"
                    title="İndir"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    <span>İndir</span>
                  </a>
                </div>
              </div>
            </div>

            <div v-else class="appleDetailEmpty">
              <span>📄</span>
              <p>Bu konu için PDF dosyaları yakında eklenecek.</p>
            </div>

            <div v-if="displayedTopics.length > 1" class="appleDetailFooter">
              <button
                type="button"
                class="appleDetailNavBtn"
                :disabled="activeTopicIndex <= 0"
                @click="selectRelativeTopic(-1)"
              >
                ← Önceki konu
              </button>
              <span class="appleDetailCounter">
                {{ activeTopicIndex + 1 }} / {{ displayedTopics.length }}
              </span>
              <button
                type="button"
                class="appleDetailNavBtn"
                :disabled="activeTopicIndex >= displayedTopics.length - 1"
                @click="selectRelativeTopic(1)"
              >
                Sonraki konu →
              </button>
            </div>
          </aside>
        </div>

        <div v-else class="appleEmptyState">
          <div class="appleEmptyIcon">🔍</div>
          <h3>Sonuç bulunamadı</h3>
          <p v-if="topicSearchQuery.trim()">
            „{{ topicSearchQuery }}“ aramasıyla eşleşen bir konu veya dosya yok.
          </p>
          <p v-else>Bu kategoride henüz konu bulunmuyor.</p>
          <button
            v-if="topicSearchQuery.trim()"
            type="button"
            class="applePrimaryPillBtn"
            @click="topicSearchQuery = ''"
          >
            Tüm konuları göster
          </button>
        </div>
      </section>

      <!-- TAB 2: KÜTÜPHANE (Apple Books Style) -->
      <section v-else-if="activeTab === 'books'" class="appleSection" aria-label="Kütüphane">
        <div class="appleSectionHeader appleHeaderWithSearch">
          <div>
            <span class="appleEyebrowText">2026–27 OKUMA PLANI</span>
            <h1>Kütüphane</h1>
            <p>Tavsiye edilen kitapları inceleyin ve doğrudan detay sayfasına gidin.</p>
          </div>

          <div class="appleSearchBox">
            <svg class="appleSearchIcon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8" />
              <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
            <input
              v-model="bookSearchQuery"
              type="text"
              placeholder="Kitap veya yazar ara..."
              aria-label="Kitap veya yazar ara"
            />
            <button
              v-if="bookSearchQuery"
              type="button"
              class="appleSearchClear"
              aria-label="Aramayı temizle"
              @click="bookSearchQuery = ''"
            >
              ✕
            </button>
          </div>
        </div>

        <!-- Book Skeleton Grid while loading -->
        <div v-if="showContentSkeleton" class="appleBookGrid" aria-busy="true">
          <div v-for="n in 10" :key="`skel-b-${n}`" class="appleBookCard">
            <div class="appleBookCoverFrame skelShimmer"></div>
            <div class="appleBookMeta" style="display: flex; flex-direction: column; gap: 6px;">
              <span class="skelShimmer skelLine" style="width: 85%; height: 14px;"></span>
              <span class="skelShimmer skelLine" style="width: 55%; height: 12px;"></span>
            </div>
          </div>
        </div>

        <div v-else-if="filteredBooks.length" class="appleBookGrid">
          <a
            v-for="book in filteredBooks"
            :key="`${book.title}-${book.href}`"
            :href="book.href || '#'"
            target="_blank"
            rel="noreferrer"
            class="appleBookCard"
          >
            <div class="appleBookCoverFrame">
              <SkeletonImage :src="book.cover || '/og.png'" :alt="`${book.title} kitap kapağı`" loading="lazy" />
              <span class="appleBookOpenBadge">İncele ↗</span>
            </div>
            <div class="appleBookMeta">
              <h3>{{ book.title }}</h3>
              <p v-if="book.author">{{ book.author }}</p>
            </div>
          </a>
        </div>

        <div v-else class="appleEmptyState">
          <div class="appleEmptyIcon">📚</div>
          <h3>Kitap bulunamadı</h3>
          <p>Aramanızla eşleşen bir kitap bulunamadı.</p>
          <button
            v-if="bookSearchQuery"
            type="button"
            class="applePrimaryPillBtn"
            @click="bookSearchQuery = ''"
          >
            Tüm kitapları göster
          </button>
        </div>
      </section>

      <!-- TAB 3: AKTİVİTELER (Apple Sessions Style) -->
      <section v-else-if="activeTab === 'activities'" class="appleSection" aria-label="Aktiviteler">
        <div class="appleSectionHeader">
          <div>
            <span class="appleEyebrowText">{{ platformsList.length }} ALT PLATFORM</span>
            <h1>Aktiviteler ve Ünite Çalışmaları</h1>
            <p>Grup çalışmaları, atölyeler ve gençlik platformları hakkında güncel bilgiler.</p>
          </div>
        </div>

        <div v-if="showContentSkeleton" class="appleActivityGrid" aria-busy="true">
          <div v-for="n in 4" :key="`skel-a-${n}`" class="appleActivityCard">
            <div class="appleActivityTop">
              <span class="skelShimmer skelBox" style="width: 34px; height: 24px; border-radius: 8px;"></span>
              <span class="skelShimmer skelBox" style="width: 56px; height: 22px; border-radius: 9999px;"></span>
            </div>
            <div class="appleActivityThumb skelShimmer"></div>
            <span class="skelShimmer skelLine" style="width: 72%; height: 18px;"></span>
            <span class="skelShimmer skelLine" style="width: 90%; height: 13px;"></span>
          </div>
        </div>

        <div v-else class="appleActivityGrid">
          <button
            v-for="(platform, index) in platformsList"
            :key="platform"
            type="button"
            class="appleActivityCard"
            @click="openPlatformDetail(platform)"
          >
            <div class="appleActivityTop">
              <span class="appleActivityNum">{{ String(index + 1).padStart(2, '0') }}</span>
              <span
                :class="['appleActivityStatus', { ready: !!platformDetails[platform] }]"
              >
                {{ platformDetails[platform] ? 'Aktif' : 'Yakında' }}
              </span>
            </div>

            <div v-if="platformDetails[platform]?.bannerImage" class="appleActivityThumb">
              <SkeletonImage
                :src="platformDetails[platform].bannerImage"
                :alt="platformDetails[platform].bannerAlt || platform"
                loading="lazy"
              />
            </div>

            <h3>{{ platform }}</h3>
            <p v-if="platformDetails[platform]?.description">
              {{ platformDetails[platform].description }}
            </p>
            <p v-else>
              {{
                platformDetails[platform]
                  ? 'Afiş ve başvuru detaylarını görüntülemek için tıklayın.'
                  : 'Bu platforma ait etkinlikler ve çalışmalar hazırlanıyor.'
              }}
            </p>

            <div class="appleActivityFooter">
              <span>
                {{
                  platformDetails[platform]?.media?.length
                    ? `${platformDetails[platform].media.length} medya · Detayları gör`
                    : platformDetails[platform]
                      ? 'Detayları görüntüle'
                      : 'Bilgi hazırlanıyor'
                }}
              </span>
              <span class="appleActivityArrow">{{ platformDetails[platform] ? '→' : '·' }}</span>
            </div>
          </button>
        </div>
      </section>

      <!-- TAB 4: GEZİ REHBERİ (Apple Maps Guides Style) -->
      <section v-else-if="activeTab === 'routes'" class="appleSection" aria-label="Gezi Rehberi">
        <!-- Overview Grid -->
        <template v-if="!selectedTrip">
          <div class="appleSectionHeader">
            <div>
              <span class="appleEyebrowText">{{ cityTrips.length }} ŞEHİR REHBERİ</span>
              <h1>Gezi Rehberi</h1>
              <p>Kültür, tarih, yemek ve namaz duraklarıyla gençlik gezileri için hazır rotalar.</p>
            </div>
          </div>

          <div v-if="showContentSkeleton" class="appleTripGrid" aria-busy="true">
            <div v-for="n in 2" :key="`skel-trip-${n}`" class="appleTripCard skelShimmer"></div>
          </div>

          <div v-else-if="cityTrips.length" class="appleTripGrid">
            <button
              v-for="trip in cityTrips"
              :key="trip.id"
              type="button"
              class="appleTripCard"
              @click="openTripGuide(trip)"
            >
              <SkeletonImage :src="trip.coverImage || '/og.png'" :alt="trip.coverAlt || trip.name" loading="lazy" />
              <div class="appleTripGradient"></div>
              <div class="appleTripOverlay">
                <div class="appleTripTopRow">
                  <span class="appleTripCountry">{{ trip.country || 'GEZİ REHBERİ' }}</span>
                  <span class="appleTripCountBadge">{{ trip.stops.length }} durak</span>
                </div>
                <div class="appleTripBottomRow">
                  <div>
                    <h2>{{ trip.name }}</h2>
                    <p>{{ trip.subtitle }}</p>
                  </div>
                  <span class="appleTripGoBtn">Rehberi aç →</span>
                </div>
              </div>
            </button>
          </div>

          <div v-else class="appleEmptyState">
            <div class="appleEmptyIcon">🗺️</div>
            <h3>Henüz gezi eklenmemiş</h3>
            <p>Yönetici panelinden yeni şehir rehberleri ekleyebilirsiniz.</p>
          </div>
        </template>

        <!-- Detail View -->
        <template v-else>
          <button type="button" class="appleBackBtn" @click="selectedTripId = null">
            ← Tüm Geziler
          </button>

          <div class="appleTripHero">
            <SkeletonImage
              :src="selectedTrip.coverImage || '/og.png'"
              :alt="selectedTrip.coverAlt || selectedTrip.name"
              loading="eager"
              class="appleTripHeroBg"
            />
            <div class="appleTripHeroOverlay">
              <div>
                <span class="appleTripCountry">{{ selectedTrip.country || 'GEZİ PLANI' }}</span>
                <h1>{{ selectedTrip.name }}</h1>
                <p>{{ selectedTrip.description || selectedTrip.subtitle }}</p>
              </div>
              <div class="appleTripHeroActions">
                <a
                  :href="selectedTrip.mapsQueryUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedTrip.name)}`"
                  target="_blank"
                  rel="noreferrer"
                  class="appleHeroMapBtn"
                >
                  🗺️ Haritada Aç ↗
                </a>
                <a
                  v-if="selectedTrip.instagramUrl"
                  :href="selectedTrip.instagramUrl"
                  target="_blank"
                  rel="noreferrer"
                  class="appleHeroIgBtn"
                >
                  📸 Instagram ↗
                </a>
              </div>
            </div>
          </div>

          <!-- Sub-Tabs Segmented Control -->
          <div v-if="tripSubTabs.length" class="appleTripSubBar">
            <div class="appleSegmented">
              <button
                v-for="sub in tripSubTabs"
                :key="sub.id"
                type="button"
                :class="['appleSegmentBtn', { active: activeTripSubTab === sub.id }]"
                @click="activeTripSubTab = sub.id"
              >
                <span>{{ sub.label }}</span>
                <span class="appleSegmentCount">{{ sub.count }}</span>
              </button>
            </div>
          </div>

          <!-- Sub-Tab 1: Stops -->
          <div v-if="activeTripSubTab === 'stops'" class="appleTripContent">
            <p class="appleTripHint">
              {{ selectedTrip.placesIntro || 'Her durağa dokunarak Google Haritalar’da açabilirsiniz.' }}
            </p>
            <div class="appleRouteList">
              <a
                v-for="(stop, idx) in selectedTrip.stops"
                :key="`${selectedTrip.id}-stop-${idx}`"
                :href="getStopMapHref(stop, selectedTrip.name)"
                target="_blank"
                rel="noreferrer"
                class="appleRouteItem"
              >
                <span class="appleRouteIndex">{{ String(idx + 1).padStart(2, '0') }}</span>
                <div class="appleRouteText">
                  <strong>{{ stop.name }}</strong>
                  <small v-if="stop.note">{{ stop.note }}</small>
                </div>
                <span class="appleRouteExternal">Harita ↗</span>
              </a>
            </div>
          </div>

          <!-- Sub-Tab 2: Food -->
          <div v-else-if="activeTripSubTab === 'food'" class="appleTripContent">
            <div class="applePlaceGrid">
              <a
                v-for="place in selectedTrip.food"
                :key="place"
                :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place} ${selectedTrip.name}`)}`"
                target="_blank"
                rel="noreferrer"
                class="applePlaceCard"
              >
                <span>🍽️</span>
                <div>
                  <strong>{{ place }}</strong>
                  <small>Google Haritalar’da aç ↗</small>
                </div>
              </a>
            </div>
          </div>

          <!-- Sub-Tab 3: Prayer -->
          <div v-else-if="activeTripSubTab === 'prayer'" class="appleTripContent">
            <div class="applePlaceGrid">
              <a
                v-for="(place, pIdx) in selectedTrip.prayerPlaces"
                :key="`${selectedTrip.id}-prayer-${pIdx}`"
                :href="getPlaceMapHref(place, selectedTrip.name)"
                target="_blank"
                rel="noreferrer"
                class="applePlaceCard"
              >
                <span>🕌</span>
                <div>
                  <strong>{{ getPlaceName(place) }}</strong>
                  <small>Google Haritalar’da aç ↗</small>
                </div>
              </a>
            </div>
          </div>

          <!-- Sub-Tab 4: Institutions -->
          <div v-else-if="activeTripSubTab === 'institutions'" class="appleTripContent">
            <div class="appleInstitutionsWrap">
              <span
                v-for="name in selectedTrip.institutions"
                :key="name"
                class="appleInstitutionPill"
              >
                🏛️ {{ name }}
              </span>
            </div>
          </div>
        </template>
      </section>

      <!-- TAB 5: İLETİŞİM & HAKKIMIZDA -->
      <section v-else-if="activeTab === 'contact'" class="appleSection" aria-label="İletişim">
        <div class="appleContactLayout">
          <div class="appleContactInfo">
            <span class="appleEyebrowText">İLETİŞİM</span>
            <h1>Sorular ve Teklifler</h1>
            <p class="appleContactLead">
              Görüşlerinizi, sorularınızı ve proje tekliflerinizi bizimle paylaşabilirsiniz.
              Mesajınız doğrudan Young Professionals yöneticisine gönderilir.
            </p>

            <a href="mailto:info@young-professionals.eu" class="appleEmailPill">
              ✉️ info@young-professionals.eu ↗
            </a>

            <div class="appleLegalCard">
              <h3>Hakkımızda ve içerik kullanımı</h3>
              <p>
                Young Professionals, gençlerin eğitimine ve gelişimine katkı sunmayı amaçlayan,
                ticari olmayan bir bilgi ve paylaşım platformudur. Sitedeki içerikler genel bilgilendirme
                amacı taşır; hukuki veya profesyonel danışmanlık yerine geçmez.
              </p>
              <p>
                Özgün metinlerin, tasarımların ve dosyaların izinsiz çoğaltılması, değiştirilmesi,
                yayımlanması veya ticari amaçla kullanılması yasaktır. Kaynak gösterilen içeriklerin hakları
                ilgili hak sahiplerine aittir. Haricî bağlantıların içeriğinden ilgili site sağlayıcıları sorumludur.
              </p>
              <p>
                Hak ihlali, düzeltme veya kaldırma talepleri için:
                <a href="mailto:info@young-professionals.eu">info@young-professionals.eu</a>
              </p>
            </div>
          </div>

          <form
            class="appleContactForm"
            action="mailto:info@young-professionals.eu"
            method="post"
            enctype="text/plain"
            @submit.prevent="submitContactForm"
          >
            <h3>Mesaj Gönderin</h3>
            <label>
              Adınız ve soyadınız
              <input v-model="contactForm.name" name="Ad Soyad" type="text" required placeholder="Adınızı yazın" />
            </label>
            <label>
              E-posta adresiniz
              <input v-model="contactForm.email" name="E-posta" type="email" required placeholder="ornek@email.com" />
            </label>
            <label>
              Mesaj türü
              <select v-model="contactForm.type" name="Mesaj Türü">
                <option value="Soru">Soru</option>
                <option value="Teklif">Teklif</option>
                <option value="Görüş ve öneri">Görüş ve öneri</option>
              </select>
            </label>
            <label>
              Mesajınız
              <textarea v-model="contactForm.message" name="Mesaj" required :rows="5" placeholder="Mesajınızı buraya yazın..."></textarea>
            </label>
            <button type="submit" class="appleSubmitBtn">
              Yöneticiye gönder ↗
            </button>
            <small>
              Gönder düğmesi cihazınızdaki e-posta uygulamasını açar.
            </small>
          </form>
        </div>
      </section>
    </main>

    <!-- 3. Minimal Apple Footer -->
    <footer class="appleFooter">
      <div class="appleFooterInner">
        <div class="appleFooterBrand">
          <img src="/young-professionals-logo.png" alt="Young Professionals" />
          <div>
            <strong>Young Professionals EU</strong>
            <span>Gençler için, gençlerle birlikte.</span>
          </div>
        </div>
        <div class="appleFooterMeta">
          <button type="button" class="appleFooterLink" @click="setActiveTab('contact')">
            İletişim & Hakkımızda
          </button>
          <span>© 2026 · v{{ appVersion }}</span>
        </div>
      </div>
    </footer>

    <!-- Activity Platform Detail Modal -->
    <v-dialog v-model="platformModalOpen" max-width="760px" scrollable>
      <v-card v-if="activePlatformName" class="appleDialogCard" rounded="xl">
        <div class="appleDialogHeader">
          <div>
            <span class="appleEyebrowText">AKTİVİTE</span>
            <h3>{{ activePlatformName }}</h3>
          </div>
          <v-btn icon="mdi-close" variant="tonal" size="small" rounded="circle" @click="platformModalOpen = false" />
        </div>

        <v-card-text class="pa-5">
          <template v-if="activePlatformDetail">
            <img
              v-if="activePlatformDetail.bannerImage"
              :src="activePlatformDetail.bannerImage"
              :alt="activePlatformDetail.bannerAlt || activePlatformName"
              class="appleDialogBanner"
            />
            <p v-if="activePlatformDetail.description" class="appleDialogDesc">
              {{ activePlatformDetail.description }}
            </p>

            <!-- Photo & Video Gallery -->
            <div v-if="activePlatformDetail.media && activePlatformDetail.media.length" class="appleMediaGallery">
              <h4 class="appleMediaGalleryTitle">Fotoğraf ve Videolar</h4>
              <div class="appleMediaGalleryGrid">
                <figure
                  v-for="(item, mIdx) in activePlatformDetail.media"
                  :key="`${item.url}-${mIdx}`"
                  class="appleMediaGalleryItem"
                >
                  <video
                    v-if="item.type === 'video'"
                    :src="item.url"
                    controls
                    playsinline
                    preload="metadata"
                    class="appleMediaEl"
                  ></video>
                  <a v-else :href="item.url" target="_blank" rel="noreferrer" class="appleMediaImgLink">
                    <div class="appleMediaEl">
                      <SkeletonImage
                        :src="item.url"
                        :alt="item.caption || activePlatformName"
                        loading="lazy"
                      />
                    </div>
                  </a>
                  <figcaption v-if="item.caption" class="appleMediaCaption">
                    {{ item.caption }}
                  </figcaption>
                </figure>
              </div>
            </div>

            <a
              v-if="activePlatformDetail.linkHref"
              :href="activePlatformDetail.linkHref"
              target="_blank"
              rel="noreferrer"
              class="appleDialogCta"
            >
              {{ activePlatformDetail.linkText || 'Bilgileri görüntüle ↗' }}
            </a>
          </template>
          <p v-else class="appleDialogDesc">
            Bu platforma ait çalışmalar, etkinlikler ve dosyalar yakında burada yayınlanacaktır.
          </p>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- Global Persistent Audio Player Bar -->
    <AudioPlayerBar
      :current-track="activeTrack"
      @close="activeTrack = null"
      @open-pdf="openPdf"
    />

    <!-- PDF Preview Modal -->
    <PdfViewerModal
      v-model="previewModalOpen"
      :file="selectedPreviewFile"
      @play-audio="playAudio"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import type { SohbetFile } from '~/server/api/sohbets/index.get'
import type { SiteContent, CityGuide, CurriculumTopic } from '~/types'
import { getInitialSiteContent } from '~/data/initial-content'
import { ensureAnnouncementsList } from '~/data/announcements'
import { curriculumSteps } from '~/data/curriculum'
import { sortCurriculumTopics } from '~/utils/r2'
import { ensureCityTrips, getStopMapHref, getPlaceMapHref, getPlaceName } from '~/utils/cityGuides'

type MainTab = 'curriculum' | 'books' | 'activities' | 'routes' | 'contact'
type TripSubTab = 'stops' | 'food' | 'prayer' | 'institutions'

const runtimeConfig = useRuntimeConfig()
const appVersion = computed(() => runtimeConfig.public.appVersion || '2.4.0')

useSeoMeta({
  title: 'Young Professionals EU · Gençlik Bilgi ve Tecrübe Paylaşım Platformu',
  description: 'Gençlik Bilgi ve Tecrübe Paylaşım Platformu',
  ogTitle: 'Young Professionals EU',
  ogDescription: 'Gençlik Bilgi ve Tecrübe Paylaşım Platformu',
  ogImage: 'https://young-professionals.eu/og.png',
  ogUrl: 'https://young-professionals.eu',
  ogSiteName: 'Young Professionals EU',
  twitterCard: 'summary_large_image',
  twitterTitle: 'Young Professionals EU',
  twitterDescription: 'Gençlik Bilgi ve Tecrübe Paylaşım Platformu',
  twitterImage: 'https://young-professionals.eu/og.png'
})

// Dynamic Content fetch from R2 with local fallback
const { data: remoteContent, pending: contentPending } = await useFetch<SiteContent>('/api/content')
const showContentSkeleton = computed(() => contentPending.value && !remoteContent.value)
const fallbackContent = getInitialSiteContent()

const content = computed<SiteContent>(() => remoteContent.value || fallbackContent)

const curriculumTopicsData = computed(() => content.value.curriculumTopics || fallbackContent.curriculumTopics)
const booksList = computed(() => content.value.readingPlanBooks || fallbackContent.readingPlanBooks)
const platformsList = computed(() => content.value.activityPlatforms || fallbackContent.activityPlatforms)
const platformDetails = computed(() => content.value.activityPlatformDetails || fallbackContent.activityPlatformDetails)
const cityGuidesData = computed(() => content.value.cityGuides || fallbackContent.cityGuides)
const cityTrips = computed(() => ensureCityTrips(cityGuidesData.value))
const announcementsList = computed(() =>
  ensureAnnouncementsList(content.value.announcement || fallbackContent.announcement, content.value.announcements)
)

// Navigation & Hash Sync
const navTabs: { id: MainTab; label: string; hash: string }[] = [
  { id: 'curriculum', label: 'Müfredat', hash: '#mufredat' },
  { id: 'books', label: 'Kütüphane', hash: '#kutuphane' },
  { id: 'activities', label: 'Aktiviteler', hash: '#aktiviteler' },
  { id: 'routes', label: 'Gezi Rehberi', hash: '#geziler' },
  { id: 'contact', label: 'İletişim', hash: '#iletisim' }
]

const activeTab = ref<MainTab>('curriculum')

function setActiveTab(tab: MainTab) {
  activeTab.value = tab
  if (tab !== 'routes') {
    selectedTripId.value = null
  }
  if (import.meta.client) {
    const targetHash = navTabs.find((t) => t.id === tab)?.hash || '#mufredat'
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function syncTabFromHash() {
  if (!import.meta.client) return
  const hash = window.location.hash.toLowerCase()
  if (hash === '#kutuphane' || hash === '#books') activeTab.value = 'books'
  else if (hash === '#aktiviteler' || hash === '#activities') activeTab.value = 'activities'
  else if (hash === '#geziler' || hash === '#routes') activeTab.value = 'routes'
  else if (hash === '#iletisim' || hash === '#sorular' || hash === '#hakkimizda') activeTab.value = 'contact'
  else if (hash === '#mufredat' || hash === '#kaynaklar') activeTab.value = 'curriculum'
}

// Duyurular Carousel Slider State
const showAnnouncementBanner = ref(true)
const currentSlideIdx = ref(0)
const sliderPaused = ref(false)
const touchStartX = ref(0)
let sliderTimer: ReturnType<typeof setInterval> | null = null

const activeAnnouncements = computed(() =>
  announcementsList.value.filter((a) => a.active !== false)
)

const safeSlideIdx = computed(() => {
  const len = activeAnnouncements.value.length
  if (!len) return 0
  return currentSlideIdx.value >= len ? 0 : currentSlideIdx.value
})

function nextSlide() {
  const len = activeAnnouncements.value.length
  if (len <= 1) return
  currentSlideIdx.value = (safeSlideIdx.value + 1) % len
}

function prevSlide() {
  const len = activeAnnouncements.value.length
  if (len <= 1) return
  currentSlideIdx.value = (safeSlideIdx.value - 1 + len) % len
}

function goToSlide(idx: number) {
  currentSlideIdx.value = idx
}

function onSliderTouchStart(e: TouchEvent) {
  touchStartX.value = e.changedTouches?.[0]?.clientX || 0
}

function onSliderTouchEnd(e: TouchEvent) {
  const endX = e.changedTouches?.[0]?.clientX || 0
  const delta = endX - touchStartX.value
  if (Math.abs(delta) > 40) {
    if (delta < 0) nextSlide()
    else prevSlide()
  }
}

function handleAnnouncementCta(href: string, e: MouseEvent) {
  if (!href || !href.startsWith('#')) return
  e.preventDefault()
  if (import.meta.client) {
    window.location.hash = href
    syncTabFromHash()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

// Scroll State
const isScrolled = ref(false)
let ticking = false

function handleScroll() {
  if (!ticking) {
    window.requestAnimationFrame(() => {
      const top = window.scrollY || document.documentElement.scrollTop || 0
      isScrolled.value = top > 12
      ticking = false
    })
    ticking = true
  }
}

onMounted(() => {
  syncTabFromHash()
  window.addEventListener('hashchange', syncTabFromHash)
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()

  sliderTimer = setInterval(() => {
    if (!sliderPaused.value && activeAnnouncements.value.length > 1) {
      nextSlide()
    }
  }, 8000)
})

onUnmounted(() => {
  window.removeEventListener('hashchange', syncTabFromHash)
  window.removeEventListener('scroll', handleScroll)
  if (sliderTimer) clearInterval(sliderTimer)
})

// Tab 1: Curriculum State (Defaults immediately to A so 0 extra clicks needed)
const openStep = ref<string>('A')
const topicSearchQuery = ref('')
const selectedTopicKey = ref<string>('')
const mobileExpandedTopicKey = ref<string | null>(null)

function getTopicKey(item: { step: string; topic: CurriculumTopic }): string {
  return `${item.step}::${item.topic.no}::${item.topic.title}`
}

function selectStep(step: string) {
  openStep.value = step
  selectedTopicKey.value = ''
  mobileExpandedTopicKey.value = null
}

function getStepDotClass(step: string) {
  if (step === 'A') return 'dot-a'
  if (step === 'B') return 'dot-b'
  if (step === 'C') return 'dot-c'
  return 'dot-special'
}

function getStepCount(step: string): number {
  const list = (curriculumTopicsData.value as Record<string, CurriculumTopic[]>)[step]
  return Array.isArray(list) ? list.length : 0
}

const displayedTopics = computed<{ step: string; topic: CurriculumTopic }[]>(() => {
  const q = topicSearchQuery.value.trim().toLocaleLowerCase('tr-TR')

  if (!q) {
    const list = (curriculumTopicsData.value as Record<string, CurriculumTopic[]>)[openStep.value] || []
    return sortCurriculumTopics(list).map((topic) => ({ step: openStep.value, topic }))
  }

  const results: { step: string; topic: CurriculumTopic }[] = []
  for (const step of curriculumSteps) {
    const list = sortCurriculumTopics((curriculumTopicsData.value as Record<string, CurriculumTopic[]>)[step] || [])
    for (const topic of list) {
      const noMatch = (topic.no || '').toLocaleLowerCase('tr-TR').includes(q)
      const titleMatch = (topic.title || '').toLocaleLowerCase('tr-TR').includes(q)
      const fileMatch = topic.files?.some((f) => (f.title || '').toLocaleLowerCase('tr-TR').includes(q))
      if (noMatch || titleMatch || fileMatch) {
        results.push({ step, topic })
      }
    }
  }
  return results
})

const activeTopicItem = computed(() => {
  const list = displayedTopics.value
  if (!list.length) return null
  return list.find((it) => getTopicKey(it) === selectedTopicKey.value) || list[0]
})

const activeTopicIndex = computed(() => {
  if (!activeTopicItem.value) return -1
  const targetKey = getTopicKey(activeTopicItem.value)
  return displayedTopics.value.findIndex((it) => getTopicKey(it) === targetKey)
})

function handleTopicClick(item: { step: string; topic: CurriculumTopic }) {
  const key = getTopicKey(item)
  selectedTopicKey.value = key
  mobileExpandedTopicKey.value = mobileExpandedTopicKey.value === key ? null : key
}

function selectRelativeTopic(delta: number) {
  const nextIdx = activeTopicIndex.value + delta
  if (nextIdx >= 0 && nextIdx < displayedTopics.value.length) {
    selectedTopicKey.value = getTopicKey(displayedTopics.value[nextIdx])
  }
}

// Tab 2: Library Search
const bookSearchQuery = ref('')

const filteredBooks = computed(() => {
  const q = bookSearchQuery.value.trim().toLocaleLowerCase('tr-TR')
  if (!q) return booksList.value
  return booksList.value.filter(
    (b) =>
      (b.title || '').toLocaleLowerCase('tr-TR').includes(q) ||
      (b.author || '').toLocaleLowerCase('tr-TR').includes(q)
  )
})

// Tab 3: Activity Platform Modal
const platformModalOpen = ref(false)
const activePlatformName = ref<string | null>(null)
const activePlatformDetail = computed(() =>
  activePlatformName.value ? platformDetails.value[activePlatformName.value] || null : null
)

function openPlatformDetail(platform: string) {
  activePlatformName.value = platform
  platformModalOpen.value = true
}

// Tab 4: City Guides State
const selectedTripId = ref<string | null>(null)
const activeTripSubTab = ref<TripSubTab>('stops')

const selectedTrip = computed<CityGuide | null>(() => {
  if (!selectedTripId.value) return null
  return cityTrips.value.find((t) => t.id === selectedTripId.value) || null
})

const tripSubTabs = computed(() => {
  const trip = selectedTrip.value
  if (!trip) return []
  const list: { id: TripSubTab; label: string; count: number }[] = []
  if (trip.stops.length) list.push({ id: 'stops', label: 'Gezilecek Yerler', count: trip.stops.length })
  if (trip.food.length) list.push({ id: 'food', label: 'Yemek Yerleri', count: trip.food.length })
  if (trip.prayerPlaces.length) list.push({ id: 'prayer', label: 'Namaz İmkânları', count: trip.prayerPlaces.length })
  if (trip.institutions.length) list.push({ id: 'institutions', label: 'Kurumlar', count: trip.institutions.length })
  return list
})

function openTripGuide(trip: CityGuide) {
  selectedTripId.value = trip.id
  if (trip.stops.length) activeTripSubTab.value = 'stops'
  else if (trip.food.length) activeTripSubTab.value = 'food'
  else if (trip.prayerPlaces.length) activeTripSubTab.value = 'prayer'
  else if (trip.institutions.length) activeTripSubTab.value = 'institutions'
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

// Global PDF & Audio Modals
const previewModalOpen = ref(false)
const selectedPreviewFile = ref<SohbetFile | null>(null)
const activeTrack = ref<SohbetFile | null>(null)

function openPdf(file: any) {
  let fileKey = file.key || ''
  if (!fileKey && file.href) {
    if (file.href.includes('key=')) {
      const match = file.href.match(/key=([^&]+)/)
      if (match) fileKey = decodeURIComponent(match[1])
    } else {
      fileKey = file.href.replace(/^\//, '')
    }
  }

  const streamUrl = `/api/sohbets/stream?key=${encodeURIComponent(fileKey)}`
  const downloadUrl = `/api/sohbets/stream?download=true&key=${encodeURIComponent(fileKey)}`

  selectedPreviewFile.value = {
    key: fileKey,
    name: file.title || file.name,
    folderPath: '',
    size: 0,
    lastModified: '',
    downloadUrl: file.downloadUrl || downloadUrl,
    previewUrl: file.href || streamUrl,
    fileType: 'pdf',
    hasPdf: true,
    hasAudio: false
  }
  previewModalOpen.value = true
}

function playAudio(file: any) {
  activeTrack.value = file
}

function getDownloadHref(href: string) {
  if (!href) return '#'
  if (href.includes('download=true')) return href
  return href.includes('?') ? `${href}&download=true` : `${href}?download=true`
}

// Tab 5: Contact Form
const contactForm = ref({
  name: '',
  email: '',
  type: 'Soru',
  message: ''
})

function submitContactForm() {
  const name = contactForm.value.name.trim()
  const email = contactForm.value.email.trim()
  const type = contactForm.value.type || 'Soru'
  const message = contactForm.value.message.trim()

  const subject = encodeURIComponent(`[Young Professionals] ${type} - ${name}`)
  const body = encodeURIComponent(
    `Ad Soyad: ${name}\nE-posta: ${email}\nMesaj Türü: ${type}\n\nMesaj:\n${message}\n`
  )
  window.location.href = `mailto:info@young-professionals.eu?subject=${subject}&body=${body}`
}
</script>
