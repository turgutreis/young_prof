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
            <div v-if="pageCount > 0 && !isImage" class="pdfSubtitle">
              {{ pageCount }} sayfa
            </div>
            <div v-else-if="file?.folderPath" class="pdfSubtitle" :title="file?.folderPath">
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

        <!-- Full-Width PDF.js Canvas Viewer Body -->
        <div ref="scrollContainerRef" class="pdfModalBody">
          <div v-if="loading" class="pdfLoadingOverlay">
            <v-progress-circular indeterminate color="primary" size="46" width="4" class="mb-3"></v-progress-circular>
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

          <!-- Fallback Error State -->
          <div v-else-if="loadError" class="pdfErrorState">
            <v-icon icon="mdi-alert-circle-outline" color="warning" size="56" class="mb-3"></v-icon>
            <p class="text-h6 font-weight-bold mb-2">Önizleme yüklenemedi</p>
            <p class="text-body-2 mb-5" style="max-width: 440px; color: rgba(255,255,255,0.75);">
              Dosyayı doğrudan indirebilir veya yeni sekmede açabilirsiniz.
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

          <!-- Crisp Full-Width PDF Pages rendered via PDF.js -->
          <div v-else ref="pagesContainerRef" class="pdfPagesContainer"></div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import type { SohbetFile } from '~/server/api/sohbets/index.get'

const props = defineProps<{
  modelValue: boolean
  file: SohbetFile | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'play-audio', file: SohbetFile): void
}>()

const scrollContainerRef = ref<HTMLElement | null>(null)
const pagesContainerRef = ref<HTMLElement | null>(null)

const loading = ref(false)
const loadError = ref(false)
const pageCount = ref(0)

let activeRenderRun = 0
let currentPdfDoc: any = null
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let hasPushedHistory = false
let previousBodyOverflow = ''
let lastRenderedWidth = 0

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

async function renderPdfPages(url: string) {
  if (!import.meta.client) return
  const runId = ++activeRenderRun
  loading.value = true
  loadError.value = false
  pageCount.value = 0

  await nextTick()
  const container = pagesContainerRef.value
  const scroller = scrollContainerRef.value
  if (!container || !scroller) return

  container.innerHTML = ''
  scroller.scrollTop = 0

  try {
    const pdfjsLib = await import('pdfjs-dist')
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

    if (currentPdfDoc) {
      try {
        await currentPdfDoc.destroy()
      } catch {}
      currentPdfDoc = null
    }

    const loadingTask = pdfjsLib.getDocument({
      url,
      withCredentials: false
    })
    const pdfDoc = await loadingTask.promise

    if (runId !== activeRenderRun) {
      try {
        await pdfDoc.destroy()
      } catch {}
      return
    }

    currentPdfDoc = pdfDoc
    pageCount.value = pdfDoc.numPages

    await paintAllPages(pdfDoc, runId)
  } catch (err) {
    if (runId !== activeRenderRun) return
    console.warn('PDF.js render failed:', err)
    loadError.value = true
  } finally {
    if (runId === activeRenderRun) {
      loading.value = false
    }
  }
}

async function paintAllPages(pdfDoc: any, runId: number) {
  const container = pagesContainerRef.value
  const scroller = scrollContainerRef.value
  if (!container || !scroller) return

  container.innerHTML = ''

  const isCompact = window.innerWidth <= 959
  const horizontalPadding = isCompact ? 0 : 24
  const availableWidth = Math.max(280, scroller.clientWidth - horizontalPadding)
  lastRenderedWidth = scroller.clientWidth

  const dpr = Math.min(window.devicePixelRatio || 1, 2.5)

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    if (runId !== activeRenderRun) return

    const page = await pdfDoc.getPage(pageNum)
    if (runId !== activeRenderRun) return

    const baseViewport = page.getViewport({ scale: 1 })
    const fitScale = availableWidth / baseViewport.width
    const viewport = page.getViewport({ scale: fitScale * dpr })

    const canvas = document.createElement('canvas')
    canvas.className = 'pdfPageCanvas'
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    canvas.style.width = `${Math.floor(availableWidth)}px`
    canvas.style.height = `${Math.floor(baseViewport.height * fitScale)}px`

    container.appendChild(canvas)

    const ctx = canvas.getContext('2d')
    if (ctx) {
      await page.render({
        canvasContext: ctx,
        viewport
      }).promise
    }
  }
}

function handleResize() {
  if (!props.modelValue || !currentPdfDoc || isImage.value) return
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    const scroller = scrollContainerRef.value
    if (!scroller) return
    if (Math.abs(scroller.clientWidth - lastRenderedWidth) < 20) return
    const runId = ++activeRenderRun
    paintAllPages(currentPdfDoc, runId).catch(() => {})
  }, 180)
}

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
  window.addEventListener('resize', handleResize)
  if (!hasPushedHistory) {
    window.history.pushState({ pdfViewerOpen: true }, '')
    window.addEventListener('popstate', onPopState)
    hasPushedHistory = true
  }
}

function onClose(goBack: boolean) {
  if (!import.meta.client) return
  activeRenderRun++
  if (resizeTimer) {
    clearTimeout(resizeTimer)
    resizeTimer = null
  }
  if (currentPdfDoc) {
    try {
      currentPdfDoc.destroy()
    } catch {}
    currentPdfDoc = null
  }
  pageCount.value = 0
  document.body.style.overflow = previousBodyOverflow
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('resize', handleResize)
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
  () => [props.modelValue, props.file?.previewUrl] as const,
  ([isOpen, url]) => {
    if (isOpen && url) {
      onOpen()
      if (isImage.value) {
        loading.value = true
        loadError.value = false
      } else {
        renderPdfPages(url)
      }
    } else if (!isOpen) {
      onClose(true)
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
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
  background: #f5f5f7;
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
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  background: #e5e5ea;
}

.pdfPagesContainer {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 12px 12px 28px;
}

.pdfPagesContainer :deep(.pdfPageCanvas) {
  display: block;
  max-width: 100%;
  background: #ffffff;
  border-radius: 6px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.12);
}

.pdfLoadingOverlay {
  position: sticky;
  top: 0;
  z-index: 4;
  min-height: 240px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #1d1d1f;
}

.pdfImageWrap {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}

.pdfImageEl {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 10px;
}

.pdfErrorState {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  text-align: center;
  background: #232325;
  color: #ffffff;
}

.gap-2 {
  gap: 8px;
}

/* True Edge-to-Edge Fullscreen on Smartphones & Tablets */
@media (max-width: 959px) {
  .pdfBackdrop {
    padding: 0;
    background: #e5e5ea;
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

  .pdfPagesContainer {
    padding: 0 0 24px;
    gap: 8px;
  }

  .pdfPagesContainer :deep(.pdfPageCanvas) {
    border-radius: 0;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.12);
  }
}
</style>
