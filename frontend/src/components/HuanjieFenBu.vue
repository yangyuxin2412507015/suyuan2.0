<script setup>
import { computed } from 'vue';

// 环节分布：横向条形图
const props = defineProps({
    shuju: {
        type: Array,
        default: () => []
    }
});

const zuiDa = computed(() => Math.max(1, ...props.shuju.map((xiang) => xiang.shu)));

function baifenbi(shu) {
    return `${Math.round((shu / zuiDa.value) * 100)}%`;
}
</script>

<template>
    <div class="ct-fenbu">
        <div v-for="xiang in shuju" :key="xiang.huanjie || xiang.juese" class="ct-fenbu-hang">
            <span class="ct-fenbu-ming">{{ xiang.mingcheng }}</span>
            <span class="ct-fenbu-tiao">
                <i :style="{ width: baifenbi(xiang.shu) }"></i>
            </span>
            <span class="ct-fenbu-shu ct-num">{{ xiang.shu }}</span>
        </div>
        <div v-if="shuju.length === 0" class="ct-empty">暂无数据</div>
    </div>
</template>

<style scoped>
.ct-fenbu {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.ct-fenbu-hang {
    display: grid;
    grid-template-columns: 132px 1fr 40px;
    align-items: center;
    gap: 10px;
}

.ct-fenbu-ming {
    font-size: 13px;
    color: var(--ct-text-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ct-fenbu-tiao {
    height: 8px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--ct-border) 60%, transparent);
    overflow: hidden;
}

.ct-fenbu-tiao i {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--ct-accent), var(--ct-accent-2));
}

.ct-fenbu-shu {
    text-align: right;
    font-size: 13px;
    font-family: var(--ct-mono);
    color: var(--ct-text);
}
</style>
