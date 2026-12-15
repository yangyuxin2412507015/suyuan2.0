<script setup>
import { ref, watch } from 'vue';
import QRCode from 'qrcode';

// 溯源码二维码：把溯源查询地址生成 SVG，扫码即可跳到溯源页
const props = defineProps({
    wenben: {
        type: String,
        default: ''
    },
    size: {
        type: Number,
        default: 168
    }
});

const svg = ref('');

watch(
    () => [props.wenben, props.size],
    async ([zhi, daxiao]) => {
        if (!zhi) {
            svg.value = '';
            return;
        }
        try {
            svg.value = await QRCode.toString(zhi, {
                type: 'svg',
                margin: 1,
                width: daxiao,
                color: {
                    dark: '#0f172a',
                    light: '#ffffff'
                }
            });
        } catch (err) {
            svg.value = '';
        }
    },
    { immediate: true }
);
</script>

<template>
    <div class="ct-erweima">
        <!-- 内容由本地 qrcode 库生成，不涉及外部输入 -->
        <div v-if="svg" class="ct-erweima-svg" v-html="svg"></div>
        <div v-else class="ct-erweima-kong">输入溯源码后生成二维码</div>
    </div>
</template>

<style scoped>
.ct-erweima {
    display: inline-flex;
    padding: 10px;
    border-radius: 12px;
    background: #ffffff;
    border: 1px solid var(--ct-border);
}

.ct-erweima-svg :deep(svg) {
    display: block;
}

.ct-erweima-kong {
    width: 168px;
    height: 168px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: #94a3b8;
    text-align: center;
    padding: 0 12px;
}
</style>
