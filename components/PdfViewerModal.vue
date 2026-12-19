<template>
  <v-dialog
    :model-value="modelValue"
    :fullscreen="isMobile"
    :max-width="isMobile ? undefined : '1050px'"
    :height="isMobile ? undefined : '92vh'"
    scrollable
    @update:model-value="handleDialogUpdate"
  >
    <v-card
      class="pdfModalCard d-flex flex-column h-100 pa-0 elevation-6"
      :rounded="isMobile ? '0' : 'xl'"
    >
      <!-- Sticky Header with Guaranteed Back & Close Controls -->
      <header class="pdfModalHeader">
        <div class="pdfHeaderLeft">
          <button
            type="button"
            class="pdfBackBtn"
            aria-label="Geri dön ve kapat"
            @click="closeModal"
          >
            <v-icon icon="mdi-arrow-left" size="18"></v-icon>
            <span>Geri</span>
          </button>

          <div class="pdfTitleWrap">
            <div class="pdfTitle" :title="file?.name">{{ file?.name }}</div>
            <div v-if="file?.folderPath" class="pdfSubtitle" :title="file?.folderPath">
              {{ file?.folderPath }}
            </div>
          </div>
        </div>

        <div class="pdfHeaderActions">
          <!-- Audio Button inside Viewer -->
          <v-btn
            v-if="file?.hasAudio"
            color="primary"
            variant="flat"
            size="small"
            rounded="pill"
            class="font-weight-bold d-none d-sm-inline-flex"
            prepend-icon="mdi-headphones"
            @click="$emit('play-audio', file)"
          >
            Audio
          </v-btn>

          <!-- Open in new tab -->
          <v-btn
            v-if="file?.previewUrl"
            variant="tonal"
            size="small"
            rounded="pill"
            class="font-weight-medium d-none d-md-inline-flex"
            prepend-icon="mdi-open-in-new"
            :href="file?.previewUrl"
            target="_blank"
          >
            Yeni Sekme
          </v-btn>

          <!-- Download (label on sm+, icon on xs) -->
          <a
            v-if="file?.downloadUrl"
            :href="file.downloadUrl"
            target="_blank"
            rel="noreferrer"
            class="pdfActionIconBtn"
            title="İndir"
            aria-label="İndir"
          >
            <v-icon icon="mdi-download" size="19"></v-icon>
            <span class="d-none d-sm-inline">İndir</span>
          </a>

          <!-- Explicit Close Button -->
          <button
            type="button"
            class="pdfCloseBtn"
            title="Kapat"
            aria-label="Kapat"
            @click="closeModal"
          >
            <v-icon icon="mdi-close" size="20"></v-icon>
          </button>
        </div>
      </header>

      <!-- PDF / Image Viewer Body -->
      <v-card-text class="pdfModalBody flex-grow-1 pa-0 position-relative d-flex flex-column">
        <div v-if="loading" class="pdfLoadingOverlay">
          <v-progress-circular indeterminate color="primary" size="48" width="4" class="mb-3"></v-progress-circular>
          <span class="text-body-2 font-weight-medium">Dosya yükleniyor...</span>
        </div>

        <!-- Direct Image View if the file is an image -->
        <div
          v-if="isImage"
          class="pdfImageWrap"
        >
          <img
            :src="file?.previewUrl"
            :alt="file?.name"
            class="pdfImageEl rounded-lg elevation-4"
            @load="loading = false"
            @error="loading = false; loadError = true"
          />
        </div>

        <!-- PDF Iframe -->
        <iframe
          v-else-if="file?.previewUrl && !loadError"
          :src="file.previewUrl"
          class="pdfIframe"
          title="PDF Önizleme"
          @load="loading = false"
          @error="loading = false; loadError = true"
        ></iframe>

        <!-- Fallback Error State -->
        <div v-else class="pdfErrorState">
          <v-icon icon="mdi-alert-circle-outline" color="warning" size="56" class="mb-3"></v-icon>
          <p class="text-h6 font-weight-bold mb-2">Önizleme yüklenemedi</p>
          <p class="text-body-2 mb-5" style="max-width: 440px; color: rgba(255,255,255,0.72);">
            Tarayıcınız bu dosyayı yerleşik görüntüleyicide açamıyor olabilir. Dosyayı doğrudan indirebilir veya yeni sekmede açabilirsiniz.
          </p>
          <div class="d-flex flex-wrap justify-center gap-2">
            <v-btn
              variant="tonal"
              color="white"
              rounded="pill"
              prepend-icon="mdi-arrow-left"
              @click="closeModal"
            >
              Geri Dön
            </v-btn>
            <v-btn
              v-if="file?.downloadUrl"
              color="primary"
              rounded="pill"
              class="font-weight-bold"
              prepend-icon="mdi-download"
              :href="file.downloadUrl"
              target="_blank"
            >
              Dosyayı İndir
            </v-btn>
            <v-btn
              v-if="file?.previewUrl"
              variant="outlined"
              color="white"
              rounded="pill"
              class="font-weight-medium"
              prepend-icon="mdi-open-in-new"
              :href="file.previewUrl"
              target="_blank"
            >
              Yeni Sekmede Aç
            </v-btn>
          </div>
        </div>
      </v-card-text>

      <!-- Mobile Bottom Bar for One-Handed Closing / Opening -->
      <footer v-if="isMobile" class="pdfMobileFooter">
        <button type="button" class="pdfMobileFooterBack" @click="closeModal">
          <v-icon icon="mdi-arrow-left" size="18"></v-icon>
          <span>Listeye Dön</span>
        </button>

        <div class="pdfMobileFooterRight">
          <a
            v-if="file?.previewUrl"
            :href="file.previewUrl"
            target="_blank"
            rel="noreferrer"
            class="pdfMobileFooterLink"
          >
            <v-icon icon="mdi-open-in-new" size="17"></v-icon>
            <span>Yeni Sekme</span>
          </a>
        </div>
      </footer>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useDisplay } from 'vuetify'
