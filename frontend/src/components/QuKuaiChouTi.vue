<script setup>
import { computed } from 'vue';
import { ElMessage } from 'element-plus';
import JsonChaKanQi from './JsonChaKanQi.vue';
import { geshihuaShijian, duanHaxi } from '../gongju/geshihua.js';

// 区块详情抽屉
const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    qukuai: {
        type: Object,
        default: null
    }
});

const emit = defineEmits(['update:modelValue']);

const kaiQi = computed({
    get: () => props.modelValue,
    set: (zhi) => emit('update:modelValue', zhi)
});

async function fuzhi(wenben) {
    try {
        await navigator.clipboard.writeText(wenben);
        ElMessage.success('已复制到剪贴板');
    } catch (err) {
        ElMessage.warning('浏览器不支持自动复制，请手动选中复制');
    }
}
</script>

<template>
    <el-drawer v-model="kaiQi" title="区块详情" size="520px">
        <div v-if="qukuai" class="ct-chouti">
            <div class="ct-chouti-hang">
                <span class="ct-chouti-biaoqian">区块高度</span>
                <span class="ct-num">#{{ qukuai.index }}</span>
            </div>
            <div class="ct-chouti-hang">
                <span class="ct-chouti-biaoqian">出块时间</span>
                <span class="ct-num">{{ geshihuaShijian(qukuai.timestamp) }}</span>
            </div>
            <div class="ct-chouti-hang">
                <span class="ct-chouti-biaoqian">PoW Nonce</span>
                <span class="ct-mono ct-num">{{ qukuai.nonce }}</span>
            </div>

            <div class="ct-chouti-haxi">
                <div class="ct-chouti-haxi-tou">
                    <span>本块哈希</span>
                    <button type="button" class="ct-fuzhi" @click="fuzhi(qukuai.hash)">复制</button>
                </div>
                <div class="ct-mono ct-chouti-haxi-zhi">{{ qukuai.hash }}</div>
            </div>

            <div class="ct-chouti-haxi">
                <div class="ct-chouti-haxi-tou">
                    <span>前块哈希</span>
                    <button type="button" class="ct-fuzhi" @click="fuzhi(qukuai.previousHash)">复制</button>
                </div>
                <div class="ct-mono ct-chouti-haxi-zhi">{{ qukuai.previousHash }}</div>
            </div>

            <div class="ct-chouti-zaihe">
                <div class="ct-chouti-biaoqian">区块载荷</div>
                <JsonChaKanQi :shuju="qukuai.data" :biaoti="`block-${qukuai.index}.json`" zuigao="420px" />
            </div>
        </div>
        <div v-else class="ct-empty">未选择区块</div>
    </el-drawer>
</template>

<style scoped>
.ct-chouti {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.ct-chouti-hang {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13.5px;
}

.ct-chouti-biaoqian {
    color: var(--ct-text-2);
    font-size: 12.5px;
}

.ct-chouti-haxi {
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px dashed var(--ct-border-strong);
    background: color-mix(in srgb, var(--ct-bg-soft) 70%, transparent);
}

.ct-chouti-haxi-tou {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    color: var(--ct-text-2);
    margin-bottom: 4px;
}

.ct-chouti-haxi-zhi {
    word-break: break-all;
    font-size: 12px;
}

.ct-fuzhi {
    border: none;
    background: transparent;
    color: var(--ct-accent);
    font-size: 12px;
    cursor: pointer;
    font-family: inherit;
}

.ct-chouti-zaihe {
    display: flex;
    flex-direction: column;
    gap: 6px;
}
</style>
