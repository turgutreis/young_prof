<template>
  <div class="adminShell">
    <!-- 1. LOGIN SCREEN -->
    <div v-if="!isAuthenticated" class="loginContainer">
      <div class="loginCard">
        <div class="loginHeader">
          <img src="/young-professionals-logo.png" alt="YP Logo" class="loginLogo" />
          <div class="loginTitleRow">
            <h2>YP Yönetici Paneli</h2>
            <span class="versionBadge">v{{ appVersion }}</span>
          </div>
          <p>İçerikleri ve Cloudflare R2 dosyalarını yönetmek için Supabase yönetici hesabınızla giriş yapın.</p>
        </div>

        <form @submit.prevent="handleLogin" class="loginForm">
          <div class="formGroup">
            <label for="admin-email">Yönetici E-Postası</label>
            <input
              id="admin-email"
              v-model="emailInput"
              type="email"
              placeholder="admin@young-professionals.eu"
              autocomplete="username email"
              required
            />
          </div>

          <div class="formGroup">
            <label for="admin-pass">Şifre</label>
            <input
              id="admin-pass"
              v-model="passwordInput"
              type="password"
              placeholder="••••••••••••"
              autocomplete="current-password"
              required
            />
          </div>

          <div v-if="loginError" class="errorAlert">
            {{ loginError }}
          </div>

          <button type="submit" class="primaryBtn" :disabled="isLoggingIn">
            <span v-if="isLoggingIn">Giriş yapılıyor...</span>
            <span v-else>Giriş Yap ➔</span>
          </button>
        </form>

        <div class="loginFooter">
          <NuxtLink to="/">← Ana Sayfaya Dön</NuxtLink>
        </div>
      </div>
    </div>

    <!-- 2. MAIN ADMIN DASHBOARD -->
    <div v-else class="adminLayout">
      <!-- Admin Top Navbar -->
      <header class="adminNavbar">
        <div class="adminNavLeft">
          <NuxtLink to="/" class="navBrand">
            <img src="/young-professionals-logo.png" alt="Logo" class="miniLogo" />
            <b>Young Professionals Admin</b>
          </NuxtLink>
          <span class="versionBadge">v{{ appVersion }}</span>
          <span class="statusBadge">☁ Cloudflare R2 Aktif</span>
        </div>

        <div class="adminNavRight">
          <span v-if="adminUserEmail" class="adminUserBadge" :title="adminUserEmail">
            👤 {{ adminUserEmail }}
          </span>
          <span v-if="content.lastUpdated" class="lastUpdateText">
            Son Kayıt: {{ formatTime(content.lastUpdated) }}
          </span>
          <NuxtLink to="/" target="_blank" class="outlineNavBtn">
            Ana Sayfayı Gör ↗
          </NuxtLink>
          <button class="saveBtn" :disabled="isSaving" @click="saveChanges">
            <span v-if="isSaving">Kaydediliyor...</span>
            <span v-else>💾 Değişiklikleri Kaydet</span>
          </button>
          <button class="logoutBtn" @click="handleLogout" title="Çıkış Yap">
            Çıkış ✕
          </button>
        </div>
      </header>

      <!-- Toast Feedback Message -->
      <div v-if="feedbackMsg" :class="['feedbackToast', feedbackType]">
        {{ feedbackMsg }}
      </div>

      <!-- Uploading Banner / Modal -->
      <div v-if="isUploadingBatch" class="batchUploadBanner">
        <div class="batchSpinner"></div>
        <div>
          <b>Dosyalar Cloudflare R2'ye yükleniyor... ({{ batchProgress.current }} / {{ batchProgress.total }})</b>
          <p>{{ batchProgress.currentFileName }} <span v-if="batchProgress.subStatus" style="opacity: 0.85; font-size: 0.9em;">· {{ batchProgress.subStatus }}</span></p>
        </div>
      </div>

      <div class="adminBody">
        <!-- Sidebar Navigation Drawer: Expand on Hover & Rail Mode -->
        <v-navigation-drawer
          theme="dark"
          expand-on-hover
          rail
          permanent
          :rail-width="72"
          :width="260"
          class="customAdminDrawer"
        >
          <v-list density="comfortable" nav class="drawerNavList">
            <v-list-item
              v-for="tab in tabs"
              :key="tab.id"
              :value="tab.id"
              :active="activeTab === tab.id"
              @click="activeTab = tab.id"
              class="drawerNavItem"
              :class="{ activeTabItem: activeTab === tab.id }"
            >
              <template #prepend>
                <span class="drawerTabIcon">{{ tab.icon }}</span>
              </template>
              <v-list-item-title class="drawerTabTitle">{{ tab.title }}</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-navigation-drawer>

        <!-- Main Content Editor Area -->
        <main class="adminContent">
          <!-- TAB 1: MÜFREDAT (ZERO-URL DRAG & DROP UX) -->
          <section v-if="activeTab === 'curriculum'" class="editorSection">
            <div class="sectionHeader">
              <div>
                <h2>🎓 Müfredat ve Ders Dosyaları</h2>
                <p>Klasör veya PDF dosyalarınızı sürükleyip bırakın; sistem otomatik olarak R2'ye yükleyip konuyu oluşturur.</p>
              </div>
              <div class="headerActions">
                <button
                  class="syncBtn"
                  :disabled="isSyncing"
                  @click="syncFromR2Bucket"
                  title="Cloudflare R2'deki tüm mevcut klasörleri ve PDF'leri tara"
                >
                  <span v-if="isSyncing">R2 Taranıyor...</span>
                  <span v-else>🔄 R2'yi Tara & Eşitle</span>
                </button>
                <div class="stepSelector">
                  <button
                    v-for="step in curriculumSteps"
                    :key="step"
                    :class="['stepSelectBtn', { active: selectedStep === step }]"
                    @click="selectedStep = step"
                  >
                    {{ step }}
                  </button>
                </div>
              </div>
            </div>

            <!-- MAGIC 1-CLICK FOLDER / FILES DROP ZONE -->
            <div
              class="magicDropZone"
              :class="{ isDraggingOver: isDraggingOverMain }"
              @dragover.prevent="isDraggingOverMain = true"
              @dragleave.prevent="isDraggingOverMain = false"
              @drop.prevent="handleMainDrop"
            >
              <div class="dropZoneIcon">📁</div>
              <div class="dropZoneText">
                <h3>Bir Ders Klasörünü veya PDF'leri Buraya Bırakın</h3>
                <p>
                  Örn: <b>"23 - Kur'an Okuma ve İrtibatımız"</b> klasörünü sürükleyin.
                  İçindeki tüm PDF'ler otomatik tanınır (Ana Metin, Handout, Sunum, Kahoot) ve R2'ye yüklenir.
                </p>
              </div>
              <div class="dropZoneButtons">
                <!-- Folder Picker -->
                <label class="pickerBtn primaryPicker">
                  📂 Klasör Yükle
                  <input
                    type="file"
                    webkitdirectory
                    directory
                    multiple
                    @change="handleFolderSelect"
                    style="display: none;"
                  />
                </label>
                <!-- Multi-File Picker -->
                <label class="pickerBtn">
                  📄 PDF Dosyaları Seç
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    @change="handleFilesSelect"
                    style="display: none;"
                  />
                </label>
              </div>
            </div>

            <!-- Topic Actions & Search Toolbar -->
            <div class="topicToolbar">
              <div class="topicToolbarLeft">
                <button class="addBtn" @click="openNewEmptyTopic">
                  ＋ Boş Konu Ekle ({{ selectedStep }} Basamağı)
                </button>
                <button class="sortBtn" @click="autoSortCurrentStep" title="Konuları numaralarına göre küçükten büyüğe sıralar">
                  🔢 Numaraya Göre Sırala
                </button>
              </div>
              <div class="topicToolbarRight">
                <div class="adminSearchBox">
                  <span class="searchIcon">🔍</span>
                  <input
                    v-model="adminTopicSearch"
                    type="text"
                    placeholder="Konu ara (örn: İhlas, 23, Namaz)..."
                    class="adminSearchInput"
                  />
                  <button
                    v-if="adminTopicSearch"
                    class="clearSearchBtn"
                    @click="adminTopicSearch = ''"
                    title="Aramayı Temizle"
                  >
                    ✕
                  </button>
                </div>
                <span class="countBadge">
                  Toplam {{ currentStepTopics.length }} Konu
                </span>
              </div>
            </div>

            <!-- Modern Vuetify Data Table with Single Expanded Slot -->
            <div class="adminTableCard">
              <v-data-table
                theme="dark"
                v-model:expanded="expandedTopicRows"
                :headers="topicTableHeaders"
                :items="currentStepTopics"
                :search="adminTopicSearch"
                item-value="no"
                expand-strategy="single"
                show-expand
                hover
                class="customAdminTable"
                :items-per-page="50"
                density="comfortable"
              >
                <!-- Column: No -->
                <template #item.no="{ item }">
                  <span class="tableNoBadge">{{ (item as any).no }}</span>
                </template>

                <!-- Column: Title -->
                <template #item.title="{ item }">
                  <div class="tableTitleCell">
                    <b>{{ (item as any).title }}</b>
                  </div>
                </template>

                <!-- Column: Files Count -->
                <template #item.files="{ item }">
                  <span :class="['tableFileCountBadge', { hasFiles: (item as any).files && (item as any).files.length > 0 }]">
                    {{ (item as any).files ? (item as any).files.length : 0 }} PDF
                  </span>
                </template>

                <!-- Column: File Type Preview Tags -->
                <template #item.previewChips="{ item }">
                  <div v-if="(item as any).files && (item as any).files.length" class="tableChipsRow">
                    <span
                      v-for="(f, fIdx) in (item as any).files.slice(0, 4)"
                      :key="fIdx"
                      :class="['miniFileChip', getBadgeClass(f.title)]"
                      :title="f.title"
                    >
                      {{ getBadgeText(f.title).replace(/📄|📑|📊|❓|📝|📎/g, '').trim() }}
                    </span>
                    <span v-if="(item as any).files.length > 4" class="miniFileMore">
                      +{{ (item as any).files.length - 4 }}
                    </span>
                  </div>
                  <span v-else class="noFilesText">Dosya yok</span>
                </template>

                <!-- Column: Actions -->
                <template #item.actions="{ item }">
                  <div class="tableActionsRow">
                    <label class="miniUploadBtn" :title="`${(item as any).title} konusuna PDF ekle`" @click.stop>
                      <span class="btnPlus">＋</span>
                      <span class="btnText">PDF</span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf"
                        @change="(e) => handleTopicSpecificUpload(e, item as any)"
                        style="display: none;"
                      />
                    </label>
                    <button
                      class="deleteBtn"
                      @click.stop="confirmDeleteTopic(item as any)"
                      title="Bu Konuyu Sil"
                    >
                      🗑
                    </button>
                  </div>
                </template>

                <!-- EXPANDED ROW SLOT (SINGLE ROW EXPAND) -->
                <template #expanded-row="{ columns, item }">
                  <tr>
                    <td :colspan="columns.length" class="expandedDetailCell">
                      <div class="expandedTopicContainer">
                        <!-- Quick Editor Header -->
                        <div class="expandedTopicHeader">
                          <div class="expandedEditRow">
                            <label class="expandedInputGroup">
                              <span class="inputLabel">Konu No:</span>
                              <input
                                v-model="(item as any).no"
                                type="text"
                                class="topicNoInput"
                                placeholder="No"
                              />
                            </label>
                            <label class="expandedInputGroup titleGroup">
                              <span class="inputLabel">Konu Başlığı:</span>
                              <input
                                v-model="(item as any).title"
                                type="text"
                                class="topicTitleInput"
                                placeholder="Konu Başlığı"
                              />
                            </label>
                          </div>
                          <div class="expandedHeaderActions">
                            <label class="pickerBtn primaryPicker miniPicker">
                              📂 Bu Konuya PDF Yükle
                              <input
                                type="file"
                                multiple
                                accept=".pdf"
                                @change="(e) => handleTopicSpecificUpload(e, item as any)"
                                style="display: none;"
                              />
                            </label>
                          </div>
                        </div>

                        <!-- Visual File Chips Grid Inside Expanded Row -->
                        <div class="expandedFilesBox">
                          <div v-if="(item as any).files && (item as any).files.length" class="visualFilesGrid">
                            <div
                              v-for="(file, fileIdx) in (item as any).files"
                              :key="fileIdx"
                              class="fileChipCard"
                            >
                              <span :class="['fileTypeBadge', getBadgeClass(file.title)]">
                                {{ getBadgeText(file.title) }}
                              </span>
                              <input
                                v-model="file.title"
                                type="text"
                                class="fileChipTitleInput"
                                placeholder="Dosya Adı"
                              />
                              <div class="fileChipActions">
                                <a
                                  :href="file.href"
                                  target="_blank"
                                  class="chipActionBtn preview"
                                  title="Önizle / İndir"
                                >
                                  👁
                                </a>
                                <button
                                  class="chipActionBtn delete"
                                  @click="confirmRemoveFile(item as any, fileIdx)"
                                  title="Dosyayı Kaldır"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          </div>
                          <div v-else class="emptyFilesPlaceholder">
                            <span>Bu konuya henüz dosya eklenmedi. Yukarıdaki „📂 Bu Konuya PDF Yükle“ butonuna tıklayın veya dosyaları sürükleyin.</span>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>
              </v-data-table>
            </div>
          </section>

          <!-- TAB 2: DUYURULAR & BULUŞMALAR -->
          <section v-else-if="activeTab === 'news'" class="editorSection">
            <div class="sectionHeader">
              <div>
                <h2>📢 Duyurular Slider Yönetimi</h2>
                <p>Kısa vadeli «Son Duyuru» ve kalıcı «Genel Duyuru» slaytlarını yönetin.</p>
              </div>
              <div class="annAddGroup">
                <button class="addBtn" @click="addNewAnnouncement('urgent')">
                  🔴 ＋ Son Duyuru
                </button>
                <button class="addBtn annGeneralAddBtn" @click="addNewAnnouncement('general')">
                  🔵 ＋ Genel Duyuru
                </button>
              </div>
            </div>

            <!-- Announcement Slide Selector Pills -->
            <div class="stepTabs" style="margin-bottom: 1.25rem;">
              <button
                v-for="(ann, aIdx) in announcementsList"
                :key="ann.id || aIdx"
                :class="['stepPill', { active: selectedAnnouncementIdx === aIdx }]"
                @click="selectedAnnouncementIdx = aIdx"
              >
                {{ ann.kind === 'general' ? '🔵' : '🔴' }} {{ aIdx + 1 }}.
                <small v-if="ann.title">{{ ann.title.slice(0, 22) }}{{ ann.title.length > 22 ? '…' : '' }}</small>
                <small v-if="ann.active === false" style="opacity: 0.7;">(Gizli)</small>
              </button>
            </div>

            <div class="cardBox" v-if="currentAnnouncement">
              <div class="tripMetaHeader">
                <h3>Duyuru Kartı Bilgileri ({{ selectedAnnouncementIdx + 1 }} / {{ announcementsList.length }})</h3>
                <div class="annCardHeaderActions">
                  <button
                    type="button"
                    class="annOrderBtn"
                    :disabled="selectedAnnouncementIdx === 0"
                    @click="moveAnnouncement(selectedAnnouncementIdx, -1)"
                  >
                    ← Öne Al
                  </button>
                  <button
                    type="button"
                    class="annOrderBtn"
                    :disabled="selectedAnnouncementIdx === announcementsList.length - 1"
                    @click="moveAnnouncement(selectedAnnouncementIdx, 1)"
                  >
                    → Sona Al
                  </button>
                  <button
                    v-if="announcementsList.length > 1"
                    type="button"
                    class="deleteBtn"
                    @click="confirmDeleteAnnouncement(selectedAnnouncementIdx)"
                  >
                    🗑 Bu Duyuruyu Sil
                  </button>
                </div>
              </div>

              <div class="formGrid">
                <div class="formGroup">
                  <label>Duyuru Türü</label>
                  <select v-model="currentAnnouncement.kind">
                    <option value="urgent">🔴 Son Duyuru (Kısa Vadeli / Acil)</option>
                    <option value="general">🔵 Genel Duyuru</option>
                  </select>
                </div>
                <div class="formGroup">
                  <label>Yayın Durumu</label>
                  <label class="annActiveCheck">
                    <input v-model="currentAnnouncement.active" type="checkbox" />
                    <span>Yayında (Aktif)</span>
                  </label>
                </div>
              </div>

              <div class="formGrid">
                <div class="formGroup">
                  <label>Üst Başlık (Eyebrow)</label>
                  <input v-model="currentAnnouncement.eyebrow" type="text" />
                </div>
                <div class="formGroup">
                  <label>Ana Başlık</label>
                  <input v-model="currentAnnouncement.title" type="text" />
                </div>
              </div>

              <div class="formGroup fullWidth">
                <label>Açıklama Metni</label>
                <textarea v-model="currentAnnouncement.description" rows="3"></textarea>
              </div>

              <div class="formGrid">
                <div class="formGroup">
                  <label>Buton Metni</label>
                  <input v-model="currentAnnouncement.buttonText" type="text" />
                </div>
                <div class="formGroup">
                  <label>Buton Bağlantısı (E-posta, Link veya #kutuphane)</label>
                  <input v-model="currentAnnouncement.buttonHref" type="text" />
                </div>
              </div>

              <div class="formGroup fullWidth" style="margin-top: 0.75rem;">
                <label>Görsel / Afiş (Opsiyonel)</label>
                <div class="annImageRow">
                  <img
                    v-if="currentAnnouncement.image"
                    :src="currentAnnouncement.image"
                    alt="Duyuru görseli"
                    class="miniBannerPreview"
                  />
                  <label class="uploadCoverLabel">
                    📷 Görsel Seç & Yükle
                    <input
                      type="file"
                      accept="image/*"
                      style="display: none;"
                      @change="handleAnnouncementImageUpload"
                    />
                  </label>
                  <button
                    v-if="currentAnnouncement.image"
                    type="button"
                    class="deleteBtn"
                    @click="currentAnnouncement.image = ''"
                  >
                    ✕ Görseli Kaldır
                  </button>
                </div>
              </div>

              <h3 style="margin-top: 2rem;">Buluşma Tarihleri</h3>
              <div class="meetingsList">
                <div
                  v-for="(meeting, mIdx) in currentAnnouncement.meetings"
                  :key="mIdx"
                  class="meetingItem"
                >
                  <div class="formGroup">
                    <label>Buluşma Adı</label>
                    <input v-model="meeting.title" type="text" placeholder="Örn. 1. Buluşma" />
                  </div>
                  <div class="formGroup">
                    <label>Gün Aralığı</label>
                    <input v-model="meeting.dateRange" type="text" placeholder="Örn. 16–18" />
                  </div>
                  <div class="formGroup">
                    <label>Ay / Yıl</label>
                    <input v-model="meeting.monthYear" type="text" placeholder="Örn. EKİM 2026" />
                  </div>
                  <button class="deleteBtn" @click="confirmDeleteMeeting(mIdx)">
                    🗑
                  </button>
                </div>
                <button class="addBtn" @click="currentAnnouncement.meetings.push({ title: 'Yeni Buluşma', dateRange: '01–02', monthYear: 'AY 2026' })">
                  ＋ Yeni Buluşma Tarihi Ekle
                </button>
              </div>
            </div>
          </section>

          <!-- TAB 3: KÜTÜPHANE / LESEPLAN -->
          <section v-else-if="activeTab === 'books'" class="editorSection">
            <div class="sectionHeader">
              <div>
                <h2>📚 Kütüphane ve Okuma Planı Kitapları</h2>
                <p>Okuma planındaki kitapları, kapak resimlerini ve satın alma linklerini yönetin.</p>
              </div>
              <button class="addBtn" @click="openAddBookModal">
                ＋ Yeni Kitap Ekle
              </button>
            </div>

            <div class="booksGridEditor">
              <div
                v-for="(book, bIdx) in content.readingPlanBooks"
                :key="bIdx"
                class="bookEditorCard"
              >
                <div class="bookCoverPreview">
                  <img :src="book.cover" :alt="book.title" />
                  <label class="uploadCoverLabel">
                    📷 Kapak Resmi Seç
                    <input
                      type="file"
                      accept="image/*"
                      @change="(e) => handleBookCoverUpload(e, bIdx)"
                      style="display: none;"
                    />
                  </label>
                </div>
                <div class="bookFields">
                  <div class="formGroup">
                    <label>Kitap Başlığı</label>
                    <input v-model="book.title" type="text" />
                  </div>
                  <div class="formGroup">
                    <label>Yazar</label>
                    <input v-model="book.author" type="text" />
                  </div>
                  <div class="formGroup">
                    <label>Satın Alma / Detay Linki</label>
                    <input v-model="book.href" type="text" />
                  </div>
                  <button class="deleteBtn" @click="confirmDeleteBook(bIdx)">
                    🗑 Kitabı Kaldır
                  </button>
                </div>
              </div>
            </div>
          </section>

          <!-- TAB 4: AKTİVİTELER -->
          <section v-else-if="activeTab === 'activities'" class="editorSection">
            <div class="sectionHeader">
              <div>
                <h2>👥 Aktiviteler</h2>
                <p>Aktiviteleri tablo görünümünde yönetin; fotoğraf, video ve kayıt linkleri ekleyin.</p>
              </div>
              <button class="addBtn" @click="openActivityModal(-1)">
                ＋ Yeni Aktivite Ekle
              </button>
            </div>

            <div class="actTableWrap">
              <table class="actTable">
                <thead>
                  <tr>
                    <th style="width: 56px;">#</th>
                    <th>Aktivite Adı</th>
                    <th style="width: 190px;">Medya</th>
                    <th>Bağlantı</th>
                    <th style="width: 150px; text-align: right;">İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(plat, pIdx) in content.activityPlatforms" :key="`${plat}-${pIdx}`">
                    <td>
                      <span class="actNumBadge">{{ String(pIdx + 1).padStart(2, '0') }}</span>
                    </td>
                    <td>
                      <div class="actNameCell">
                        <img
                          v-if="content.activityPlatformDetails[plat]?.bannerImage"
                          :src="content.activityPlatformDetails[plat].bannerImage"
                          :alt="plat"
                          class="actTableThumb"
                        />
                        <div>
                          <strong>{{ plat }}</strong>
                          <small v-if="content.activityPlatformDetails[plat]?.description" class="actDescPreview">
                            {{ content.activityPlatformDetails[plat].description }}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="actMediaBadges">
                        <span
                          v-if="getActivityMediaCounts(plat).images > 0"
                          class="actChip actChipImg"
                        >
                          📷 {{ getActivityMediaCounts(plat).images }}
                        </span>
                        <span
                          v-if="getActivityMediaCounts(plat).videos > 0"
                          class="actChip actChipVid"
                        >
                          🎬 {{ getActivityMediaCounts(plat).videos }}
                        </span>
                        <span
                          v-if="!content.activityPlatformDetails[plat]?.bannerImage && getActivityMediaCounts(plat).images === 0 && getActivityMediaCounts(plat).videos === 0"
                          class="actChipEmpty"
                        >
                          Medya yok
                        </span>
                      </div>
                    </td>
                    <td>
                      <a
                        v-if="content.activityPlatformDetails[plat]?.linkHref"
                        :href="content.activityPlatformDetails[plat].linkHref"
                        target="_blank"
                        rel="noreferrer"
                        class="actLinkAnchor"
                      >
                        {{ content.activityPlatformDetails[plat].linkHref }}
                      </a>
                      <span v-else class="actChipEmpty">—</span>
                    </td>
                    <td>
                      <div class="actRowActions">
                        <button
                          type="button"
                          class="actEditBtn"
                          title="Düzenle"
                          @click="openActivityModal(pIdx)"
                        >
                          ✏️ Düzenle
                        </button>
                        <button
                          type="button"
                          class="deleteBtn"
                          title="Sil"
                          @click="confirmDeletePlatform(pIdx)"
                        >
                          🗑
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <!-- TAB 5: GEZİ GÜZERGAHLARI -->
          <section v-else-if="activeTab === 'routes'" class="editorSection">
            <div class="sectionHeader">
              <div>
                <h2>🗺️ Gezi Güzergâhları ve Şehir Rehberleri</h2>
                <p>İstediğiniz kadar gezi ekleyin; durakları tek tek, toplu liste yapıştırarak veya PDF'ten içe aktararak düzenleyin.</p>
              </div>
              <button class="addBtn" @click="openAddTripModal">
                ＋ Yeni Gezi Ekle
              </button>
            </div>

            <!-- Trip Selector Pills -->
            <div class="stepTabs" style="margin-bottom: 1.25rem;">
              <button
                v-for="trip in cityTripsList"
                :key="trip.id"
                :class="['stepPill', { active: selectedTripId === trip.id }]"
                @click="selectedTripId = trip.id"
              >
                📍 {{ trip.name }}
                <small>({{ trip.stops.length }})</small>
              </button>
            </div>

            <div v-if="currentTrip" class="tripEditorWrapper">
              <!-- Trip Metadata Box -->
              <div class="cityBox tripMetaCard">
                <div class="tripMetaHeader">
                  <h3>🌍 {{ currentTrip.name }} — Genel Bilgiler</h3>
                  <button class="deleteBtn" @click="confirmDeleteTrip(currentTrip.id)">
                    🗑 Bu Geziyi Sil
                  </button>
                </div>

                <div class="tripMetaGrid">
                  <div class="tripCoverCol">
                    <img :src="currentTrip.coverImage || '/og.png'" :alt="currentTrip.name" class="tripCoverPreview" />
                    <label class="uploadCoverLabel">
                      📷 Kapak Yükle
                      <input type="file" accept="image/*" style="display: none;" @change="handleTripCoverUpload" />
                    </label>
                  </div>

                  <div class="tripFieldsGrid">
                    <div class="formGroup">
                      <label>Şehir / Gezi Adı</label>
                      <input v-model="currentTrip.name" type="text" placeholder="Örn: İstanbul" />
                    </div>
                    <div class="formGroup">
                      <label>Ülke / Üst Etiket</label>
                      <input v-model="currentTrip.country" type="text" placeholder="Örn: TÜRKİYE · ŞEHİR REHBERİ" />
                    </div>
                    <div class="formGroup">
                      <label>Alt Başlık</label>
                      <input v-model="currentTrip.subtitle" type="text" placeholder="Örn: Tarih, kültür ve lezzet durakları" />
                    </div>
                    <div class="formGroup">
                      <label>Instagram Bağlantısı (Opsiyonel)</label>
                      <input v-model="currentTrip.instagramUrl" type="url" placeholder="https://www.instagram.com/reel/..." />
                    </div>
                    <div class="formGroup tripFullCol">
                      <label>Kısa Açıklama</label>
                      <input v-model="currentTrip.description" type="text" placeholder="Gezi planı hakkında kısa özet..." />
                    </div>
                  </div>
                </div>
              </div>

              <!-- 01: Stops (Gezilecek Yerler) -->
              <div class="cityBox">
                <div class="tripStopsHeader">
                  <div>
                    <h3>📍 Gezilecek Yerler ({{ currentTrip.stops.length }})</h3>
                    <p class="tripSubHint">Google Maps linki boş bırakılırsa yer adı ve şehre göre otomatik oluşturulur.</p>
                  </div>
                  <div class="tripQuickActions">
                    <button type="button" class="bulkImportBtn" @click="openBulkStopsModal">
                      📋 Toplu Durak Ekle
                    </button>
                    <label class="pdfImportBtn" :class="{ disabled: isParsingTripPdf }">
                      {{ isParsingTripPdf ? '⏳ PDF Okunuyor...' : '📄 PDF\'ten Oku' }}
                      <input
                        type="file"
                        accept="application/pdf"
                        style="display: none;"
                        :disabled="isParsingTripPdf"
                        @change="handleTripPdfUpload"
                      />
                    </label>
                  </div>
                </div>

                <div v-for="(stop, sIdx) in currentTrip.stops" :key="sIdx" class="cityStopRow">
                  <input v-model="stop.name" type="text" placeholder="Yer Adı (Örn: Miniatur Wunderland)" />
                  <input v-model="stop.note" type="text" placeholder="Not / Kategori (Örn: Müze)" />
                  <input v-model="stop.href" type="text" placeholder="Google Maps Linki (opsiyonel — otomatik)" />
                  <button class="deleteBtn" @click="confirmDeleteCityStop(sIdx)">✕</button>
                </div>

                <button
                  class="subtleAddBtn"
                  @click="currentTrip.stops.push({ name: '', note: '', href: '' })"
                >
                  ＋ Tek Durak Ekle
                </button>
              </div>

              <!-- 02, 03, 04: Food, Prayer Places, Institutions -->
              <div class="tripListsGrid">
                <!-- Yemek Yerleri -->
                <div class="cityBox">
                  <h4>🍽️ Yemek Yerleri ({{ currentTrip.food.length }})</h4>
                  <div class="tagInputRow">
                    <input
                      v-model="newFoodInput"
                      type="text"
                      placeholder="Restoran / Kafe adı ekle..."
                      @keyup.enter.prevent="addFoodItem"
                    />
                    <button type="button" class="miniAddBtn" @click="addFoodItem">Ekle</button>
                  </div>
                  <div class="tripChipList">
                    <span v-for="(item, idx) in currentTrip.food" :key="idx" class="tripChip">
                      {{ item }}
                      <button type="button" @click="currentTrip.food.splice(idx, 1)">✕</button>
                    </span>
                  </div>
                </div>

                <!-- Camiler / Namaz -->
                <div class="cityBox">
                  <h4>🕌 Namaz Kılma İmkânları ({{ currentTrip.prayerPlaces.length }})</h4>
                  <div class="tagInputRow">
                    <input
                      v-model="newPrayerInput"
                      type="text"
                      placeholder="Cami / Mescit adı ekle..."
                      @keyup.enter.prevent="addPrayerItem"
                    />
                    <button type="button" class="miniAddBtn" @click="addPrayerItem">Ekle</button>
                  </div>
                  <div class="tripChipList">
                    <span v-for="(item, idx) in currentTrip.prayerPlaces" :key="idx" class="tripChip">
                      {{ getPlaceName(item) }}
                      <button type="button" @click="currentTrip.prayerPlaces.splice(idx, 1)">✕</button>
                    </span>
                  </div>
                </div>

                <!-- Kurumlar -->
                <div class="cityBox">
                  <h4>🏛️ Kurumlar ({{ currentTrip.institutions.length }})</h4>
                  <div class="tagInputRow">
                    <input
                      v-model="newInstitutionInput"
                      type="text"
                      placeholder="Kurum / Dernek adı ekle..."
                      @keyup.enter.prevent="addInstitutionItem"
                    />
                    <button type="button" class="miniAddBtn" @click="addInstitutionItem">Ekle</button>
                  </div>
                  <div class="tripChipList">
                    <span v-for="(item, idx) in currentTrip.institutions" :key="idx" class="tripChip">
                      {{ item }}
                      <button type="button" @click="currentTrip.institutions.splice(idx, 1)">✕</button>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="emptyStateBox">
              <p>Henüz gezi rehberi eklenmemiş. Sağ üstten yeni bir gezi ekleyebilirsiniz.</p>
            </div>
          </section>
        </main>
      </div>

      <!-- REUSABLE CONFIRMATION / DELETE MODAL -->
      <v-dialog
        v-model="confirmDialog.isOpen"
        max-width="480px"
        transition="dialog-top-transition"
        class="confirmDeleteModal"
      >
        <v-card class="confirmCard" theme="dark">
          <div class="confirmCardHeader">
            <div class="confirmIconWrapper">
              <span class="confirmIcon">{{ confirmDialog.icon || '🗑️' }}</span>
            </div>
            <div class="confirmHeaderInfo">
              <h3 class="confirmTitle">{{ confirmDialog.title }}</h3>
              <p class="confirmSubtitle">{{ confirmDialog.message }}</p>
            </div>
          </div>

          <v-card-text v-if="confirmDialog.itemName || confirmDialog.itemSubtext" class="confirmCardBody">
            <div v-if="confirmDialog.itemName" class="confirmTargetBox">
              <span class="confirmTargetLabel">Seçilen Öğe:</span>
              <strong class="confirmTargetName">{{ confirmDialog.itemName }}</strong>
            </div>
            <p v-if="confirmDialog.itemSubtext" class="confirmSubtext">
              {{ confirmDialog.itemSubtext }}
            </p>
          </v-card-text>

          <v-card-actions class="confirmCardActions">
            <v-spacer />
            <button
              type="button"
              class="confirmBtn cancelBtn"
              @click="confirmDialog.isOpen = false"
            >
              {{ confirmDialog.cancelText || 'Vazgeç' }}
            </button>
            <button
              type="button"
              class="confirmBtn dangerBtn"
              @click="handleConfirmDialogAction"
            >
              {{ confirmDialog.confirmText || 'Evet, Sil' }}
            </button>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <!-- ADD NEW BOOK MODAL -->
      <v-dialog
        v-model="addBookModal.isOpen"
        max-width="680px"
        transition="dialog-top-transition"
        class="confirmDeleteModal"
        @update:model-value="(val) => { if (!val) closeAddBookModal() }"
      >
        <v-card class="confirmCard" theme="dark">
          <div class="confirmCardHeader">
            <div class="confirmIconWrapper addBookIconWrapper">
              <span class="confirmIcon">📚</span>
            </div>
            <div class="confirmHeaderInfo">
              <h3 class="confirmTitle">Yeni Kitap Ekle</h3>
              <p class="confirmSubtitle">KitapDünyası'ndan seçin, ürün linki yapıştırın veya manuel ekleyin.</p>
            </div>
          </div>

          <form @submit.prevent="submitNewBook">
            <v-card-text class="confirmCardBody">
              <!-- KitapDünyası Import & Catalog Picker -->
              <div class="kdImportBox">
                <div class="kdImportHeader">
                  <span class="kdImportLabel">🛒 KitapDünyası.eu'dan Hızlı İçe Aktar</span>
                  <button
                    type="button"
                    class="kdCatalogToggleBtn"
                    @click="toggleKdCatalog"
                  >
                    {{ kdCatalog.isOpen ? 'Kataloğu Gizle ▲' : '📖 Katalogdan Seç ▼' }}
                  </button>
                </div>

                <div class="kdUrlImportRow">
                  <input
                    v-model="kdUrlInput"
                    type="url"
                    placeholder="https://kitapdunyasi.eu/products/... linkini yapıştırın"
                    class="kdUrlInput"
                  />
                  <button
                    type="button"
                    class="kdFetchBtn"
                    :disabled="kdUrlLoading || !kdUrlInput.trim()"
                    @click="fetchBookFromKdUrl"
                  >
                    {{ kdUrlLoading ? 'Getiriliyor...' : 'Linkten Getir' }}
                  </button>
                </div>

                <!-- Expandable Catalog Grid -->
                <div v-if="kdCatalog.isOpen" class="kdCatalogPanel">
                  <input
                    v-model="kdCatalog.search"
                    type="text"
                    placeholder="Yüklenen kitaplar içinde ara (başlık veya yazar)..."
                    class="kdSearchInput"
                  />

                  <div v-if="kdCatalog.error" class="kdErrorText">
                    {{ kdCatalog.error }}
                  </div>

                  <div v-if="kdCatalog.loading && !kdCatalog.items.length" class="kdLoadingText">
                    KitapDünyası kataloğu yükleniyor...
                  </div>

                  <div v-else-if="filteredKdItems.length" class="kdGrid">
                    <button
                      v-for="item in filteredKdItems"
                      :key="item.id"
                      type="button"
                      class="kdBookItem"
                      :class="{ selected: addBookModal.href === item.href }"
                      @click="selectKdBook(item)"
                    >
                      <img :src="item.cover" :alt="item.title" class="kdBookThumb" />
                      <div class="kdBookMeta">
                        <strong class="kdBookTitle">{{ item.title }}</strong>
                        <span class="kdBookAuthor">{{ item.author || item.vendor || 'KitapDünyası' }}</span>
                      </div>
                    </button>
                  </div>

                  <div v-else-if="!kdCatalog.loading" class="kdEmptyText">
                    Eşleşen kitap bulunamadı.
                  </div>

                  <div v-if="kdCatalog.hasMore" class="kdLoadMoreRow">
                    <button
                      type="button"
                      class="kdLoadMoreBtn"
                      :disabled="kdCatalog.loading"
                      @click="loadKdCatalogPage(kdCatalog.page + 1)"
                    >
                      {{ kdCatalog.loading ? 'Yükleniyor...' : 'Daha Fazla Kitap Yükle' }}
                    </button>
                  </div>
                </div>
              </div>

              <div class="addBookModalLayout">
                <div class="addBookCoverCol">
                  <img
                    :src="addBookModal.coverPreview || addBookModal.cover || '/og.png'"
                    alt="Kitap Kapağı Önizleme"
                    class="addBookCoverImg"
                  />
                  <label class="uploadCoverLabel">
                    📷 Kapak Seç
                    <input
                      type="file"
                      accept="image/*"
                      style="display: none;"
                      @change="handleNewBookCoverSelect"
                    />
                  </label>
                  <button
                    v-if="addBookModal.coverPreview"
                    type="button"
                    class="clearCoverBtn"
                    @click="clearNewBookCover"
                  >
                    Varsayılana Dön
                  </button>
                </div>

                <div class="addBookFieldsCol">
                  <div class="formGroup">
                    <label for="new-book-title">Kitap Başlığı *</label>
                    <input
                      id="new-book-title"
                      v-model="addBookModal.title"
                      type="text"
                      placeholder="Örn: 40 Hadithe – Essenzielle Lehren..."
                      required
                    />
                  </div>
                  <div class="formGroup">
                    <label for="new-book-author">Yazar</label>
                    <input
                      id="new-book-author"
                      v-model="addBookModal.author"
                      type="text"
                      placeholder="Örn: Mit Kommentar von ..."
                    />
                  </div>
                  <div class="formGroup">
                    <label for="new-book-href">Satın Alma / Detay Linki</label>
                    <input
                      id="new-book-href"
                      v-model="addBookModal.href"
                      type="url"
                      placeholder="https://kitapdunyasi.eu/..."
                    />
                  </div>
                </div>
              </div>

              <div v-if="addBookModal.error" class="errorAlert">
                {{ addBookModal.error }}
              </div>
            </v-card-text>

            <v-card-actions class="confirmCardActions">
              <v-spacer />
              <button
                type="button"
                class="confirmBtn cancelBtn"
                :disabled="addBookModal.isSubmitting"
                @click="closeAddBookModal"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                class="confirmBtn primarySubmitBtn"
                :disabled="addBookModal.isSubmitting"
              >
                <span v-if="addBookModal.isSubmitting">Yükleniyor...</span>
                <span v-else>＋ Kitabı Ekle</span>
              </button>
            </v-card-actions>
          </form>
        </v-card>
      </v-dialog>

      <!-- ADD NEW TRIP MODAL -->
      <v-dialog
        v-model="addTripModal.isOpen"
        max-width="520px"
        transition="dialog-top-transition"
        class="confirmDeleteModal"
      >
        <v-card class="confirmCard" theme="dark">
          <div class="confirmCardHeader">
            <div class="confirmIconWrapper addBookIconWrapper">
              <span class="confirmIcon">🗺️</span>
            </div>
            <div class="confirmHeaderInfo">
              <h3 class="confirmTitle">Yeni Gezi Rehberi Ekle</h3>
              <p class="confirmSubtitle">Yeni bir şehir veya gezi programı oluşturun.</p>
            </div>
          </div>

          <form @submit.prevent="submitNewTrip">
            <v-card-text class="confirmCardBody">
              <div class="formGroup">
                <label for="new-trip-name">Şehir / Gezi Adı *</label>
                <input
                  id="new-trip-name"
                  v-model="addTripModal.name"
                  type="text"
                  placeholder="Örn: İstanbul, Berlin, Bosna..."
                  required
                />
              </div>
              <div class="formGroup">
                <label for="new-trip-country">Ülke / Üst Etiket</label>
                <input
                  id="new-trip-country"
                  v-model="addTripModal.country"
                  type="text"
                  placeholder="Örn: TÜRKİYE · ŞEHİR REHBERİ"
                />
              </div>
              <div class="formGroup">
                <label for="new-trip-subtitle">Alt Başlık</label>
                <input
                  id="new-trip-subtitle"
                  v-model="addTripModal.subtitle"
                  type="text"
                  placeholder="Örn: Tarihi yarımada, kültür ve lezzet durakları"
                />
              </div>
              <div class="formGroup">
                <label for="new-trip-ig">Instagram Bağlantısı (Opsiyonel)</label>
                <input
                  id="new-trip-ig"
                  v-model="addTripModal.instagramUrl"
                  type="url"
                  placeholder="https://www.instagram.com/reel/..."
                />
              </div>
            </v-card-text>

            <v-card-actions class="confirmCardActions">
              <v-spacer />
              <button type="button" class="confirmBtn cancelBtn" @click="addTripModal.isOpen = false">
                Vazgeç
              </button>
              <button type="submit" class="confirmBtn primarySubmitBtn">
                ＋ Gezi Oluştur
              </button>
            </v-card-actions>
          </form>
        </v-card>
      </v-dialog>

      <!-- BULK ADD STOPS MODAL -->
      <v-dialog
        v-model="bulkStopsModal.isOpen"
        max-width="580px"
        transition="dialog-top-transition"
        class="confirmDeleteModal"
      >
        <v-card class="confirmCard" theme="dark">
          <div class="confirmCardHeader">
            <div class="confirmIconWrapper addBookIconWrapper">
              <span class="confirmIcon">📋</span>
            </div>
            <div class="confirmHeaderInfo">
              <h3 class="confirmTitle">Toplu Durak Ekle</h3>
              <p class="confirmSubtitle">Her satıra bir durak yazın veya yapıştırın. Google Maps linki otomatik üretilir.</p>
            </div>
          </div>

          <v-card-text class="confirmCardBody">
            <div class="bulkHintBox">
              <strong>Format örnekleri:</strong><br />
              <code>Miniatur Wunderland | Müze</code><br />
              <code>Elbphilharmonie Plaza - Ücretsiz seyir platformu</code><br />
              <code>Speicherstadt</code>
            </div>
            <textarea
              v-model="bulkStopsModal.rawText"
              rows="8"
              placeholder="Miniatur Wunderland | Müze&#10;Elbphilharmonie Plaza | Seyir terası&#10;Speicherstadt"
              class="bulkTextarea"
            ></textarea>
          </v-card-text>

          <v-card-actions class="confirmCardActions">
            <v-spacer />
            <button type="button" class="confirmBtn cancelBtn" @click="bulkStopsModal.isOpen = false">
              Vazgeç
            </button>
            <button type="button" class="confirmBtn primarySubmitBtn" @click="applyBulkStops">
              ＋ {{ parsedBulkCount }} Durağı Ekle
            </button>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <!-- PDF TRIP PREVIEW MODAL -->
      <v-dialog
        v-model="pdfTripModal.isOpen"
        max-width="640px"
        transition="dialog-top-transition"
        class="confirmDeleteModal"
      >
        <v-card class="confirmCard" theme="dark">
          <div class="confirmCardHeader">
            <div class="confirmIconWrapper addBookIconWrapper">
              <span class="confirmIcon">📄</span>
            </div>
            <div class="confirmHeaderInfo">
              <h3 class="confirmTitle">PDF'ten Çıkarılan Gezi Verileri</h3>
              <p class="confirmSubtitle">
                {{ pdfTripModal.source === 'gemini' ? 'Gemini AI ile analiz edildi.' : 'PDF metin okuyucu ile çıkarıldı.' }}
                Eklemek istediklerinizi onaylayın.
              </p>
            </div>
          </div>

          <v-card-text class="confirmCardBody">
            <div class="pdfPreviewSummary">
              <div class="pdfPreviewChip">📍 {{ pdfTripModal.stops.length }} Durak</div>
              <div class="pdfPreviewChip">🍽️ {{ pdfTripModal.food.length }} Yemek Yeri</div>
              <div class="pdfPreviewChip">🕌 {{ pdfTripModal.prayerPlaces.length }} Cami / Namaz</div>
              <div class="pdfPreviewChip">🏛️ {{ pdfTripModal.institutions.length }} Kurum</div>
            </div>

            <div v-if="pdfTripModal.stops.length" class="pdfPreviewList">
              <div v-for="(s, idx) in pdfTripModal.stops" :key="idx" class="pdfPreviewRow">
                <span>{{ String(idx + 1).padStart(2, '0') }}.</span>
                <strong>{{ s.name }}</strong>
                <small v-if="s.note">— {{ s.note }}</small>
              </div>
            </div>
            <p v-else class="kdEmptyText">PDF içinde durak bulunamadı.</p>
          </v-card-text>

          <v-card-actions class="confirmCardActions">
            <v-spacer />
            <button type="button" class="confirmBtn cancelBtn" @click="pdfTripModal.isOpen = false">
              Vazgeç
            </button>
            <button type="button" class="confirmBtn primarySubmitBtn" @click="applyPdfExtractedTrip">
              ✓ Geziye Ekle
            </button>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <!-- ADD / EDIT ACTIVITY MODAL (Images, Videos, Link) -->
      <v-dialog
        v-model="activityModal.isOpen"
        max-width="720px"
        transition="dialog-top-transition"
        class="confirmDeleteModal"
      >
        <v-card class="confirmCard" theme="dark">
          <div class="confirmCardHeader">
            <div class="confirmIconWrapper addBookIconWrapper">
              <span class="confirmIcon">👥</span>
            </div>
            <div class="confirmHeaderInfo">
              <h3 class="confirmTitle">
                {{ activityModal.editIndex >= 0 ? 'Aktiviteyi Düzenle' : 'Yeni Aktivite Ekle' }}
              </h3>
              <p class="confirmSubtitle">Aktivite bilgilerini, afişi, fotoğraf/video galerisini ve kayıt linkini düzenleyin.</p>
            </div>
          </div>

          <form @submit.prevent="saveActivityModal">
            <v-card-text class="confirmCardBody actModalBody">
              <div class="formGrid">
                <div class="formGroup">
                  <label for="act-name">Aktivite Adı *</label>
                  <input
                    id="act-name"
                    v-model="activityModal.name"
                    type="text"
                    placeholder="Örn: Genç Aile Semineri"
                    required
                  />
                </div>
                <div class="formGroup">
                  <label for="act-link-text">Buton Metni (Opsiyonel)</label>
                  <input
                    id="act-link-text"
                    v-model="activityModal.linkText"
                    type="text"
                    placeholder="Örn: Detayları görüntüle ↗"
                  />
                </div>
              </div>

              <div class="formGroup fullWidth">
                <label for="act-link">Kayıt / Detay Linki (Opsiyonel)</label>
                <input
                  id="act-link"
                  v-model="activityModal.linkHref"
                  type="url"
                  placeholder="https://..."
                />
              </div>

              <div class="formGroup fullWidth">
                <label for="act-desc">Açıklama (Opsiyonel)</label>
                <textarea
                  id="act-desc"
                  v-model="activityModal.description"
                  rows="3"
                  placeholder="Aktivite hakkında kısa açıklama..."
                ></textarea>
              </div>

              <!-- Single Unified Photo & Video Upload Section -->
              <div class="actModalSection">
                <div class="actGalleryHeader">
                  <div>
                    <label class="actModalSectionLabel">
                      Fotoğraf & Videolar ({{ activityModal.media.length }})
                    </label>
                    <small class="actModalSubHint">İlk fotoğraf otomatik kapak görseli olarak kullanılır.</small>
                  </div>
                  <label class="actAddMediaBtn" :class="{ disabled: activityModal.uploadingMedia }">
                    {{
                      activityModal.uploadingMedia
                        ? `⏳ Yükleniyor (${activityModal.uploadProgressText})`
                        : '＋ Fotoğraf / Video Yükle'
                    }}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      style="display: none;"
                      :disabled="activityModal.uploadingMedia"
                      @change="handleActivityMediaUpload"
                    />
                  </label>
                </div>

                <!-- Live Upload Progress Bar -->
                <div
                  v-if="activityModal.uploadingMedia"
                  class="actUploadProgressBox"
                >
                  <div class="actUploadProgressMeta">
                    <span class="actUploadFileName" :title="activityModal.uploadFileName">
                      {{ activityModal.uploadFileName || 'Dosya yükleniyor...' }}
                    </span>
                    <span class="actUploadPercentBadge">%{{ activityModal.uploadPercent }}</span>
                  </div>
                  <div class="actUploadProgressTrack">
                    <div
                      class="actUploadProgressFill"
                      :style="{ width: `${activityModal.uploadPercent}%` }"
                    ></div>
                  </div>
                  <div class="actUploadStatusText">
                    {{ activityModal.uploadStatusText || 'Yükleniyor...' }}
                  </div>
                </div>

                <div v-if="activityModal.media.length" class="actMediaGrid">
                  <div
                    v-for="(mItem, mIdx) in activityModal.media"
                    :key="`${mItem.url}-${mIdx}`"
                    class="actMediaCard"
                  >
                    <div class="actMediaPreviewWrap">
                      <video
                        v-if="mItem.type === 'video'"
                        :src="mItem.url"
                        muted
                        playsinline
                        preload="metadata"
                        class="actMediaPreview"
                      ></video>
                      <img
                        v-else
                        :src="mItem.url"
                        :alt="mItem.caption || 'Aktivite medyası'"
                        class="actMediaPreview"
                      />
                      <button
                        v-if="mItem.type === 'image'"
                        type="button"
                        :class="['actMediaTypeTag', 'actCoverBtn', { 'is-cover': activityModal.bannerImage === mItem.url }]"
                        :title="activityModal.bannerImage === mItem.url ? 'Kapak görseli' : 'Kapak görseli yap'"
                        @click="activityModal.bannerImage = mItem.url"
                      >
                        {{ activityModal.bannerImage === mItem.url ? '⭐ Kapak' : 'Kapak yap' }}
                      </button>
                      <span v-else class="actMediaTypeTag">
                        🎬 Video
                      </span>
                      <button
                        type="button"
                        class="actMediaRemoveBtn"
                        title="Kaldır"
                        @click="removeActivityMedia(mIdx)"
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      v-model="mItem.caption"
                      type="text"
                      placeholder="Kısa başlık (opsiyonel)"
                      class="actMediaCaptionInput"
                    />
                  </div>
                </div>
                <p v-else class="actMediaEmptyHint">
                  Henüz fotoğraf veya video eklenmedi. Yukarıdaki butonla birden fazla dosya seçebilirsiniz.
                </p>
              </div>

              <div v-if="activityModal.error" class="errorAlert">
                {{ activityModal.error }}
              </div>
            </v-card-text>

            <v-card-actions class="confirmCardActions">
              <v-spacer />
              <button
                type="button"
                class="confirmBtn cancelBtn"
                :disabled="activityModal.uploadingBanner || activityModal.uploadingMedia"
                @click="activityModal.isOpen = false"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                class="confirmBtn primarySubmitBtn"
                :disabled="activityModal.uploadingBanner || activityModal.uploadingMedia"
              >
                {{ activityModal.editIndex >= 0 ? '✓ Değişiklikleri Uygula' : '＋ Aktiviteyi Ekle' }}
              </button>
            </v-card-actions>
          </form>
        </v-card>
      </v-dialog>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type {
  SiteContent,
  CurriculumTopic,
  CurriculumFile,
  CityGuide,
  CityStop,
  ActivityMediaItem
} from '~/types'
import { getInitialSiteContent } from '~/data/initial-content'
import { ensureAnnouncementsList, type AnnouncementData } from '~/data/announcements'
import { curriculumSteps } from '~/data/curriculum'
import { sortCurriculumTopics, formatTurkishTitle } from '~/utils/r2'
import { ensureCityTrips, parseBulkStopsText, getPlaceName } from '~/utils/cityGuides'

useSeoMeta({
  title: 'Yönetici Paneli · Young Professionals EU',
  robots: 'noindex, nofollow'
})

const runtimeConfig = useRuntimeConfig()
const appVersion = computed(() => runtimeConfig.public.appVersion || '2.3.1')

const tabs = [
  { id: 'curriculum', title: 'Müfredat & Dosyalar', icon: '🎓' },
  { id: 'news', title: 'Duyurular & Buluşmalar', icon: '📢' },
  { id: 'books', title: 'Kütüphane & Leseplan', icon: '📚' },
  { id: 'activities', title: 'Aktiviteler', icon: '👥' },
  { id: 'routes', title: 'Gezi Güzergâhları', icon: '🗺️' }
]

const activeTab = ref('curriculum')
const selectedStep = ref<string>('A')

const isAuthenticated = ref(false)
const emailInput = ref('')
const passwordInput = ref('')
const adminUserEmail = ref('')
const isLoggingIn = ref(false)
const loginError = ref('')

const isSaving = ref(false)
const isSyncing = ref(false)
const feedbackMsg = ref('')
const feedbackType = ref<'success' | 'error'>('success')

// Content State
const content = ref<SiteContent>(getInitialSiteContent())

// Drag & Drop State
const isDraggingOverMain = ref(false)
const isUploadingBatch = ref(false)
const batchProgress = ref({
  current: 0,
  total: 0,
  currentFileName: '',
  subStatus: ''
})

const currentStepTopics = computed<CurriculumTopic[]>({
  get() {
    return (content.value.curriculumTopics as any)[selectedStep.value] || []
  },
  set(val) {
    (content.value.curriculumTopics as any)[selectedStep.value] = val
  }
})

// Data Table State & Headers
const adminTopicSearch = ref('')
const expandedTopicRows = ref<string[]>([])

const topicTableHeaders = [
  { title: '#', key: 'no', width: '75px', sortable: true },
  { title: 'Konu Başlığı', key: 'title', sortable: true },
  { title: 'Dosya', key: 'files', width: '100px', sortable: false },
  { title: 'Mevcut Dosyalar', key: 'previewChips', sortable: false },
  { title: 'İşlemler', key: 'actions', width: '150px', sortable: false, align: 'end' as const }
]

function sortAllCurriculumSteps(target: SiteContent = content.value) {
  if (target && target.curriculumTopics) {
    for (const step of Object.keys(target.curriculumTopics)) {
      if (Array.isArray((target.curriculumTopics as any)[step])) {
        ;(target.curriculumTopics as any)[step] = sortCurriculumTopics(
          (target.curriculumTopics as any)[step]
        )
      }
    }
  }
}

function autoSortCurrentStep() {
  if (content.value.curriculumTopics && (content.value.curriculumTopics as any)[selectedStep.value]) {
    (content.value.curriculumTopics as any)[selectedStep.value] = sortCurriculumTopics(
      (content.value.curriculumTopics as any)[selectedStep.value]
    )
    feedbackType.value = 'success'
    feedbackMsg.value = `"${selectedStep.value}" basamağındaki konular numaralarına göre sıralandı!`
    setTimeout(() => { feedbackMsg.value = '' }, 3000)
  }
}

// Lifecycle
onMounted(async () => {
  // Purge any legacy plaintext password from browser storage
  try {
    localStorage.removeItem('yp_admin_pass')
  } catch {}

  // Verify active session via HttpOnly cookie
  try {
    const res = await $fetch<{ authenticated: boolean; user?: { email?: string } }>('/api/admin/auth', {
      method: 'GET'
    })
    if (res?.authenticated) {
      isAuthenticated.value = true
      adminUserEmail.value = res.user?.email || ''
      await loadContent()
    }
  } catch {
    isAuthenticated.value = false
  }
})

async function handleLogin() {
  if (!emailInput.value.trim() || !passwordInput.value.trim()) return
  isLoggingIn.value = true
  loginError.value = ''

  try {
    const res = await $fetch<{ success: boolean; user?: { email?: string } }>('/api/admin/auth', {
      method: 'POST',
      body: {
        email: emailInput.value.trim(),
        password: passwordInput.value.trim()
      }
    })

    if (res.success) {
      isAuthenticated.value = true
      adminUserEmail.value = res.user?.email || emailInput.value.trim()
      passwordInput.value = '' // Immediately clear plaintext password from memory
      emailInput.value = ''
      try {
        localStorage.removeItem('yp_admin_pass')
      } catch {}
      await loadContent()
    }
  } catch (err: any) {
    loginError.value = err.data?.statusMessage || 'Geçersiz e-posta veya şifre. Lütfen tekrar deneyin.'
    passwordInput.value = ''
  } finally {
    isLoggingIn.value = false
  }
}

async function handleLogout() {
  isAuthenticated.value = false
  adminUserEmail.value = ''
  passwordInput.value = ''
  emailInput.value = ''
  try {
    localStorage.removeItem('yp_admin_pass')
    await $fetch('/api/admin/logout', { method: 'POST' })
  } catch {}
}

async function loadContent() {
  try {
    const data = await $fetch<SiteContent>('/api/content')
    if (data) {
      sortAllCurriculumSteps(data)
      if (!data.cityGuides) data.cityGuides = {}
      data.cityGuides.trips = ensureCityTrips(data.cityGuides)
      data.announcements = ensureAnnouncementsList(data.announcement, data.announcements)
      content.value = data
      if (!selectedTripId.value && data.cityGuides.trips.length > 0) {
        selectedTripId.value = data.cityGuides.trips[0].id
      }
      if (selectedAnnouncementIdx.value >= data.announcements.length) {
        selectedAnnouncementIdx.value = 0
      }
    }
  } catch (err) {
    console.warn('Could not load remote content, using default:', err)
  }
}

async function saveChanges() {
  isSaving.value = true
  feedbackMsg.value = ''

  try {
    sortAllCurriculumSteps()
    if (content.value.announcements && content.value.announcements.length > 0) {
      const firstUrgent = content.value.announcements.find(
        (a) => a.kind === 'urgent' && a.active !== false
      )
      content.value.announcement = firstUrgent || content.value.announcements[0]
    }

    const res = await $fetch<{ success: boolean; message: string }>('/api/admin/content', {
      method: 'POST',
      body: content.value
    })

    feedbackType.value = 'success'
    feedbackMsg.value = res.message || 'Başarıyla Cloudflare R2 üzerine kaydedildi!'
    content.value.lastUpdated = new Date().toISOString()
    setTimeout(() => { feedbackMsg.value = '' }, 4000)
  } catch (err: any) {
    feedbackType.value = 'error'
    feedbackMsg.value = err.data?.statusMessage || 'Kaydetme sırasında bir hata oluştu.'
  } finally {
    isSaving.value = false
  }
}

function formatTime(isoString?: string) {
  if (!isoString) return ''
  const d = new Date(isoString)
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + ' (' + d.toLocaleDateString('tr-TR') + ')'
}

// ==========================================
// 🚀 SMART ZERO-URL DRAG & DROP FOLDER PARSER
// ==========================================

async function handleMainDrop(e: DragEvent) {
  isDraggingOverMain.value = false
  const items = e.dataTransfer?.items
  if (!items || items.length === 0) return

  const entries: any[] = []
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (item.webkitGetAsEntry) {
      const entry = item.webkitGetAsEntry()
      if (entry) entries.push(entry)
    }
  }

  if (entries.length > 0) {
    for (const entry of entries) {
      if (entry.isDirectory) {
        await processDirectoryEntry(entry)
      } else if (entry.isFile) {
        const file = await getFileFromEntry(entry)
        if (file) await uploadSingleOrGroupFiles([file], 'Genel Dosyalar')
      }
    }
  }
}

