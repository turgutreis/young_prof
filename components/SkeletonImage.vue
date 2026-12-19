<template>
  <span class="skelImgWrap">
    <span v-if="!isLoaded && !hasError" class="skelShimmer skelImgPlaceholder" aria-hidden="true"></span>
    <img
      ref="imgRef"
      :src="src"
      :alt="alt"
      :loading="loading"
      :class="['skelImgEl', imgClass, { 'is-loaded': isLoaded }]"
      @load="handleLoad"
      @error="handleError"
    />
  </span>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'

const props = withDefaults(
  defineProps<{
    src: string
    alt: string
    loading?: 'lazy' | 'eager'
    imgClass?: string
  }>(),
  {
    loading: 'lazy',
    imgClass: ''
  }
)

const imgRef = ref<HTMLImageElement | null>(null)
const isLoaded = ref(false)
const hasError = ref(false)

function checkComplete() {
  const el = imgRef.value
  if (el && el.complete && el.naturalWidth > 0) {
    isLoaded.value = true
  }
}

function handleLoad() {
  isLoaded.value = true
  hasError.value = false
}

function handleError() {
  hasError.value = true
  isLoaded.value = true
}

watch(
  () => props.src,
  () => {
    isLoaded.value = false
    hasError.value = false
    checkComplete()
  }
)

onMounted(() => {
  checkComplete()
})
</script>

<style scoped>
.skelImgWrap {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #e9e9ee;
}

.skelImgPlaceholder {
  position: absolute;
  inset: 0;
  z-index: 1;
}

.skelImgEl {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  opacity: 0;
  transition: opacity 0.35s ease;
}

.skelImgEl.is-loaded {
  opacity: 1;
}
</style>