import type { SohbetFile } from '~/server/api/sohbets/index.get'

const props = defineProps<{
  modelValue: boolean
  file: SohbetFile | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'play-audio', file: SohbetFile): void
}>()

const display = useDisplay()
const isMobile = computed(() => display.smAndDown.value)

const loading = ref(true)
const loadError = ref(false)
let timeoutId: ReturnType<typeof setTimeout> | null = null
let hasPushedHistory = false

const isImage = computed(() => {
  if (!props.file) return false
  const url = (props.file.previewUrl || props.file.key || props.file.name || '').toLowerCase()
  return (
    url.endsWith('.png') ||
    url.endsWith('.jpg') ||
    url.endsWith('.jpeg') ||
    url.endsWith('.webp') ||
    url.endsWith('.svg') ||
    (props.file as any).fileType === 'image'
  )
})

function onPopState() {
  if (props.modelValue) {
    hasPushedHistory = false
    emit('update:modelValue', false)
  }
}

function attachHistoryGuard() {
  if (!import.meta.client || hasPushedHistory) return
  window.history.pushState({ pdfViewerOpen: true }, '')
  window.addEventListener('popstate', onPopState)
  hasPushedHistory = true
}

function detachHistoryGuard(goBack: boolean) {
  if (!import.meta.client) return
  window.removeEventListener('popstate', onPopState)
  if (hasPushedHistory) {
    hasPushedHistory = false
    if (goBack) {
      window.history.back()
    }
  }
}

function closeModal() {
  emit('update:modelValue', false)
}

function handleDialogUpdate(value: boolean) {
  emit('update:modelValue', value)
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      attachHistoryGuard()
    } else {
      detachHistoryGuard(true)
    }
  },
  { immediate: true }
)

watch(
  () => props.file,
  () => {
    loading.value = true
    loadError.value = false
    if (timeoutId) clearTimeout(timeoutId)
    // Stop spinner after 8 seconds if browser doesn't dispatch iframe load event
    timeoutId = setTimeout(() => {
      loading.value = false
    }, 8000)
  }
)

onBeforeUnmount(() => {
  if (timeoutId) clearTimeout(timeoutId)
  detachHistoryGuard(false)
})
</script>

<style scoped>
.pdfModalCard {
  background: #1d1d1f;
  overflow: hidden;
}

.pdfModalHeader {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  padding-top: max(10px, env(safe-area-inset-top));
  background: #ffffff;
  color: #1d1d1f;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
  min-width: 0;
}

.pdfHeaderLeft {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.pdfBackBtn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 9999px;
  background: #f5f5f7;
  color: #1d1d1f;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.15s ease;
}

.pdfBackBtn:hover {
  background: #e8e8ed;
}

.pdfTitleWrap {
  flex: 1;
  min-width: 0;
}

.pdfTitle {
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.25;
  color: #1d1d1f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pdfSubtitle {
  font-size: 11.5px;
  color: #6e6e73;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pdfHeaderActions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.pdfActionIconBtn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 36px;
  padding: 0 12px;
  border-radius: 9999px;
  background: #f5f5f7;
  color: #1d1d1f;
  border: 1px solid rgba(0, 0, 0, 0.08);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  flex-shrink: 0;
  transition: background 0.15s ease;
}

.pdfActionIconBtn:hover {
  background: #e8e8ed;
}

.pdfCloseBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 9999px;
  border: 0;
  background: #1d1d1f;
  color: #ffffff;
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity 0.15s ease;
}

.pdfCloseBtn:hover {
  opacity: 0.85;
}

.pdfModalBody {
  flex: 1;
  min-height: 0;
  background: #232325;
  overflow: hidden;
}

.pdfLoadingOverlay {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(35, 35, 37, 0.88);
  color: #ffffff;
  pointer-events: none;
}

.pdfImageWrap {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  overflow: auto;
}

.pdfImageEl {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.pdfIframe {
  width: 100%;
  height: 100%;
  flex: 1;
  min-height: 0;
  border: 0;
  background: #ffffff;
}

.pdfErrorState {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  text-align: center;
  color: #ffffff;
}

.pdfMobileFooter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  padding-bottom: max(10px, env(safe-area-inset-bottom));
  background: #ffffff;
  border-top: 1px solid rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
}

.pdfMobileFooterBack {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 16px;
  border-radius: 9999px;
  border: 0;
  background: #1d1d1f;
  color: #ffffff;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
}

.pdfMobileFooterLink {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 14px;
  border-radius: 9999px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: #f5f5f7;
  color: #1d1d1f;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}

.gap-2 {
  gap: 8px;
}

@media (max-width: 599px) {
  .pdfActionIconBtn {
    width: 36px;
    padding: 0;
    justify-content: center;
  }

  .pdfTitle {
    font-size: 13.5px;
  }
}
</style>