async function processDirectoryEntry(dirEntry: any) {
  const folderName = dirEntry.name // e.g. "23 - Kur'an Okuma ve İrtibatımız"
  const { no, title, slug } = parseFolderName(folderName)

  const files: File[] = await readAllFilesFromDir(dirEntry)
  if (files.length === 0) return

  await uploadFilesToTopic(files, no, title, slug)
}

function readAllFilesFromDir(dirEntry: any): Promise<File[]> {
  return new Promise((resolve) => {
    const reader = dirEntry.createReader()
    const allFiles: File[] = []

    function readEntries() {
      reader.readEntries(async (entries: any[]) => {
        if (entries.length === 0) {
          resolve(allFiles)
        } else {
          for (const entry of entries) {
            if (entry.isFile) {
              const file = await getFileFromEntry(entry)
              if (file && (file.name.endsWith('.pdf') || file.name.endsWith('.png') || file.name.endsWith('.jpg'))) {
                allFiles.push(file)
              }
            }
          }
          readEntries()
        }
      })
    }
    readEntries()
  })
}

function getFileFromEntry(fileEntry: any): Promise<File | null> {
  return new Promise((resolve) => {
    fileEntry.file((file: File) => resolve(file), () => resolve(null))
  })
}

function parseFolderName(rawName: string): { no: string; title: string; slug: string } {
  const match = rawName.match(/^(\d+)[-_ ]*(.*)$/)
  if (match) {
    const no = match[1].padStart(2, '0')
    const rawTitle = match[2].trim() || `Konu ${no}`
    const title = formatTurkishTitle(rawTitle)
    const slug = `${no}-${title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')}`
    return { no, title, slug }
  }

  const title = formatTurkishTitle(rawName)
  const slug = title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')
  return { no: '✦', title, slug }
}

