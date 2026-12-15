<script setup>
import { computed } from 'vue';

// 近 N 天上链趋势（SVG 柱状图，无第三方图表依赖）
const props = defineProps({
    shuju: {
        type: Array,
        default: () => []
    },
    gaodu: {
        type: Number,
        default: 180
    }
});

const KUAN = 640;
const BIANJU = 28;

const zuiDa = computed(() => Math.max(1, ...props.shuju.map((xiang) => xiang.shu)));

const zhuTi = computed(() => {
    const geshu = props.shuju.length || 1;
    const kuan = (KUAN - BIANJU * 2) / geshu;
    return props.shuju.map((xiang, suoyin) => {
        const gao = Math.round((xiang.shu / zuiDa.value) * (props.gaodu - 60));
        return {
            ...xiang,
            x: BIANJU + suoyin * kuan + kuan * 0.2,
            y: props.gaodu - 30 - gao,
            width: kuan * 0.6,
            height: Math.max(gao, 2)
        };
    });
});
</script>

<template>
    <div class="ct-qushi">
        <svg :viewBox="`0 0 ${KUAN} ${gaodu}`" preserveAspectRatio="none" class="ct-qushi-svg">
            <defs>
                <linearGradient id="ctZhuTi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.95" />
                    <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.35" />
                </linearGradient>
            </defs>

            <!-- 基线 -->
            <line :x1="BIANJU" :y1="gaodu - 30" :x2="KUAN - BIANJU" :y2="gaodu - 30" stroke="currentColor" stroke-opacity="0.18" />

            <g v-for="zhu in zhuTi" :key="zhu.riqi">
                <rect :x="zhu.x" :y="zhu.y" :width="zhu.width" :height="zhu.height" rx="6" fill="url(#ctZhuTi)" />
                <text :x="zhu.x + zhu.width / 2" :y="zhu.y - 6" text-anchor="middle" class="ct-qushi-shuzi">{{ zhu.shu }}</text>
                <text :x="zhu.x + zhu.width / 2" :y="gaodu - 12" text-anchor="middle" class="ct-qushi-riqi">{{ zhu.riqi }}</text>
            </g>
        </svg>
    </div>
</template>

<style scoped>
.ct-qushi {
    width: 100%;
    color: var(--ct-text-2);
}

.ct-qushi-svg {
    width: 100%;
    height: 180px;
    display: block;
}

.ct-qushi-shuzi {
    font-size: 12px;
    fill: var(--ct-text);
    font-family: var(--ct-mono);
}

.ct-qushi-riqi {
    font-size: 11px;
    fill: var(--ct-text-3);
}
</style>
