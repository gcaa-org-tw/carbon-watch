<script setup lang="ts">
interface Props {
  策略內容: string
}

defineProps<Props>()
</script>

<template>
  <div class="mt-8">
    <h3 class="detail-heading mb-4">
      關鍵減量策略
    </h3>
    <div class="detail-card px-6 py-5">
      <p class="text-[14.5px] text-earth-brown leading-[1.85] whitespace-pre-wrap">
        {{ 策略內容 || '尚無資料' }}
      </p>
    </div>
  </div>
</template>