async function handleFolderSelect(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files || target.files.length === 0) return

  const files = Array.from(target.files)
  // Determine root folder name from relative path (e.g. "23-kuran-okuma/handout.pdf")
  const firstPath = (files[0] as any).webkitRelativePath || files[0].name
  const folderName = firstPath.includes('/') ? firstPath.split('/')[0] : 'Yeni Konu'
  const { no, title, slug } = parseFolderName(folderName)

  await uploadFilesToTopic(files, no, title, slug)
  target.value = ''
}

async function handleFilesSelect(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files || target.files.length === 0) return

  const files = Array.from(target.files)
  await uploadSingleOrGroupFiles(files, 'Seçilen Dosyalar')
  target.value = ''
}

function xhrPostFormData<T = any>(
  url: string,
  formData: FormData,
  onRatio?: (ratio: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    xhr.withCredentials = true

    if (onRatio && xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onRatio(Math.min(1, event.loaded / event.total))
        }
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText))
        } catch {
          resolve({} as T)
        }
      } else {
        let statusMessage = `HTTP ${xhr.status}`
        try {
          const parsed = JSON.parse(xhr.responseText)
          if (parsed?.statusMessage) statusMessage = parsed.statusMessage
        } catch {}
        reject({ data: { statusMessage }, message: statusMessage })
      }
    }

    xhr.onerror = () => {
      reject(new Error('Ağ hatası oluştu. Lütfen tekrar deneyin.'))
    }

    xhr.send(formData)
  })
}

