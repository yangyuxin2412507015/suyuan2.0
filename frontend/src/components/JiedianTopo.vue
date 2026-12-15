<script setup>
import { computed } from 'vue';
import { duanHaxi } from '../gongju/geshihua.js';

// 节点拓扑：三节点两两互联，连线与节点颜色反映在线与校验状态
const props = defineProps({
    jiedian: {
        type: Array,
        default: () => []
    }
});

const ZUOBIAO = [
    { x: 130, y: 78 },
    { x: 390, y: 78 },
    { x: 260, y: 222 }
];

const jiedianDian = computed(() => props.jiedian.slice(0, 3).map((xiang, suoyin) => ({
    ...xiang,
    ...ZUOBIAO[suoyin],
    yanse: !xiang.zaixian ? '#6f819c' : (xiang.valid ? '#34d399' : '#f87171')
})));

// 两两连线
const lianxian = computed(() => {
    const xian = [];
    for (let i = 0; i < jiedianDian.value.length; i++) {
        for (let j = i + 1; j < jiedianDian.value.length; j++) {
            const a = jiedianDian.value[i];
            const b = jiedianDian.value[j];
            xian.push({
                id: `${a.juese}-${b.juese}`,
                x1: a.x,
                y1: a.y,
                x2: b.x,
                y2: b.y,
                huoyue: a.zaixian && b.zaixian
            });
        }
    }
    return xian;
});
</script>

<template>
    <div class="ct-topo">
        <svg viewBox="0 0 520 300" class="ct-topo-svg">
            <defs>
                <radialGradient id="ctJiedianGuang" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
                    <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
                </radialGradient>
            </defs>

            <!-- 连线 -->
            <line
                v-for="xian in lianxian"
                :key="xian.id"
                :x1="xian.x1"
                :y1="xian.y1"
                :x2="xian.x2"
                :y2="xian.y2"
                :stroke="xian.huoyue ? '#3b82f6' : '#6f819c'"
                :stroke-opacity="xian.huoyue ? 0.55 : 0.3"
                :stroke-dasharray="xian.huoyue ? 'none' : '5 6'"
                stroke-width="2"
            />

            <!-- 节点 -->
            <g v-for="dian in jiedianDian" :key="dian.juese" class="ct-topo-jiedian">
                <circle :cx="dian.x" :cy="dian.y" r="46" fill="url(#ctJiedianGuang)" />
                <circle
                    :cx="dian.x"
                    :cy="dian.y"
                    r="30"
                    :fill="dian.yanse"
                    fill-opacity="0.18"
                    :stroke="dian.yanse"
                    stroke-width="2"
                />
                <text :x="dian.x" :y="dian.y + 2" text-anchor="middle" class="ct-topo-kuai">
                    {{ dian.zaixian ? dian.blockCount : '离线' }}
                </text>
                <text :x="dian.x" :y="dian.y + 48" text-anchor="middle" class="ct-topo-ming">
                    {{ dian.mingcheng }}
                </text>
                <text :x="dian.x" :y="dian.y + 64" text-anchor="middle" class="ct-topo-haxi">
                    {{ dian.zaixian ? duanHaxi(dian.latestHash, 8, 6) : '-' }}
                </text>
            </g>
        </svg>
    </div>
</template>

<style scoped>
.ct-topo {
    width: 100%;
}

.ct-topo-svg {
    width: 100%;
    height: 300px;
    display: block;
}

.ct-topo-jiedian {
    cursor: default;
}

.ct-topo-kuai {
    font-size: 16px;
    font-weight: 700;
    fill: var(--ct-text);
    font-family: var(--ct-mono);
}

.ct-topo-ming {
    font-size: 13px;
    fill: var(--ct-text);
}

.ct-topo-haxi {
    font-size: 11px;
    fill: var(--ct-text-3);
    font-family: var(--ct-mono);
}
</style>
