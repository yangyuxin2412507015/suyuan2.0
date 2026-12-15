<script setup>
// 大盘 KPI 卡片
defineProps({
    biaoti: {
        type: String,
        required: true
    },
    shuzi: {
        type: [String, Number],
        default: '-'
    },
    danwei: {
        type: String,
        default: ''
    },
    beizhu: {
        type: String,
        default: ''
    },
    tubiao: {
        type: String,
        default: 'DataLine'
    },
    yanse: {
        type: String,
        default: 'accent'
    }
});
</script>

<template>
    <div class="ct-kpi">
        <div class="ct-kpi-toubu">
            <span class="ct-kpi-biaoti">{{ biaoti }}</span>
            <span class="ct-kpi-tubiao" :class="`is-${yanse}`">
                <el-icon><component :is="tubiao" /></el-icon>
            </span>
        </div>
        <div class="ct-kpi-shuzi ct-num">
            {{ shuzi }}<small v-if="danwei">{{ danwei }}</small>
        </div>
        <div v-if="beizhu" class="ct-kpi-beizhu">{{ beizhu }}</div>
    </div>
</template>

<style scoped>
.ct-kpi {
    padding: 16px 18px;
    border-radius: var(--ct-radius);
    border: 1px solid var(--ct-border);
    background: linear-gradient(180deg, var(--ct-panel) 0%, var(--ct-panel-2) 100%);
    box-shadow: var(--ct-shadow);
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.ct-kpi-toubu {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.ct-kpi-biaoti {
    font-size: 13px;
    color: var(--ct-text-2);
}

.ct-kpi-tubiao {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    color: var(--ct-accent);
    background: color-mix(in srgb, var(--ct-accent) 16%, transparent);
}

.ct-kpi-tubiao.is-ok {
    color: var(--ct-ok);
    background: color-mix(in srgb, var(--ct-ok) 16%, transparent);
}

.ct-kpi-tubiao.is-warn {
    color: var(--ct-warn);
    background: color-mix(in srgb, var(--ct-warn) 16%, transparent);
}

.ct-kpi-tubiao.is-bad {
    color: var(--ct-bad);
    background: color-mix(in srgb, var(--ct-bad) 16%, transparent);
}

.ct-kpi-tubiao.is-violet {
    color: var(--ct-violet);
    background: color-mix(in srgb, var(--ct-violet) 16%, transparent);
}

.ct-kpi-tubiao.is-cyan {
    color: var(--ct-accent-2);
    background: color-mix(in srgb, var(--ct-accent-2) 16%, transparent);
}

.ct-kpi-shuzi {
    font-size: 26px;
    font-weight: 700;
    line-height: 1.1;
}

.ct-kpi-shuzi small {
    margin-left: 4px;
    font-size: 13px;
    font-weight: 500;
    color: var(--ct-text-3);
}

.ct-kpi-beizhu {
    font-size: 12px;
    color: var(--ct-text-3);
}
</style>