async function uploadFileToR2Client(
  file: File,
  folder: string,
  onProgress?: (status: string) => void,
  onPercent?: (percent: number) => void
): Promise<{ success: boolean; key: string; href: string }> {
  const CHUNK_SIZE = 3 * 1024 * 1024 // 3 MB per chunk (well below Vercel's 4.5 MB request limit)

  // 1. Direct upload for files <= 3.5 MB
  if (file.size <= 3.5 * 1024 * 1024) {
    if (onProgress) onProgress('Yükleniyor...')
    if (onPercent) onPercent(5)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', folder)

    const res = await xhrPostFormData<{ success: boolean; key: string; href: string }>(
      '/api/admin/upload',
      formData,
      (ratio) => {
        const pct = Math.min(98, Math.round(ratio * 100))
        if (onPercent) onPercent(pct)
        if (onProgress) onProgress(`Yükleniyor... (%${pct})`)
      }
    )
    if (onPercent) onPercent(100)
    return res
  }

  // 2. Chunked upload for larger files (> 3.5 MB)
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE)
  const uploadId = 'up-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE
    const end = Math.min(start + CHUNK_SIZE, file.size)
    const chunkBlob = file.slice(start, end)
    const basePct = Math.round((i / totalChunks) * 95)

    if (onProgress) {
      onProgress(`Parça ${i + 1}/${totalChunks} (%${basePct})`)
    }
    if (onPercent) onPercent(basePct)

    const chunkFormData = new FormData()
    chunkFormData.append('uploadId', uploadId)
    chunkFormData.append('chunkIndex', String(i))
    chunkFormData.append('chunk', chunkBlob, `chunk-${i}`)

    await xhrPostFormData('/api/admin/upload-chunk', chunkFormData, (ratio) => {
      const pct = Math.min(95, Math.round(((i + ratio) / totalChunks) * 95))
      if (onPercent) onPercent(pct)
      if (onProgress) onProgress(`Parça ${i + 1}/${totalChunks} (%${pct})`)
    })
  }

  // 3. Complete and assemble chunks on server
  if (onProgress) onProgress('Dosya birleştiriliyor...')
  if (onPercent) onPercent(97)

  const completeRes = await $fetch<{ success: boolean; key: string; href: string }>('/api/admin/upload-complete', {
    method: 'POST',
    body: {
      uploadId,
      totalChunks,
      folder,
      filename: file.name,
      contentType: file.type || 'application/octet-stream'
    }
  })
  if (onPercent) onPercent(100)
  return completeRes
}

async function uploadSingleOrGroupFiles(files: File[], defaultTitle: string) {
  const nextNo = String(currentStepTopics.value.length + 1).padStart(2, '0')
  const slug = `${nextNo}-${defaultTitle.toLowerCase().replace(/[^a-z0-9]/g, '-')}`
  await uploadFilesToTopic(files, nextNo, defaultTitle, slug)
}

async function uploadFilesToTopic(files: File[], no: string, title: string, slug: string) {
  isUploadingBatch.value = true
  batchProgress.value = { current: 0, total: files.length, currentFileName: '', subStatus: '' }

  // Check if topic already exists in currentStepTopics
  let existingTopic = currentStepTopics.value.find(t => t.no === no)
  if (!existingTopic) {
    existingTopic = {
      no,
      title,
      files: []
    }
    currentStepTopics.value.push(existingTopic)
  }

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    batchProgress.value.current = i + 1
    batchProgress.value.currentFileName = file.name
    batchProgress.value.subStatus = ''

    const targetFolder = `files/${slug}`
    const fileTitle = formatSmartFileTitle(file.name)

    try {
      const res = await uploadFileToR2Client(file, targetFolder, (status) => {
        batchProgress.value.subStatus = status
      })

      if (res.success) {
        // Avoid duplicate file entries
        const exists = existingTopic.files.some(f => f.title === fileTitle)
        if (!exists) {
          existingTopic.files.push({
            title: fileTitle,
            href: res.href
          })
        }
      }
    } catch (err: any) {
      console.error('Failed to upload file:', file.name, err)
      feedbackType.value = 'error'
      feedbackMsg.value = `"${file.name}" yüklenirken hata: ${err.data?.statusMessage || err.message}`
    }
  }

  isUploadingBatch.value = false
  autoSortCurrentStep()
  feedbackType.value = 'success'
  feedbackMsg.value = `"${title}" konusu ve ${files.length} dosya başarıyla R2'ye yüklendi!`
  setTimeout(() => { feedbackMsg.value = '' }, 4000)
}

function formatSmartFileTitle(fileName: string): string {
  const lower = fileName.toLowerCase()
  if (lower.includes('ana-calisma') || lower.includes('ana_calisma') || lower.includes('ana calisma')) {
    return 'Ana Çalışma Metni'
  }
  if (lower.includes('handout-1')) return 'Handout 1'
  if (lower.includes('handout-2')) return 'Handout 2'
  if (lower.includes('handout')) return 'Handout'
  if (lower.includes('sunum-1')) return 'Sunum 1'
  if (lower.includes('sunum-2')) return 'Sunum 2'
  if (lower.includes('sunum')) return 'Sunum'
  if (lower.includes('kahoot')) return 'Kahoot! Soruları'
  if (lower.includes('ozet')) return 'Özet'
  if (lower.includes('sorularla-anlatim')) return 'Sorularla Anlatım'
  if (lower.includes('sorular')) return 'Sorular'
  if (lower.includes('videolar')) return 'Videolar'
  if (lower.includes('21-lema')) return '21. Lem’a – İhlas Risalesi'

  const base = fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
  return base.charAt(0).toUpperCase() + base.slice(1)
}

