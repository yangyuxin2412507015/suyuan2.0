<script setup>
import { computed } from 'vue';
import { meihuaJson } from '../gongju/geshihua.js';

// 深色代码查看器：用于展示区块载荷、签名等结构化数据
const props = defineProps({
    shuju: {
        type: [Object, Array, String, Number, Boolean],
        default: null
    },
    biaoti: {
        type: String,
        default: 'data.json'
    },
    zuigao: {
        type: String,
        default: '320px'
    }
});

const wenben = computed(() => meihuaJson(props.shuju));
</script>

<template>
    <div class="ct-json">
        <div class="ct-json-toubu">
            <span class="ct-json-dian hong"></span>
            <span class="ct-json-dian huang"></span>
            <span class="ct-json-dian lv"></span>
            <span class="ct-json-biaoti">{{ biaoti }}</span>
        </div>
        <pre class="ct-json-neirong" :style="{ maxHeight: zuigao }">{{ wenben }}</pre>
    </div>
</template>

<style scoped>
.ct-json {
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.25);
}

.ct-json-toubu {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    background: #252b36;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.ct-json-dian {
    width: 9px;
    height: 9px;
    border-radius: 50%;
}

.ct-json-dian.hong {
    background: #ff5f57;
}

.ct-json-dian.huang {
    background: #febc2e;
}

.ct-json-dian.lv {
    background: #28c840;
}

.ct-json-biaoti {
    margin-left: 6px;
    font-family: var(--ct-mono);
    font-size: 11px;
    color: #9aa4b2;
}

.ct-json-neirong {
    margin: 0;
    padding: 12px 14px;
    background: #1c212b;
    color: #e5e9f0;
    font-family: var(--ct-mono);
    font-size: 12px;
    line-height: 1.6;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-all;
}
</style>
