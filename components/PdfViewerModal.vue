<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="pdfBackdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="file?.name || 'PDF Önizleme'"
      @click.self="closeModal"
    >
      <div class="pdfShell">
        <!-- Minimal App-Style Header: Single Back Arrow + Title + Actions -->
        <header class="pdfModalHeader">
          <button
            type="button"
            class="pdfBackIconBtn"
            aria-label="Geri dön"
            title="Geri"
            @click="closeModal"
          >
            <v-icon icon="mdi-arrow-left" size="22"></v-icon>
          </button>

          <div class="pdfTitleWrap">
            <div class="pdfTitle" :title="file?.name">{{ file?.name }}</div>
            <div v-if="file?.folderPath" class="pdfSubtitle" :title="file?.folderPath">
              {{ file?.folderPath }}
            </div>
          </div>

          <div class="pdfHeaderActions">
            <button
              v-if="file?.hasAudio"
              type="button"
              class="pdfActionIconBtn d-none d-sm-inline-flex"
              title="Audio"
              aria-label="Audio"
              @click="file && $emit('play-audio', file)"
            >
              <v-icon icon="mdi-headphones" size="20"></v-icon>
            </button>

            <a
              v-if="file?.previewUrl"
              :href="file.previewUrl"
              target="_blank"
              rel="noreferrer"
              class="pdfActionIconBtn d-none d-sm-inline-flex"
              title="Yeni Sekme"
              aria-label="Yeni Sekme"
            >
              <v-icon icon="mdi-open-in-new" size="18"></v-icon>
            </a>

            <a
              v-if="file?.downloadUrl"
              :href="file.downloadUrl"
              target="_blank"
              rel="noreferrer"
              class="pdfActionIconBtn"
              title="İndir"
              aria-label="İndir"
            >
              <v-icon icon="mdi-download" size="20"></v-icon>
            </a>
          </div>
        </header>

        <!-- Zero-Transform Full-Bleed Viewer Body -->
        <div class="pdfModalBody">
          <div v-if="loading" class="pdfLoadingOverlay">
            <v-progress-circular indeterminate color="primary" size="48" width="4" class="mb-3"></v-progress-circular>
            <span class="text-body-2 font-weight-medium">Dosya yükleniyor...</span>
          </div>

          <!-- Direct Image View -->
          <div v-if="isImage" class="pdfImageWrap">
            <img
              :src="file?.previewUrl"
              :alt="file?.name"
              class="pdfImageEl"
              @load="loading = false"
              @error="loading = false; loadError = true"
            />
          </div>

          <!-- Full-Width/Height PDF Iframe -->
          <iframe
            v-else-if="iframeSrc && !loadError"
            :key="iframeSrc"
            :src="iframeSrc"
            class="pdfIframe"
            title="PDF Önizleme"
            @load="loading = false"
            @error="loading = false; loadError = true"
          ></iframe>

          <!-- Fallback Error State -->
          <div v-else class="pdfErrorState">
            <v-icon icon="mdi-alert-circle-outline" color="warning" size="56" class="mb-3"></v-icon>
            <p class="text-h6 font-weight-bold mb-2">Önizleme yüklenemedi</p>
            <p class="text-body-2 mb-5" style="max-width: 440px; color: rgba(255,255,255,0.75);">
              Tarayıcınız bu dosyayı yerleşik görüntüleyicide açamıyor olabilir. Dosyayı doğrudan indirebilir veya yeni sekmede açabilirsiniz.
            </p>
            <div class="d-flex flex-wrap justify-center gap-2">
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
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import type { SohbetFile } from '~/server/api/sohbets/index.get'

const props = defineProps<{
  modelValue: boolean
  file: SohbetFile | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'play-audio', file: SohbetFile): void
}>()

const loading = ref(true)
const loadError = ref(false)
let timeoutId: ReturnType<typeof setTimeout> | null = null
let hasPushedHistory = false
let previousBodyOverflow = ''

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

const iframeSrc = computed(() => props.file?.previewUrl || '')

function onPopState() {
  if (props.modelValue) {
    hasPushedHistory = false
    emit('update:modelValue', false)
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.modelValue) {
    closeModal()
  }
}

function onOpen() {
  if (!import.meta.client) return
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKeyDown)
  if (!hasPushedHistory) {
    window.history.pushState({ pdfViewerOpen: true }, '')
    window.addEventListener('popstate', onPopState)
    hasPushedHistory = true
  }
}

function onClose(goBack: boolean) {
  if (!import.meta.client) return
  document.body.style.overflow = previousBodyOverflow
  window.removeEventListener('keydown', onKeyDown)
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

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      loading.value = true
      loadError.value = false
      if (timeoutId) clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        loading.value = false
      }, 8000)
      onOpen()
    } else {
      if (timeoutId) clearTimeout(timeoutId)
      onClose(true)
    }
  },
  { immediate: true }
)

watch(
  () => props.file,
  () => {
    if (!props.modelValue) return
    loading.value = true
    loadError.value = false
    if (timeoutId) clearTimeout(timeoutId)
    timeoutId = setTimeout(() => {
      loading.value = false
    }, 8000)
  }
)

onBeforeUnmount(() => {
  if (timeoutId) clearTimeout(timeoutId)
  onClose(false)
})
</script>

<style scoped>
.pdfBackdrop {
  position: fixed;
  inset: 0;
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  padding: 20px;
}

.pdfShell {
  width: min(1050px, 100%);
  height: min(92vh, 100%);
  display: flex;
  flex-direction: column;
  background: #232325;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
}

.pdfModalHeader {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  padding-top: max(8px, env(safe-area-inset-top));
  background: #ffffff;
  color: #1d1d1f;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
}

.pdfBackIconBtn,
.pdfActionIconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 9999px;
  border: 0;
  background: transparent;
  color: #1d1d1f;
  cursor: pointer;
  flex-shrink: 0;
  text-decoration: none;
  transition: background 0.15s ease;
}

.pdfBackIconBtn:hover,
.pdfActionIconBtn:hover {
  background: #f2f2f7;
}

.pdfTitleWrap {
  flex: 1;
  min-width: 0;
}

.pdfTitle {
  font-size: 15px;
  font-weight: 600;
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
  gap: 2px;
  flex-shrink: 0;
}

.pdfModalBody {
  position: relative;
  flex: 1 1 0%;
  width: 100%;
  height: 100%;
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
  background: rgba(35, 35, 37, 0.9);
  color: #ffffff;
  pointer-events: none;
}

.pdfImageWrap {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  overflow: auto;
}

.pdfImageEl {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 10px;
}

.pdfIframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  background: #232325;
}

.pdfErrorState {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  text-align: center;
  color: #ffffff;
}

.gap-2 {
  gap: 8px;
}

/* True Edge-to-Edge Fullscreen on Smartphones & Tablets */
@media (max-width: 959px) {
  .pdfBackdrop {
    padding: 0;
    background: #232325;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }

  .pdfShell {
    width: 100vw;
    height: 100dvh;
    max-width: 100%;
    max-height: 100%;
    border-radius: 0;
    box-shadow: none;
  }
}
</style>