function getBadgeText(title: string): string {
  if (title.includes('Ana')) return '📄 ANA METİN'
  if (title.includes('Handout')) return '📑 HANDOUT'
  if (title.includes('Sunum')) return '📊 SUNUM'
  if (title.includes('Kahoot')) return '❓ KAHOOT'
  if (title.includes('Özet')) return '📝 ÖZET'
  return '📎 PDF'
}

function getBadgeClass(title: string): string {
  if (title.includes('Ana')) return 'badgeAna'
  if (title.includes('Handout')) return 'badgeHandout'
  if (title.includes('Sunum')) return 'badgeSunum'
  if (title.includes('Kahoot')) return 'badgeKahoot'
  return 'badgeDefault'
}

// Topic-specific file upload
async function handleTopicSpecificUpload(e: Event, topic: CurriculumTopic) {
  const target = e.target as HTMLInputElement
  if (!target.files || target.files.length === 0) return

  const files = Array.from(target.files)
  const slug = `${topic.no}-${topic.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}`

  isUploadingBatch.value = true
  batchProgress.value = { current: 0, total: files.length, currentFileName: '', subStatus: '' }

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    batchProgress.value.current = i + 1
    batchProgress.value.currentFileName = file.name
    batchProgress.value.subStatus = ''

    try {
      const res = await uploadFileToR2Client(file, `files/${slug}`, (status) => {
        batchProgress.value.subStatus = status
      })

      if (res.success) {
        topic.files.push({
          title: formatSmartFileTitle(file.name),
          href: res.href
        })
      }
    } catch (err: any) {
      console.error('Upload failed:', err)
      feedbackType.value = 'error'
      feedbackMsg.value = `"${file.name}" yüklenirken hata: ${err.data?.statusMessage || err.message}`
    }
  }

  isUploadingBatch.value = false
  target.value = ''
  if (!feedbackMsg.value) {
    feedbackType.value = 'success'
    feedbackMsg.value = 'Dosyalar başarıyla eklendi!'
    setTimeout(() => { feedbackMsg.value = '' }, 4000)
  }
}

// ==========================================
// 🛡️ CONFIRMATION / DELETE DIALOG SYSTEM
// ==========================================
interface ConfirmDialogState {
  isOpen: boolean
  title: string
  message: string
  itemName?: string
  itemSubtext?: string
  confirmText?: string
  cancelText?: string
  icon?: string
  onConfirm: () => void | Promise<void>
}

const confirmDialog = ref<ConfirmDialogState>({
  isOpen: false,
  title: '',
  message: '',
  itemName: '',
  itemSubtext: '',
  confirmText: 'Evet, Sil',
  cancelText: 'Vazgeç',
  icon: '🗑️',
  onConfirm: () => {}
})

function triggerConfirm(options: {
  title: string
  message: string
  itemName?: string
  itemSubtext?: string
  confirmText?: string
  cancelText?: string
  icon?: string
  onConfirm: () => void | Promise<void>
}) {
  confirmDialog.value = {
    isOpen: true,
    title: options.title,
    message: options.message,
    itemName: options.itemName || '',
    itemSubtext: options.itemSubtext || '',
    confirmText: options.confirmText || 'Evet, Sil',
    cancelText: options.cancelText || 'Vazgeç',
    icon: options.icon || '🗑️',
    onConfirm: options.onConfirm
  }
}

async function handleConfirmDialogAction() {
  const cb = confirmDialog.value.onConfirm
  confirmDialog.value.isOpen = false
  if (cb) {
    await cb()
  }
}

function confirmDeleteTopic(topic: CurriculumTopic) {
  const fileCount = topic.files ? topic.files.length : 0
  triggerConfirm({
    title: 'Konuyu Sil',
    message: 'Bu konuyu ve bağlı tüm dosyalarını silmek istediğinizden emin misiniz?',
    itemName: `#${topic.no} - ${topic.title}`,
    itemSubtext: fileCount > 0 ? `⚠️ Bu konuya ait ${fileCount} adet dosya da listeden silinecektir.` : undefined,
    confirmText: 'Evet, Konuyu Sil',
    icon: '🗑️',
    onConfirm: () => {
      const idx = currentStepTopics.value.findIndex(t => t.no === topic.no && t.title === topic.title)
      if (idx !== -1) {
        currentStepTopics.value.splice(idx, 1)
        feedbackType.value = 'success'
        feedbackMsg.value = `"${topic.title}" konusu silindi.`
        setTimeout(() => { feedbackMsg.value = '' }, 3000)
      }
    }
  })
}

function confirmRemoveFile(topic: CurriculumTopic, fileIdx: number) {
  const file = topic.files[fileIdx]
  triggerConfirm({
    title: 'Dosyayı Kaldır',
    message: `"${topic.title}" konusuna bağlı bu dosyayı listeden kaldırmak istiyor musunuz?`,
    itemName: file ? file.title : 'Dosya',
    confirmText: 'Evet, Kaldır',
    icon: '📄',
    onConfirm: () => {
      topic.files.splice(fileIdx, 1)
      feedbackType.value = 'success'
      feedbackMsg.value = `"${file?.title || 'Dosya'}" kaldırıldı.`
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  })
}

// Announcements Slider State & Actions
const selectedAnnouncementIdx = ref(0)

const announcementsList = computed<AnnouncementData[]>(() => {
  if (!Array.isArray(content.value.announcements) || content.value.announcements.length === 0) {
    content.value.announcements = ensureAnnouncementsList(
      content.value.announcement,
      content.value.announcements
    )
  }
  return content.value.announcements
})

const currentAnnouncement = computed<AnnouncementData>(() => {
  return announcementsList.value[selectedAnnouncementIdx.value] || announcementsList.value[0]
})

function addNewAnnouncement(kind: 'urgent' | 'general' = 'general') {
  const isUrgent = kind === 'urgent'
  const newSlide: AnnouncementData = {
    id: `duyuru-${Date.now()}`,
    kind,
    active: true,
    image: '',
    eyebrow: isUrgent ? 'Son duyuru' : 'Genel duyuru',
    title: isUrgent ? 'Kısa Vadeli Duyuru' : 'Yeni Genel Duyuru',
    description: 'Duyuru açıklamasını buraya yazabilirsiniz.',
    meetings: [],
    buttonText: isUrgent ? 'Bilgi al ↗' : 'İncele →',
    buttonHref: isUrgent ? 'mailto:info@young-professionals.eu' : '#kutuphane'
  }
  if (isUrgent) {
    announcementsList.value.unshift(newSlide)
    selectedAnnouncementIdx.value = 0
  } else {
    announcementsList.value.push(newSlide)
    selectedAnnouncementIdx.value = announcementsList.value.length - 1
  }
}

function moveAnnouncement(idx: number, delta: number) {
  const targetIdx = idx + delta
  if (targetIdx < 0 || targetIdx >= announcementsList.value.length) return
  const [item] = announcementsList.value.splice(idx, 1)
  announcementsList.value.splice(targetIdx, 0, item)
  selectedAnnouncementIdx.value = targetIdx
}

async function handleAnnouncementImageUpload(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files || !target.files[0] || !currentAnnouncement.value) return
  const file = target.files[0]
  try {
    const res = await uploadFileToR2Client(file, 'announcements')
    if (res.success && res.href) {
      currentAnnouncement.value.image = res.href
      feedbackType.value = 'success'
      feedbackMsg.value = 'Duyuru görseli yüklendi!'
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  } catch (err: any) {
    alert('Görsel yüklenemedi: ' + (err.data?.statusMessage || err.message))
  } finally {
    target.value = ''
  }
}

function confirmDeleteAnnouncement(aIdx: number) {
  if (announcementsList.value.length <= 1) return
  const ann = announcementsList.value[aIdx]
  triggerConfirm({
    title: 'Duyuruyu Sil',
    message: 'Bu duyuruyu slider listesinden silmek istediğinizden emin misiniz?',
    itemName: ann?.title || `${aIdx + 1}. Duyuru`,
    confirmText: 'Evet, Sil',
    icon: '📢',
    onConfirm: () => {
      announcementsList.value.splice(aIdx, 1)
      if (selectedAnnouncementIdx.value >= announcementsList.value.length) {
        selectedAnnouncementIdx.value = Math.max(0, announcementsList.value.length - 1)
      }
      feedbackType.value = 'success'
      feedbackMsg.value = 'Duyuru silindi.'
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  })
}

function confirmDeleteMeeting(mIdx: number) {
  const meetings = currentAnnouncement.value?.meetings
  if (!meetings) return
  const meeting = meetings[mIdx]
  triggerConfirm({
    title: 'Buluşma Tarihini Sil',
    message: 'Bu buluşma tarihini listeden silmek istediğinizden emin misiniz?',
    itemName: meeting ? `${meeting.title} (${meeting.dateRange} ${meeting.monthYear})` : 'Buluşma',
    confirmText: 'Evet, Sil',
    icon: '📅',
    onConfirm: () => {
      meetings.splice(mIdx, 1)
      feedbackType.value = 'success'
      feedbackMsg.value = 'Buluşma tarihi silindi.'
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  })
}

function confirmDeleteBook(bIdx: number) {
  const book = content.value.readingPlanBooks[bIdx]
  triggerConfirm({
    title: 'Kitabı Kaldır',
    message: 'Bu kitabı okuma planından silmek istediğinizden emin misiniz?',
    itemName: book ? `${book.title} (${book.author})` : 'Kitap',
    confirmText: 'Evet, Kitabı Sil',
    icon: '📚',
    onConfirm: () => {
      content.value.readingPlanBooks.splice(bIdx, 1)
      feedbackType.value = 'success'
      feedbackMsg.value = `"${book?.title || 'Kitap'}" silindi.`
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  })
}

function confirmDeletePlatform(pIdx: number) {
  const plat = content.value.activityPlatforms[pIdx]
  triggerConfirm({
    title: 'Platformu Sil',
    message: 'Bu gençlik platformunu listeden silmek istediğinizden emin misiniz?',
    itemName: plat,
    confirmText: 'Evet, Sil',
    icon: '👥',
    onConfirm: () => {
      content.value.activityPlatforms.splice(pIdx, 1)
      feedbackType.value = 'success'
      feedbackMsg.value = `"${plat}" platformu silindi.`
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  })
}

// Dynamic City Guides / Trips State & Actions
const selectedTripId = ref<string>('')
const newFoodInput = ref('')
const newPrayerInput = ref('')
const newInstitutionInput = ref('')
const isParsingTripPdf = ref(false)

const cityTripsList = computed<CityGuide[]>(() => {
  if (!content.value.cityGuides) {
    content.value.cityGuides = { trips: [] }
  }
  if (!Array.isArray(content.value.cityGuides.trips) || content.value.cityGuides.trips.length === 0) {
    content.value.cityGuides.trips = ensureCityTrips(content.value.cityGuides)
  }
  return content.value.cityGuides.trips
})

const currentTrip = computed<CityGuide | null>(() => {
  const list = cityTripsList.value
  if (!list.length) return null
  return list.find((t) => t.id === selectedTripId.value) || list[0]
})

const addTripModal = ref({
  isOpen: false,
  name: '',
  country: '',
  subtitle: '',
  instagramUrl: ''
})

function openAddTripModal() {
  addTripModal.value = {
    isOpen: true,
    name: '',
    country: 'ALMANYA · ŞEHİR REHBERİ',
    subtitle: '',
    instagramUrl: ''
  }
}

function submitNewTrip() {
  const name = addTripModal.value.name.trim()
  if (!name) return

  const baseId = name
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'gezi'

  const id = cityTripsList.value.some((t) => t.id === baseId)
    ? `${baseId}-${Date.now().toString().slice(-4)}`
    : baseId

  const newTrip: CityGuide = {
    id,
    name,
    country: addTripModal.value.country.trim() || 'GEZİ REHBERİ',
    subtitle: addTripModal.value.subtitle.trim() || `${name} gezi durakları ve öneriler`,
    description: `${name} için gezi durakları, yemek yerleri ve camiler.`,
    coverImage: '/og.png',
    coverAlt: `${name} gezi rehberi`,
    mapsQueryUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`,
    placesIntro: 'Her durağa dokunarak Google Haritalar’da açabilirsiniz.',
    instagramUrl: addTripModal.value.instagramUrl.trim() || '',
    stops: [],
    food: [],
    prayerPlaces: [],
    institutions: []
  }

  cityTripsList.value.push(newTrip)
  selectedTripId.value = newTrip.id
  addTripModal.value.isOpen = false
  feedbackType.value = 'success'
  feedbackMsg.value = `"${name}" gezisi eklendi! Durakları ekleyip kaydetmeyi unutmayın.`
  setTimeout(() => { feedbackMsg.value = '' }, 4000)
}

function confirmDeleteTrip(tripId: string) {
  const idx = cityTripsList.value.findIndex((t) => t.id === tripId)
  if (idx === -1) return
  const trip = cityTripsList.value[idx]
  triggerConfirm({
    title: 'Gezi Rehberini Sil',
    message: 'Bu gezi rehberini ve içindeki tüm durakları silmek istediğinizden emin misiniz?',
    itemName: trip.name,
    confirmText: 'Evet, Geziyi Sil',
    icon: '🗺️',
    onConfirm: () => {
      cityTripsList.value.splice(idx, 1)
      selectedTripId.value = cityTripsList.value[0]?.id || ''
      feedbackType.value = 'success'
      feedbackMsg.value = `"${trip.name}" gezi rehberi silindi.`
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  })
}

function confirmDeleteCityStop(sIdx: number) {
  if (!currentTrip.value) return
  const stop = currentTrip.value.stops[sIdx]
  const cityName = currentTrip.value.name
  triggerConfirm({
    title: `${cityName} Gezi Durağını Sil`,
    message: `Bu durağı ${cityName} gezi rehberinden silmek istediğinizden emin misiniz?`,
    itemName: stop?.name || 'Durak',
    confirmText: 'Evet, Sil',
    icon: '🗺️',
    onConfirm: () => {
      currentTrip.value?.stops.splice(sIdx, 1)
      feedbackType.value = 'success'
      feedbackMsg.value = `${cityName} durağı silindi.`
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  })
}

async function handleTripCoverUpload(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files || !target.files[0] || !currentTrip.value) return
  const file = target.files[0]
  try {
    const res = await uploadFileToR2Client(file, 'trips')
    if (res.success && res.href) {
      currentTrip.value.coverImage = res.href
      feedbackType.value = 'success'
      feedbackMsg.value = 'Gezi kapak görseli güncellendi!'
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  } catch (err: any) {
    alert('Kapak yüklenemedi: ' + (err.data?.statusMessage || err.message))
  } finally {
    target.value = ''
  }
}

function addFoodItem() {
  const val = newFoodInput.value.trim()
  if (!val || !currentTrip.value) return
  currentTrip.value.food.push(val)
  newFoodInput.value = ''
}

function addPrayerItem() {
  const val = newPrayerInput.value.trim()
  if (!val || !currentTrip.value) return
  currentTrip.value.prayerPlaces.push(val)
  newPrayerInput.value = ''
}

function addInstitutionItem() {
  const val = newInstitutionInput.value.trim()
  if (!val || !currentTrip.value) return
  currentTrip.value.institutions.push(val)
  newInstitutionInput.value = ''
}

const bulkStopsModal = ref({
  isOpen: false,
  rawText: ''
})

const parsedBulkCount = computed(() => parseBulkStopsText(bulkStopsModal.value.rawText).length)

function openBulkStopsModal() {
  bulkStopsModal.value = {
    isOpen: true,
    rawText: ''
  }
}

function applyBulkStops() {
  if (!currentTrip.value) return
  const parsed = parseBulkStopsText(bulkStopsModal.value.rawText)
  if (!parsed.length) return
  currentTrip.value.stops.push(...parsed)
  bulkStopsModal.value.isOpen = false
  feedbackType.value = 'success'
  feedbackMsg.value = `${parsed.length} durak "${currentTrip.value.name}" gezisine eklendi!`
  setTimeout(() => { feedbackMsg.value = '' }, 3500)
}

const pdfTripModal = ref({
  isOpen: false,
  source: 'local-pdf' as 'gemini' | 'local-pdf',
  stops: [] as CityStop[],
  food: [] as string[],
  prayerPlaces: [] as string[],
  institutions: [] as string[]
})

async function handleTripPdfUpload(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files || !target.files[0]) return
  const file = target.files[0]

  isParsingTripPdf.value = true
  try {
    const formData = new FormData()
    formData.append('file', file)

    const res = await $fetch<{
      success: boolean
      source: 'gemini' | 'local-pdf'
      extracted: {
        city?: string
        stops: CityStop[]
        food: string[]
        prayerPlaces: string[]
        institutions: string[]
      }
    }>('/api/admin/parse-trip-pdf', {
      method: 'POST',
      body: formData
    })

    if (res.success && res.extracted) {
      pdfTripModal.value = {
        isOpen: true,
        source: res.source,
        stops: res.extracted.stops || [],
        food: res.extracted.food || [],
        prayerPlaces: res.extracted.prayerPlaces || [],
        institutions: res.extracted.institutions || []
      }
    }
  } catch (err: any) {
    feedbackType.value = 'error'
    feedbackMsg.value = err.data?.statusMessage || 'PDF okunamadı.'
    setTimeout(() => { feedbackMsg.value = '' }, 4000)
  } finally {
    isParsingTripPdf.value = false
    target.value = ''
  }
}

function applyPdfExtractedTrip() {
  if (!currentTrip.value) return
  const { stops, food, prayerPlaces, institutions } = pdfTripModal.value
  if (stops.length) currentTrip.value.stops.push(...stops)
  if (food.length) currentTrip.value.food.push(...food)
  if (prayerPlaces.length) currentTrip.value.prayerPlaces.push(...prayerPlaces)
  if (institutions.length) currentTrip.value.institutions.push(...institutions)
  pdfTripModal.value.isOpen = false
  feedbackType.value = 'success'
  feedbackMsg.value = `PDF verileri "${currentTrip.value.name}" gezisine aktarıldı!`
  setTimeout(() => { feedbackMsg.value = '' }, 3500)
}

function openNewEmptyTopic() {
  const nextNo = String(currentStepTopics.value.length + 1).padStart(2, '0')
  currentStepTopics.value.push({
    no: nextNo,
    title: 'Yeni Konu Başlığı',
    files: []
  })
  autoSortCurrentStep()
}

// ==========================================
// 🔄 R2 BUCKET SCANNER & SYNC
// ==========================================
async function syncFromR2Bucket() {
  isSyncing.value = true
  feedbackMsg.value = ''

  try {
    const res = await $fetch<{ success: boolean; totalFiles: number; topicsCount: number; topics: CurriculumTopic[] }>('/api/admin/sync-r2', {
      method: 'POST'
    })

    if (res.success) {
      // Merge discovered topics into current step or report
      feedbackType.value = 'success'
      feedbackMsg.value = `Cloudflare R2 Tarandı: Toplam ${res.totalFiles} dosya ve ${res.topicsCount} konu bulundu!`
      setTimeout(() => { feedbackMsg.value = '' }, 5000)
    }
  } catch (err: any) {
    feedbackType.value = 'error'
    feedbackMsg.value = err.data?.statusMessage || 'R2 taraması başarısız oldu.'
  } finally {
    isSyncing.value = false
  }
}

// Book & Platform actions
interface KdBookItem {
  id: number | string
  title: string
  author: string
  cover: string
  href: string
  vendor?: string
}

const addBookModal = ref({
  isOpen: false,
  title: '',
  author: '',
  href: '',
  cover: '/og.png',
  coverFile: null as File | null,
  coverPreview: '',
  isSubmitting: false,
  error: ''
})

const kdUrlInput = ref('')
const kdUrlLoading = ref(false)
const kdCatalog = ref({
  isOpen: false,
  loading: false,
  error: '',
  search: '',
  page: 1,
  hasMore: false,
  items: [] as KdBookItem[]
})

const filteredKdItems = computed(() => {
  const q = kdCatalog.value.search.trim().toLowerCase()
  if (!q) return kdCatalog.value.items
  return kdCatalog.value.items.filter(
    (b) =>
      b.title.toLowerCase().includes(q) ||
      (b.author || '').toLowerCase().includes(q) ||
      (b.vendor || '').toLowerCase().includes(q)
  )
})

function revokeBookPreview() {
  if (addBookModal.value.coverPreview) {
    URL.revokeObjectURL(addBookModal.value.coverPreview)
    addBookModal.value.coverPreview = ''
  }
}

function openAddBookModal() {
  revokeBookPreview()
  kdUrlInput.value = ''
  kdCatalog.value.error = ''
  addBookModal.value = {
    isOpen: true,
    title: '',
    author: '',
    href: '',
    cover: '/og.png',
    coverFile: null,
    coverPreview: '',
    isSubmitting: false,
    error: ''
  }
}

function closeAddBookModal() {
  revokeBookPreview()
  addBookModal.value.isOpen = false
}

function selectKdBook(item: KdBookItem) {
  revokeBookPreview()
  addBookModal.value.coverFile = null
  addBookModal.value.title = item.title
  addBookModal.value.author = item.author || item.vendor || ''
  addBookModal.value.href = item.href
  addBookModal.value.cover = item.cover || '/og.png'
  addBookModal.value.error = ''
}

async function toggleKdCatalog() {
  kdCatalog.value.isOpen = !kdCatalog.value.isOpen
  if (kdCatalog.value.isOpen && kdCatalog.value.items.length === 0) {
    await loadKdCatalogPage(1)
  }
}

async function loadKdCatalogPage(page: number) {
  kdCatalog.value.loading = true
  kdCatalog.value.error = ''
  try {
    const res = await $fetch<{ products: KdBookItem[]; page: number; hasMore: boolean }>(
      '/api/admin/kitapdunyasi',
      { query: { page } }
    )
    if (page === 1) {
      kdCatalog.value.items = res.products || []
    } else {
      const existingIds = new Set(kdCatalog.value.items.map((x) => x.id))
      const newOnes = (res.products || []).filter((x) => !existingIds.has(x.id))
      kdCatalog.value.items.push(...newOnes)
    }
    kdCatalog.value.page = res.page
    kdCatalog.value.hasMore = res.hasMore
  } catch (err: any) {
    kdCatalog.value.error = err.data?.statusMessage || 'KitapDünyası kataloğu yüklenemedi.'
  } finally {
    kdCatalog.value.loading = false
  }
}

async function fetchBookFromKdUrl() {
  const url = kdUrlInput.value.trim()
  if (!url) return

  kdUrlLoading.value = true
  addBookModal.value.error = ''
  try {
    const res = await $fetch<{ book: KdBookItem }>('/api/admin/kitapdunyasi', {
      query: { url }
    })
    if (res?.book) {
      selectKdBook(res.book)
    }
  } catch (err: any) {
    addBookModal.value.error = err.data?.statusMessage || 'Kitap bilgisi alınamadı.'
  } finally {
    kdUrlLoading.value = false
  }
}

function handleNewBookCoverSelect(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files || !target.files[0]) return

  revokeBookPreview()
  const file = target.files[0]
  addBookModal.value.coverFile = file
  addBookModal.value.coverPreview = URL.createObjectURL(file)
  target.value = ''
}

function clearNewBookCover() {
  revokeBookPreview()
  addBookModal.value.coverFile = null
}

async function submitNewBook() {
  const title = addBookModal.value.title.trim()
  if (!title) {
    addBookModal.value.error = 'Lütfen kitap başlığını girin.'
    return
  }

  addBookModal.value.isSubmitting = true
  addBookModal.value.error = ''

  try {
    let coverUrl = addBookModal.value.cover.trim() || '/og.png'

    if (addBookModal.value.coverFile) {
      const res = await uploadFileToR2Client(addBookModal.value.coverFile, 'books/2026-27')
      if (res.success && res.href) {
        coverUrl = res.href
      }
    }

    content.value.readingPlanBooks.push({
      title,
      author: addBookModal.value.author.trim(),
      cover: coverUrl,
      href: addBookModal.value.href.trim() || 'https://kitapdunyasi.eu'
    })

    closeAddBookModal()
    feedbackType.value = 'success'
    feedbackMsg.value = `"${title}" listeye eklendi. Kalıcı olması için "Değişiklikleri Kaydet" butonuna tıklayın.`
    setTimeout(() => { feedbackMsg.value = '' }, 4000)
  } catch (err: any) {
    addBookModal.value.error = 'Kapak resmi yüklenemedi: ' + (err.data?.statusMessage || err.message)
  } finally {
    addBookModal.value.isSubmitting = false
  }
}

async function handleBookCoverUpload(e: Event, bIdx: number) {
  const target = e.target as HTMLInputElement
  if (!target.files || !target.files[0]) return

  const file = target.files[0]

  try {
    const res = await uploadFileToR2Client(file, 'books/2026-27')
    if (res.success) {
      content.value.readingPlanBooks[bIdx].cover = res.href
      feedbackType.value = 'success'
      feedbackMsg.value = 'Kapak resmi güncellendi!'
      setTimeout(() => { feedbackMsg.value = '' }, 3000)
    }
  } catch (err: any) {
    alert('Kapak resmi yüklenemedi: ' + (err.data?.statusMessage || err.message))
  }
}

// Aktiviteler Table & Modal Actions
const activityModal = ref({
  isOpen: false,
  editIndex: -1,
  originalName: '',
  name: '',
  description: '',
  bannerImage: '',
  bannerAlt: '',
  linkHref: '',
  linkText: '',
  media: [] as ActivityMediaItem[],
  uploadingBanner: false,
  uploadingMedia: false,
  uploadProgressText: '',
  uploadPercent: 0,
  uploadFileName: '',
  uploadStatusText: '',
  error: ''
})

function getActivityMediaCounts(plat: string) {
  const detail = content.value.activityPlatformDetails?.[plat]
  const media = detail?.media || []
  const images = media.filter((m) => m.type === 'image').length
  const videos = media.filter((m) => m.type === 'video').length
  return { images, videos }
}

function openActivityModal(idx: number) {
  if (idx >= 0) {
    const platName = content.value.activityPlatforms[idx] || ''
    const detail = content.value.activityPlatformDetails?.[platName]
    const existingMedia: ActivityMediaItem[] = Array.isArray(detail?.media)
      ? detail!.media.map((m) => ({ ...m }))
      : []

    // Seed legacy bannerImage into the unified media list if not already present
    if (detail?.bannerImage && !existingMedia.some((m) => m.url === detail.bannerImage)) {
      existingMedia.unshift({
        type: 'image',
        url: detail.bannerImage,
        caption: ''
      })
    }

    const firstImg = existingMedia.find((m) => m.type === 'image')?.url || ''

    activityModal.value = {
      isOpen: true,
      editIndex: idx,
      originalName: platName,
      name: platName,
      description: detail?.description || '',
      bannerImage: detail?.bannerImage || firstImg,
      bannerAlt: detail?.bannerAlt || '',
      linkHref: detail?.linkHref || '',
      linkText: detail?.linkText || '',
      media: existingMedia,
      uploadingBanner: false,
      uploadingMedia: false,
      uploadProgressText: '',
      uploadPercent: 0,
      uploadFileName: '',
      uploadStatusText: '',
      error: ''
    }
  } else {
    activityModal.value = {
      isOpen: true,
      editIndex: -1,
      originalName: '',
      name: '',
      description: '',
      bannerImage: '',
      bannerAlt: '',
      linkHref: '',
      linkText: 'Detayları görüntüle ↗',
      media: [],
      uploadingBanner: false,
      uploadingMedia: false,
      uploadProgressText: '',
      uploadPercent: 0,
      uploadFileName: '',
      uploadStatusText: '',
      error: ''
    }
  }
}

function removeActivityMedia(mIdx: number) {
  const removed = activityModal.value.media[mIdx]
  activityModal.value.media.splice(mIdx, 1)
  if (removed && activityModal.value.bannerImage === removed.url) {
    const nextImg = activityModal.value.media.find((m) => m.type === 'image')
    activityModal.value.bannerImage = nextImg ? nextImg.url : ''
  }
}

async function handleActivityModalBannerUpload(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files || !target.files[0]) return
  const file = target.files[0]

  activityModal.value.uploadingBanner = true
  activityModal.value.uploadPercent = 0
  activityModal.value.uploadFileName = file.name
  activityModal.value.uploadStatusText = 'Afiş yükleniyor...'
  activityModal.value.error = ''
  try {
    const res = await uploadFileToR2Client(
      file,
      'flyers',
      (status) => {
        activityModal.value.uploadStatusText = status
      },
      (pct) => {
        activityModal.value.uploadPercent = pct
      }
    )
    if (res.success && res.href) {
      activityModal.value.bannerImage = res.href
    }
  } catch (err: any) {
    activityModal.value.error = 'Afiş yüklenemedi: ' + (err.data?.statusMessage || err.message)
  } finally {
    activityModal.value.uploadingBanner = false
    activityModal.value.uploadPercent = 0
    activityModal.value.uploadFileName = ''
    activityModal.value.uploadStatusText = ''
    target.value = ''
  }
}

async function handleActivityMediaUpload(e: Event) {
  const target = e.target as HTMLInputElement
  if (!target.files || !target.files.length) return

  const files = Array.from(target.files)
  activityModal.value.uploadingMedia = true
  activityModal.value.uploadPercent = 0
  activityModal.value.error = ''

  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      activityModal.value.uploadProgressText = `${i + 1}/${files.length}`
      activityModal.value.uploadFileName = file.name
      activityModal.value.uploadStatusText = `Dosya ${i + 1}/${files.length} hazırlanıyor...`
      const isVideo = file.type.startsWith('video/')
      const res = await uploadFileToR2Client(
        file,
        'activities',
        (status) => {
          activityModal.value.uploadStatusText = `Dosya ${i + 1}/${files.length} · ${status}`
        },
        (filePct) => {
          const totalPct = Math.round(((i + filePct / 100) / files.length) * 100)
          activityModal.value.uploadPercent = Math.min(100, totalPct)
        }
      )
      if (res.success && res.href) {
        activityModal.value.media.push({
          type: isVideo ? 'video' : 'image',
          url: res.href,
          caption: ''
        })
        if (!isVideo && !activityModal.value.bannerImage) {
          activityModal.value.bannerImage = res.href
        }
      }
    }
  } catch (err: any) {
    activityModal.value.error = 'Medya yüklenemedi: ' + (err.data?.statusMessage || err.message)
  } finally {
    activityModal.value.uploadingMedia = false
    activityModal.value.uploadProgressText = ''
    activityModal.value.uploadPercent = 0
    activityModal.value.uploadFileName = ''
    activityModal.value.uploadStatusText = ''
    target.value = ''
  }
}

function saveActivityModal() {
  const trimmedName = activityModal.value.name.trim()
  if (!trimmedName) {
    activityModal.value.error = 'Lütfen aktivite adını girin.'
    return
  }

  if (!content.value.activityPlatformDetails) {
    content.value.activityPlatformDetails = {}
  }

  const editIdx = activityModal.value.editIndex
  const oldName = activityModal.value.originalName

  if (editIdx >= 0) {
    content.value.activityPlatforms[editIdx] = trimmedName
    if (oldName && oldName !== trimmedName && content.value.activityPlatformDetails[oldName]) {
      delete content.value.activityPlatformDetails[oldName]
    }
  } else {
    content.value.activityPlatforms.push(trimmedName)
  }

  const hasDetail =
    activityModal.value.bannerImage ||
    activityModal.value.description.trim() ||
    activityModal.value.linkHref.trim() ||
    activityModal.value.media.length > 0

  if (hasDetail) {
    content.value.activityPlatformDetails[trimmedName] = {
      name: trimmedName,
      bannerImage: activityModal.value.bannerImage || undefined,
      bannerAlt: activityModal.value.bannerAlt || `${trimmedName} afişi`,
      description: activityModal.value.description.trim() || undefined,
      linkHref: activityModal.value.linkHref.trim() || undefined,
      linkText: activityModal.value.linkText.trim() || undefined,
      media: activityModal.value.media.length ? activityModal.value.media : undefined
    }
  }

  activityModal.value.isOpen = false
  feedbackType.value = 'success'
  feedbackMsg.value =
    editIdx >= 0
      ? `"${trimmedName}" güncellendi. Kalıcı olması için "Değişiklikleri Kaydet" butonuna tıklayın.`
      : `"${trimmedName}" eklendi. Kalıcı olması için "Değişiklikleri Kaydet" butonuna tıklayın.`
  setTimeout(() => { feedbackMsg.value = '' }, 4000)
}
</script>

<style scoped>
.adminShell {
  min-height: 100vh;
  background: #0d0d0f;
  color: #ededed;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
}

/* LOGIN SCREEN */
.loginContainer {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.loginCard {
  width: 100%;
  max-width: 420px;
  background: #16161a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 2.5rem 2rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
}

.loginHeader {
  text-align: center;
  margin-bottom: 2rem;
}

.loginLogo {
  width: 64px;
  height: auto;
  margin-bottom: 1rem;
}

.loginHeader h2 {
  font-size: 1.5rem;
  color: #fff;
  margin-bottom: 0.5rem;
}

.loginHeader p {
  font-size: 0.875rem;
  color: #888;
}

.formGroup {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 1.2rem;
}

.formGroup label {
  font-size: 0.8rem;
  font-weight: 600;
  color: #aaa;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

input, textarea, select {
  background: #202026;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  padding: 0.65rem 0.9rem;
  color: #fff;
  font-size: 0.95rem;
  outline: none;
  transition: border-color 0.2s;
}

input:focus, textarea:focus, select:focus {
  border-color: #3b82f6;
}

.primaryBtn {
  width: 100%;
  background: #2563eb;
  color: #fff;
  font-weight: 600;
  padding: 0.75rem;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  transition: background 0.2s;
}

.primaryBtn:hover {
  background: #1d4ed8;
}

.errorAlert {
  background: rgba(239, 68, 68, 0.15);
  border: 1px solid #ef4444;
  color: #fca5a5;
  padding: 0.6rem;
  border-radius: 6px;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.loginFooter {
  text-align: center;
  margin-top: 1.5rem;
}

.loginFooter a {
  color: #60a5fa;
  text-decoration: none;
  font-size: 0.85rem;
}

/* ADMIN DASHBOARD LAYOUT */
.adminLayout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.adminNavbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 2rem;
  background: #16161a;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  position: sticky;
  top: 0;
  z-index: 100;
}

.adminNavLeft {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.navBrand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  color: #fff;
  text-decoration: none;
  font-size: 1.1rem;
}

.miniLogo {
  width: 28px;
  height: auto;
}

.loginTitleRow {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
}

.versionBadge {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #94a3b8;
  letter-spacing: 0.04em;
  display: inline-flex;
  align-items: center;
}

.statusBadge {
  font-size: 0.75rem;
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.3);
  padding: 0.2rem 0.6rem;
  border-radius: 12px;
}

.adminNavRight {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.adminUserBadge {
  font-size: 0.8rem;
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.25);
  padding: 0.35rem 0.75rem;
  border-radius: 9999px;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lastUpdateText {
  font-size: 0.8rem;
  color: #777;
}

.outlineNavBtn {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #ddd;
  padding: 0.45rem 0.9rem;
  border-radius: 6px;
  text-decoration: none;
  font-size: 0.85rem;
  cursor: pointer;
}

.saveBtn {
  background: #10b981;
  color: #fff;
  font-weight: 600;
  border: none;
  padding: 0.5rem 1.2rem;
  border-radius: 6px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.saveBtn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.logoutBtn {
  background: rgba(239, 68, 68, 0.15);
  color: #f87171;
  border: 1px solid rgba(239, 68, 68, 0.3);
  padding: 0.45rem 0.8rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
}

.feedbackToast {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  padding: 0.9rem 1.5rem;
  border-radius: 8px;
  font-weight: 600;
  z-index: 9999;
  box-shadow: 0 10px 30px rgba(0,0,0,0.5);
}

.feedbackToast.success {
  background: #10b981;
  color: #fff;
}

.feedbackToast.error {
  background: #ef4444;
  color: #fff;
}

/* BATCH UPLOAD OVERLAY */
.batchUploadBanner {
  position: fixed;
  top: 70px;
  right: 2rem;
  background: #2563eb;
  color: #fff;
  padding: 1rem 1.5rem;
  border-radius: 10px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  gap: 1rem;
  z-index: 9999;
}

.batchSpinner {
  width: 24px;
  height: 24px;
  border: 3px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* BODY & NAVIGATION DRAWER (EXPAND ON HOVER) */
.adminBody {
  display: flex;
  flex: 1;
  min-height: calc(100vh - 70px);
  position: relative;
}

:deep(.customAdminDrawer) {
  background: #121216 !important;
  border-right: 1px solid #282834 !important;
  transition: width 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
  box-shadow: 4px 0 20px rgba(0, 0, 0, 0.4) !important;
  z-index: 100 !important;
  top: 70px !important;
  height: calc(100vh - 70px) !important;
}

:deep(.drawerNavList) {
  padding: 1.2rem 0.5rem !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 0.5rem !important;
}

:deep(.drawerNavItem) {
  border-radius: 8px !important;
  color: #94a3b8 !important;
  padding: 0.7rem 0.8rem !important;
  cursor: pointer !important;
  transition: all 0.2s ease !important;
}

:deep(.drawerNavItem:hover) {
  background: #1c1c28 !important;
  color: #fff !important;
}

:deep(.drawerNavItem.activeTabItem),
:deep(.drawerNavItem.v-list-item--active) {
  background: #2563eb !important;
  color: #fff !important;
  font-weight: 700 !important;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35) !important;
}

:deep(.drawerTabIcon) {
  font-size: 1.35rem;
  margin-right: 0.8rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
}

:deep(.drawerTabTitle) {
  font-size: 0.92rem !important;
  font-weight: 600 !important;
  white-space: nowrap !important;
}

.adminContent {
  flex: 1;
  padding: 2rem 2.5rem;
  margin-left: 72px;
  max-width: 1450px;
  width: calc(100% - 72px);
  transition: all 0.2s ease;
}

.sectionHeader {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 2rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding-bottom: 1.5rem;
}

.sectionHeader h2 {
  font-size: 1.5rem;
  color: #fff;
  margin-bottom: 0.3rem;
}

.sectionHeader p {
  color: #777;
  font-size: 0.9rem;
}

.headerActions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.syncBtn {
  background: #1e293b;
  color: #38bdf8;
  border: 1px solid #0284c7;
  padding: 0.45rem 0.9rem;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.syncBtn:hover {
  background: #0284c7;
  color: #fff;
}

.stepSelector {
  display: flex;
  gap: 0.4rem;
}

.stepSelectBtn {
  background: #1c1c22;
  color: #aaa;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 0.45rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.stepSelectBtn.active {
  background: #3b82f6;
  color: #fff;
  border-color: #3b82f6;
}

/* 🚀 MAGIC DROP ZONE */
.magicDropZone {
  background: #16161c;
  border: 2px dashed rgba(59, 130, 246, 0.4);
  border-radius: 14px;
  padding: 2.5rem 2rem;
  text-align: center;
  margin-bottom: 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  transition: all 0.2s;
}

.magicDropZone.isDraggingOver {
  background: rgba(37, 99, 235, 0.15);
  border-color: #3b82f6;
  transform: scale(1.01);
}

.dropZoneIcon {
  font-size: 2.8rem;
}

.dropZoneText h3 {
  font-size: 1.25rem;
  color: #fff;
  margin-bottom: 0.4rem;
}

.dropZoneText p {
  color: #888;
  font-size: 0.9rem;
  max-width: 600px;
  margin: 0 auto;
}

.dropZoneButtons {
  display: flex;
  gap: 1rem;
  margin-top: 0.5rem;
}

.pickerBtn {
  background: #202028;
  color: #ddd;
  border: 1px solid rgba(255, 255, 255, 0.15);
  padding: 0.6rem 1.2rem;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.pickerBtn.primaryPicker {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}

.pickerBtn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.topicToolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.topicToolbarLeft {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}

.addBtn {
  background: #1e293b;
  color: #94a3b8;
  border: 1px dashed rgba(255, 255, 255, 0.2);
  padding: 0.6rem 1.2rem;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.2s;
}

.addBtn:hover {
  background: #334155;
  color: #fff;
}

.sortBtn {
  background: #1e293b;
  color: #38bdf8;
  border: 1px solid rgba(56, 189, 248, 0.3);
  padding: 0.6rem 1.1rem;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  font-size: 0.88rem;
  transition: all 0.2s;
}

.sortBtn:hover {
  background: #0284c7;
  color: #fff;
}

.countBadge {
  font-size: 0.85rem;
  color: #888;
  white-space: nowrap;
}

.topicToolbarRight {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.adminSearchBox {
  display: flex;
  align-items: center;
  background: #1a1a22;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  padding: 0.35rem 0.8rem;
  gap: 0.5rem;
  width: 280px;
  transition: border-color 0.2s;
}

.adminSearchBox:focus-within {
  border-color: #3b82f6;
  background: #20202a;
}

.adminSearchInput {
  background: transparent;
  border: none;
  color: #fff;
  font-size: 0.85rem;
  width: 100%;
  outline: none;
}

.clearSearchBtn {
  background: transparent;
  border: none;
  color: #888;
  cursor: pointer;
  font-size: 0.8rem;
  padding: 2px 4px;
}
.clearSearchBtn:hover {
  color: #fff;
}

/* 📊 VUETIFY CUSTOM ADMIN TABLE */
.adminTableCard {
  background: #141418;
  border: 1px solid #383848;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.4);
}

:deep(.customAdminTable) {
  background: transparent !important;
  color: #e2e8f0 !important;
}

:deep(.customAdminTable .v-table__wrapper > table) {
  border-collapse: collapse !important;
  width: 100% !important;
}

:deep(.customAdminTable .v-table__wrapper > table > thead > tr > th) {
  background: #181822 !important;
  color: #94a3b8 !important;
  font-weight: 800 !important;
  font-size: 0.82rem !important;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  border-bottom: 2px solid #475569 !important;
  padding: 14px 16px !important;
}

:deep(.customAdminTable .v-table__wrapper > table > tbody > tr > td) {
  border-bottom: 1px solid #383848 !important;
  font-size: 0.92rem !important;
  padding: 14px 16px !important;
  vertical-align: middle !important;
}

:deep(.customAdminTable .v-table__wrapper > table > tbody > tr) {
  border-bottom: 1px solid #383848 !important;
  transition: background 0.15s ease;
}

:deep(.customAdminTable .v-table__wrapper > table > tbody > tr:hover:not(.v-data-table__expanded__content)) {
  background: rgba(59, 130, 246, 0.08) !important;
}

:deep(.customAdminTable .v-table__wrapper > table > tbody > tr:nth-child(even):not(.v-data-table__expanded__content)) {
  background: rgba(255, 255, 255, 0.02) !important;
}

:deep(.customAdminTable .v-data-table__expanded__content) {
  background: #0e0e12 !important;
}

:deep(.customAdminTable .v-data-table__expanded__content > td) {
  padding: 0 !important;
  border-bottom: 2px solid rgba(59, 130, 246, 0.4) !important;
}

:deep(.tableNoBadge) {
  display: inline-block;
  background: #26262e;
  color: #38bdf8;
  font-weight: 800;
  font-size: 0.85rem;
  padding: 0.25rem 0.6rem;
  border-radius: 6px;
  border: 1px solid rgba(56, 189, 248, 0.2);
}

:deep(.tableTitleCell) {
  font-weight: 600;
  color: #fff;
  font-size: 0.95rem;
}

:deep(.tableFileCountBadge) {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  background: #24242c;
  color: #888;
}

:deep(.tableFileCountBadge.hasFiles) {
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

:deep(.tableChipsRow) {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}

:deep(.miniFileChip) {
  font-size: 0.65rem;
  font-weight: 800;
  padding: 0.2rem 0.45rem;
  border-radius: 4px;
  white-space: nowrap;
}

:deep(.miniFileMore) {
  font-size: 0.7rem;
  color: #888;
  font-weight: 700;
}

:deep(.noFilesText) {
  font-size: 0.75rem;
  color: #666;
  font-style: italic;
}

:deep(.tableActionsRow) {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.6rem;
  white-space: nowrap;
  flex-wrap: nowrap;
}

:deep(.miniUploadBtn) {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 0.35rem !important;
  white-space: nowrap !important;
  background: #1e3a8a !important;
  color: #93c5fd !important;
  border: 1px solid #3b82f6 !important;
  padding: 0.45rem 0.85rem !important;
  border-radius: 6px !important;
  font-size: 0.8rem !important;
  font-weight: 700 !important;
  cursor: pointer !important;
  line-height: 1 !important;
  flex-shrink: 0 !important;
  transition: all 0.15s ease !important;
}

:deep(.miniUploadBtn:hover) {
  background: #2563eb !important;
  color: #fff !important;
}

:deep(.miniUploadBtn .btnPlus) {
  font-size: 0.95rem;
  line-height: 1;
  font-weight: 900;
}

:deep(.miniUploadBtn .btnText) {
  font-size: 0.8rem;
  line-height: 1;
  font-weight: 700;
  letter-spacing: 0.02em;
}

/* 🔍 EXPANDED ROW STYLING */
:deep(.expandedDetailCell) {
  padding: 0 !important;
  background: #101013 !important;
}

:deep(.expandedTopicContainer) {
  padding: 1.5rem 2rem !important;
  border-top: 1px dashed rgba(59, 130, 246, 0.3) !important;
  border-bottom: 1px dashed rgba(59, 130, 246, 0.3) !important;
  background: linear-gradient(180deg, rgba(37, 99, 235, 0.05) 0%, rgba(16, 16, 19, 0.8) 100%) !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

:deep(.expandedTopicHeader) {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  margin-bottom: 1.2rem !important;
  gap: 1.5rem !important;
  flex-wrap: wrap !important;
}

:deep(.expandedEditRow) {
  display: flex !important;
  align-items: center !important;
  gap: 1.2rem !important;
  flex: 1 !important;
  min-width: 0 !important;
}

:deep(.expandedInputGroup) {
  display: flex !important;
  align-items: center !important;
  gap: 0.5rem !important;
}

:deep(.expandedInputGroup.titleGroup) {
  flex: 1 !important;
  min-width: 0 !important;
}

:deep(.inputLabel) {
  font-size: 0.8rem !important;
  font-weight: 700 !important;
  color: #94a3b8 !important;
  white-space: nowrap !important;
}

:deep(.miniPicker) {
  padding: 0.45rem 0.9rem !important;
  font-size: 0.8rem !important;
}

:deep(.topicNoInput) {
  width: 55px !important;
  text-align: center !important;
  background: #26262e !important;
  color: #3b82f6 !important;
  font-weight: 800 !important;
  font-size: 0.95rem !important;
  border-radius: 6px !important;
  flex-shrink: 0 !important;
  border: 1px solid #3b82f6 !important;
  padding: 0.45rem 0.2rem !important;
}

:deep(.topicTitleInput) {
  flex: 1 !important;
  min-width: 0 !important;
  font-weight: 600 !important;
  font-size: 1.05rem !important;
  background: #181820 !important;
  border: 1px solid #2d2d3d !important;
  border-radius: 6px !important;
  padding: 0.45rem 0.8rem !important;
  color: #fff !important;
}

:deep(.topicTitleInput:focus) {
  border-color: #3b82f6 !important;
  outline: none !important;
}

:deep(.expandedFilesBox) {
  background: #141418 !important;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  border-radius: 10px !important;
  padding: 1.2rem !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

.deleteBtn,
:deep(.deleteBtn) {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  background: rgba(239, 68, 68, 0.18) !important;
  color: #f87171 !important;
  border: 1px solid rgba(239, 68, 68, 0.38) !important;
  padding: 0.45rem 0.75rem !important;
  border-radius: 6px !important;
  cursor: pointer !important;
  font-size: 0.9rem !important;
  line-height: 1 !important;
  transition: all 0.15s ease !important;
}

.deleteBtn:hover,
:deep(.deleteBtn:hover) {
  background: #dc2626 !important;
  color: #ffffff !important;
  border-color: #ef4444 !important;
}

.visualFilesGrid,
:deep(.visualFilesGrid) {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 0.8rem !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

.fileChipCard,
:deep(.fileChipCard) {
  flex: 1 1 270px !important;
  min-width: 250px !important;
  max-width: 100% !important;
  background: #181822 !important;
  border: 1px solid #2d2d3d !important;
  border-radius: 8px !important;
  padding: 0.55rem 0.75rem !important;
  display: flex !important;
  align-items: center !important;
  gap: 0.6rem !important;
  box-sizing: border-box !important;
  transition: all 0.15s ease !important;
}

.fileChipCard:hover,
:deep(.fileChipCard:hover) {
  background: #1f1f2c !important;
  border-color: #3b82f6 !important;
}

.fileTypeBadge,
:deep(.fileTypeBadge) {
  font-size: 0.65rem !important;
  font-weight: 800 !important;
  padding: 0.25rem 0.5rem !important;
  border-radius: 4px !important;
  white-space: nowrap !important;
  flex-shrink: 0 !important;
  line-height: 1.2 !important;
}

.badgeAna, :deep(.badgeAna) { background: #2563eb !important; color: #fff !important; }
.badgeHandout, :deep(.badgeHandout) { background: #059669 !important; color: #fff !important; }
.badgeSunum, :deep(.badgeSunum) { background: #d97706 !important; color: #fff !important; }
.badgeKahoot, :deep(.badgeKahoot) { background: #7c3aed !important; color: #fff !important; }
.badgeDefault, :deep(.badgeDefault) { background: #475569 !important; color: #fff !important; }

.fileChipTitleInput,
:deep(.fileChipTitleInput) {
  flex: 1 1 auto !important;
  min-width: 80px !important;
  width: 100% !important;
  background: transparent !important;
  border: 1px solid transparent !important;
  border-radius: 4px !important;
  padding: 0.25rem 0.4rem !important;
  font-size: 0.85rem !important;
  font-weight: 600 !important;
  color: #f1f5f9 !important;
  text-overflow: ellipsis !important;
}

.fileChipTitleInput:focus,
:deep(.fileChipTitleInput:focus) {
  background: #0f0f15 !important;
  border-color: #3b82f6 !important;
  outline: none !important;
}

.fileChipActions,
:deep(.fileChipActions) {
  display: flex !important;
  align-items: center !important;
  gap: 0.35rem !important;
  flex-shrink: 0 !important;
  margin-left: auto !important;
}

.chipActionBtn,
:deep(.chipActionBtn) {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 28px !important;
  height: 28px !important;
  border-radius: 6px !important;
  cursor: pointer !important;
  font-size: 0.85rem !important;
  line-height: 1 !important;
  transition: all 0.15s ease !important;
  text-decoration: none !important;
  box-sizing: border-box !important;
  flex-shrink: 0 !important;
}

.chipActionBtn.preview,
:deep(.chipActionBtn.preview) {
  background: rgba(37, 99, 235, 0.18) !important;
  border: 1px solid rgba(59, 130, 246, 0.4) !important;
  color: #60a5fa !important;
}

.chipActionBtn.preview:hover,
:deep(.chipActionBtn.preview:hover) {
  background: #2563eb !important;
  border-color: #3b82f6 !important;
  color: #ffffff !important;
  transform: translateY(-1px) !important;
}

.chipActionBtn.delete,
:deep(.chipActionBtn.delete) {
  background: rgba(239, 68, 68, 0.18) !important;
  border: 1px solid rgba(239, 68, 68, 0.38) !important;
  color: #f87171 !important;
}

.chipActionBtn.delete:hover,
:deep(.chipActionBtn.delete:hover) {
  background: #dc2626 !important;
  border-color: #ef4444 !important;
  color: #ffffff !important;
  transform: translateY(-1px) !important;
}

.emptyFilesPlaceholder,
:deep(.emptyFilesPlaceholder) {
  color: #666 !important;
  font-size: 0.85rem !important;
  text-align: center !important;
  padding: 0.5rem !important;
}

/* OTHER TABS (News, Books, etc.) */
.cardBox {
  background: #16161a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 1.5rem;
}

.formGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.meetingsList {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.meetingItem {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  background: #101013;
  padding: 0.8rem;
  border-radius: 8px;
}

.booksGridEditor {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.bookEditorCard {
  background: #16161a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 1.2rem;
  display: flex;
  gap: 1.2rem;
}

.bookCoverPreview {
  width: 120px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.bookCoverPreview img {
  width: 100%;
  height: 160px;
  object-fit: cover;
  border-radius: 6px;
}

.uploadCoverLabel {
  background: #202026;
  color: #aaa;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 0.4rem;
  font-size: 0.75rem;
  border-radius: 4px;
  cursor: pointer;
  text-align: center;
}

.bookFields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.platformsEditorList {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.platformEditorItem {
  background: #16161a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 1rem;
}

.platformItemRow {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.platNameInput {
  flex: 1;
}

.bannerUploadRow {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.miniBannerPreview {
  height: 50px;
  width: auto;
  border-radius: 4px;
}

.citiesEditor {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.cityBox {
  background: #16161a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.cityStopRow {
  display: flex;
  gap: 0.5rem;
}

.subtleAddBtn {
  background: transparent;
  border: 1px dashed rgba(255, 255, 255, 0.2);
  color: #aaa;
  padding: 0.4rem 0.8rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.8rem;
}

/* CONFIRMATION / DELETE MODAL */
:deep(.confirmDeleteModal .v-overlay__content) {
  padding: 1rem !important;
}

.confirmCard {
  background: #15151e !important;
  border: 1px solid #2e2e3e !important;
  border-radius: 16px !important;
  padding: 1.5rem !important;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75) !important;
  overflow: hidden;
}

.confirmCardHeader {
  display: flex;
  align-items: flex-start;
  gap: 1.2rem;
  margin-bottom: 1.2rem;
}

.confirmIconWrapper {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.confirmIcon {
  font-size: 1.5rem;
}

.confirmHeaderInfo {
  flex: 1;
}

.confirmTitle {
  font-size: 1.2rem;
  font-weight: 700;
  color: #fff;
  margin: 0 0 0.35rem 0;
}

.confirmSubtitle {
  font-size: 0.9rem;
  color: #94a3b8;
  line-height: 1.45;
  margin: 0;
}

.confirmCardBody {
  padding: 0 0 1.2rem 0 !important;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.confirmTargetBox {
  background: #0d0d12;
  border: 1px solid #232330;
  border-radius: 10px;
  padding: 0.75rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.confirmTargetLabel {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.confirmTargetName {
  font-size: 0.95rem;
  font-weight: 700;
  color: #f1f5f9;
  word-break: break-word;
}

.confirmSubtext {
  font-size: 0.85rem;
  color: #f59e0b;
  margin: 0;
  line-height: 1.4;
}

.confirmCardActions {
  padding: 0 !important;
  display: flex;
  align-items: center;
  gap: 0.8rem;
}

.confirmBtn {
  padding: 0.65rem 1.25rem;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.cancelBtn {
  background: #242432;
  color: #94a3b8;
}

.cancelBtn:hover {
  background: #323244;
  color: #fff;
}

.dangerBtn {
  background: #dc2626;
  color: #fff;
  box-shadow: 0 4px 14px rgba(220, 38, 38, 0.4);
}

.dangerBtn:hover {
  background: #ef4444;
  box-shadow: 0 6px 18px rgba(239, 68, 68, 0.5);
  transform: translateY(-1px);
}

/* Add Book Modal */
.addBookIconWrapper {
  background: rgba(56, 189, 248, 0.12);
  border-color: rgba(56, 189, 248, 0.25);
}

.kdImportBox {
  background: #0d0d12;
  border: 1px solid #262636;
  border-radius: 10px;
  padding: 0.85rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.kdImportHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.kdImportLabel {
  font-size: 0.82rem;
  font-weight: 700;
  color: #38bdf8;
}

.kdCatalogToggleBtn {
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #7dd3fc;
  padding: 0.3rem 0.65rem;
  border-radius: 6px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.kdCatalogToggleBtn:hover {
  background: rgba(56, 189, 248, 0.22);
}

.kdUrlImportRow {
  display: flex;
  gap: 0.5rem;
}

.kdUrlInput,
.kdSearchInput {
  flex: 1;
  min-width: 0;
  background: #15151e;
  border: 1px solid #2e2e3e;
  color: #f1f5f9;
  border-radius: 6px;
  padding: 0.45rem 0.7rem;
  font-size: 0.82rem;
}

.kdFetchBtn {
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 0.45rem 0.85rem;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.kdFetchBtn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.kdCatalogPanel {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding-top: 0.4rem;
  border-top: 1px solid #232332;
}

.kdGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
  gap: 0.55rem;
  max-height: 230px;
  overflow-y: auto;
  padding-right: 4px;
}

.kdBookItem {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.45rem;
  background: #15151e;
  border: 1px solid #262636;
  border-radius: 8px;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s;
}

.kdBookItem:hover {
  border-color: #38bdf8;
  background: #1a1a26;
}

.kdBookItem.selected {
  border-color: #22c55e;
  background: rgba(34, 197, 94, 0.1);
}

.kdBookThumb {
  width: 38px;
  height: 54px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
  background: #0d0d12;
}

.kdBookMeta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.kdBookTitle {
  font-size: 0.78rem;
  color: #f1f5f9;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.25;
}

.kdBookAuthor {
  font-size: 0.7rem;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.kdLoadingText,
.kdEmptyText {
  font-size: 0.8rem;
  color: #94a3b8;
  text-align: center;
  padding: 0.75rem;
}

.kdErrorText {
  font-size: 0.8rem;
  color: #f87171;
  padding: 0.4rem 0.6rem;
  background: rgba(239, 68, 68, 0.1);
  border-radius: 6px;
}

.kdLoadMoreRow {
  display: flex;
  justify-content: center;
}

.kdLoadMoreBtn {
  background: #242432;
  color: #cbd5e1;
  border: 1px solid #323244;
  border-radius: 6px;
  padding: 0.35rem 0.9rem;
  font-size: 0.78rem;
  cursor: pointer;
}

.kdLoadMoreBtn:hover:not(:disabled) {
  background: #323244;
  color: #fff;
}

.addBookModalLayout {
  display: flex;
  gap: 1.25rem;
  align-items: flex-start;
}

.addBookCoverCol {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  width: 120px;
  flex-shrink: 0;
}

.addBookCoverImg {
  width: 110px;
  height: 155px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #2e2e3e;
  background: #0d0d12;
}

.clearCoverBtn {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 0.75rem;
  cursor: pointer;
  padding: 0.2rem 0.4rem;
  text-decoration: underline;
}

.clearCoverBtn:hover {
  color: #f87171;
}

.addBookFieldsCol {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.primarySubmitBtn {
  background: #c91d27;
  color: #fff;
  box-shadow: 0 4px 14px rgba(201, 29, 39, 0.35);
}

.primarySubmitBtn:hover:not(:disabled) {
  background: #dc2626;
  box-shadow: 0 6px 18px rgba(220, 38, 38, 0.45);
  transform: translateY(-1px);
}

.primarySubmitBtn:disabled,
.cancelBtn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 540px) {
  .addBookModalLayout {
    flex-direction: column;
    align-items: stretch;
  }

  .addBookCoverCol {
    width: 100%;
  }
}

/* Dynamic Trip Editor */
.tripEditorWrapper {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.tripMetaHeader,
.tripStopsHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.tripMetaHeader h3,
.tripStopsHeader h3 {
  margin: 0;
}

.tripSubHint {
  margin: 0.25rem 0 0;
  font-size: 0.8rem;
  color: #94a3b8;
}

.tripMetaGrid {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
}

.tripCoverCol {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  width: 140px;
  flex-shrink: 0;
}

.tripCoverPreview {
  width: 140px;
  height: 95px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #2e2e3e;
  background: #0d0d12;
}

.tripFieldsGrid {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
}

.tripFullCol {
  grid-column: 1 / -1;
}

.tripQuickActions {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.bulkImportBtn,
.pdfImportBtn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.45rem 0.85rem;
  border-radius: 6px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.bulkImportBtn {
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.35);
  color: #7dd3fc;
}

.bulkImportBtn:hover {
  background: rgba(56, 189, 248, 0.24);
}

.pdfImportBtn {
  background: rgba(168, 85, 247, 0.14);
  border: 1px solid rgba(168, 85, 247, 0.35);
  color: #d8b4fe;
}

.pdfImportBtn:hover:not(.disabled) {
  background: rgba(168, 85, 247, 0.24);
}

.pdfImportBtn.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.tripListsGrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.25rem;
}

.tagInputRow {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.8rem;
}

.tagInputRow input {
  flex: 1;
  min-width: 0;
}

.miniAddBtn {
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 0 0.85rem;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.tripChipList {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.tripChip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  background: #1a1a26;
  border: 1px solid #2e2e3e;
  color: #e2e8f0;
  padding: 0.3rem 0.6rem;
  border-radius: 9999px;
  font-size: 0.8rem;
}

.tripChip button {
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 0.75rem;
  padding: 0;
  line-height: 1;
}

.tripChip button:hover {
  color: #f87171;
}

.bulkHintBox {
  background: #0d0d12;
  border: 1px solid #262636;
  border-radius: 8px;
  padding: 0.75rem;
  font-size: 0.8rem;
  color: #94a3b8;
  line-height: 1.5;
}

.bulkHintBox code {
  color: #7dd3fc;
}

.bulkTextarea {
  width: 100%;
  background: #0d0d12;
  border: 1px solid #2e2e3e;
  border-radius: 8px;
  color: #f1f5f9;
  padding: 0.75rem;
  font-size: 0.85rem;
  font-family: inherit;
  resize: vertical;
}

.pdfPreviewSummary {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.pdfPreviewChip {
  background: #0d0d12;
  border: 1px solid #2e2e3e;
  padding: 0.35rem 0.75rem;
  border-radius: 8px;
  font-size: 0.82rem;
  color: #e2e8f0;
}

.pdfPreviewList {
  max-height: 240px;
  overflow-y: auto;
  background: #0d0d12;
  border: 1px solid #262636;
  border-radius: 8px;
  padding: 0.65rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.pdfPreviewRow {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
  font-size: 0.82rem;
  color: #e2e8f0;
}

.pdfPreviewRow span {
  color: #64748b;
  font-weight: 700;
}

.pdfPreviewRow small {
  color: #94a3b8;
}

@media (max-width: 720px) {
  .tripMetaGrid {
    flex-direction: column;
  }

  .tripFieldsGrid {
    width: 100%;
    grid-template-columns: 1fr;
  }
}

/* Announcements Carousel Editor Helpers */
.annAddGroup {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.annGeneralAddBtn {
  background: #2563eb;
}

.annGeneralAddBtn:hover {
  background: #1d4ed8;
}

.annCardHeaderActions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.annOrderBtn {
  background: #242432;
  color: #cbd5e1;
  border: 1px solid #323244;
  border-radius: 6px;
  padding: 0.35rem 0.7rem;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.annOrderBtn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.annActiveCheck {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  background: #0d0d12;
  border: 1px solid #2e2e3e;
  border-radius: 8px;
  padding: 0.6rem 0.85rem;
  color: #f1f5f9;
  font-size: 0.88rem;
  cursor: pointer;
}

.annActiveCheck input {
  width: auto;
  margin: 0;
}

.annImageRow {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  flex-wrap: wrap;
}

/* Aktiviteler Table & Media Modal */
.actTableWrap {
  background: #14141c;
  border: 1px solid #262636;
  border-radius: 14px;
  overflow-x: auto;
}

.actTable {
  width: 100%;
  border-collapse: collapse;
  min-width: 640px;
}

.actTable th {
  text-align: left;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
  padding: 0.85rem 1rem;
  border-bottom: 1px solid #262636;
  background: #0f0f15;
}

.actTable td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid #20202e;
  vertical-align: middle;
  font-size: 0.9rem;
}

.actTable tbody tr:last-child td {
  border-bottom: 0;
}

.actTable tbody tr:hover {
  background: rgba(255, 255, 255, 0.025);
}

.actNumBadge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 26px;
  border-radius: 7px;
  background: #1f1f2e;
  color: #94a3b8;
  font-size: 0.78rem;
  font-weight: 700;
}

.actNameCell {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.actTableThumb {
  width: 44px;
  height: 44px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #2e2e3e;
  flex-shrink: 0;
}

.actDescPreview {
  display: block;
  color: #94a3b8;
  font-size: 0.78rem;
  max-width: 280px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.actMediaBadges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.actChip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.2rem 0.55rem;
  border-radius: 9999px;
}

.actChipImg {
  background: rgba(56, 189, 248, 0.14);
  color: #7dd3fc;
}

.actChipVid {
  background: rgba(168, 85, 247, 0.16);
  color: #d8b4fe;
}

.actChipEmpty {
  color: #64748b;
  font-size: 0.8rem;
}

.actLinkAnchor {
  color: #38bdf8;
  font-size: 0.8rem;
  display: inline-block;
  max-width: 220px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-decoration: none;
}

.actLinkAnchor:hover {
  text-decoration: underline;
}

.actRowActions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.45rem;
}

.actEditBtn {
  background: #232333;
  color: #e2e8f0;
  border: 1px solid #323246;
  border-radius: 7px;
  padding: 0.4rem 0.75rem;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.actEditBtn:hover {
  background: #2e2e44;
  color: #fff;
}

.actModalBody {
  max-height: 68vh;
  overflow-y: auto;
}

.actModalSection {
  border-top: 1px solid #262636;
  padding-top: 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.actModalSectionLabel {
  font-size: 0.82rem;
  font-weight: 700;
  color: #cbd5e1;
  display: block;
}

.actModalSubHint {
  display: block;
  font-size: 0.74rem;
  color: #64748b;
  margin-top: 2px;
}

.actCoverBtn {
  border: 0;
  cursor: pointer;
}

.actCoverBtn.is-cover {
  background: rgba(245, 158, 11, 0.92);
  color: #0d0d12;
}

.actGalleryHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.actAddMediaBtn {
  background: #2563eb;
  color: #fff;
  padding: 0.4rem 0.85rem;
  border-radius: 7px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.actAddMediaBtn.disabled,
.uploadCoverLabel.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.actMediaGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 0.75rem;
}

.actMediaCard {
  background: #0d0d12;
  border: 1px solid #262636;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.actMediaPreviewWrap {
  position: relative;
  aspect-ratio: 4 / 3;
  background: #000;
}

.actMediaPreview {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.actMediaTypeTag {
  position: absolute;
  left: 6px;
  bottom: 6px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  font-size: 0.68rem;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 5px;
}

.actMediaRemoveBtn {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  border: 0;
  background: rgba(220, 38, 38, 0.9);
  color: #fff;
  font-size: 0.72rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.actMediaCaptionInput {
  border: 0 !important;
  border-top: 1px solid #262636 !important;
  border-radius: 0 !important;
  padding: 0.4rem 0.55rem !important;
  font-size: 0.75rem !important;
  background: #0d0d12 !important;
}

.actMediaEmptyHint {
  margin: 0;
  font-size: 0.8rem;
  color: #64748b;
}

/* Upload Progress Bar inside Activity Modal */
.actUploadProgressBox {
  background: #0d0d12;
  border: 1px solid #2e3450;
  border-radius: 10px;
  padding: 0.75rem 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.actUploadProgressMeta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.actUploadFileName {
  font-size: 0.8rem;
  font-weight: 600;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.actUploadPercentBadge {
  font-size: 0.78rem;
  font-weight: 700;
  color: #38bdf8;
  flex-shrink: 0;
}

.actUploadProgressTrack {
  width: 100%;
  height: 8px;
  border-radius: 9999px;
  background: #1f2438;
  overflow: hidden;
}

.actUploadProgressFill {
  height: 100%;
  border-radius: 9999px;
  background: linear-gradient(90deg, #2563eb 0%, #38bdf8 100%);
  transition: width 0.18s ease;
}

.actUploadStatusText {
  font-size: 0.75rem;
  color: #94a3b8;
}
</style>
