<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { luyouBiao } from '../router/index.js';
import { piciApi } from '../api/pici.js';

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    }
});

const emit = defineEmits(['update:modelValue']);
const router = useRouter();

const guanjianzi = ref('');
const piciLiebiao = ref([]);
const yiJiazai = ref(false);
const shuruKuang = ref(null);

const kaiQi = computed({
    get: () => props.modelValue,
    set: (zhi) => emit('update:modelValue', zhi)
});

// 页面导航项
const yemianXiang = luyouBiao
    .filter((xiang) => xiang.meta && xiang.meta.biaoti && !xiang.meta.gongkai)
    .map((xiang) => ({
        leixing: '页面',
        biaoti: xiang.meta.biaoti,
        miaoshu: xiang.path,
        tubiao: xiang.meta.tubiao,
        zhixing: () => router.push(xiang.path)
    }));

// 批次项：搜索后直接跳到溯源查询
const piciXiang = computed(() => piciLiebiao.value.map((pici) => ({
    leixing: '批次',
    biaoti: `${pici.suyuanMa} · ${pici.shangpinMingcheng}`,
    miaoshu: `${pici.yuanchandi || '-'} · ${pici.zhuangtai || ''}`,
    tubiao: 'Goods',
    zhixing: () => router.push({ path: '/chaxun', query: { ma: pici.suyuanMa } })
})));

const quanbuXiang = computed(() => [...yemianXiang, ...piciXiang.value]);

const guolvXiang = computed(() => {
    const guanjian = guanjianzi.value.trim().toLowerCase();
    if (!guanjian) {
        return quanbuXiang.value;
    }
    return quanbuXiang.value.filter((xiang) => `${xiang.biaoti}${xiang.miaoshu}`.toLowerCase().includes(guanjian));
});

async function jiazaiPici() {
    if (yiJiazai.value || piciLiebiao.value.length > 0) {
        return;
    }
    yiJiazai.value = true;
    try {
        const jieguo = await piciApi.liebiao();
        piciLiebiao.value = jieguo.shuju || [];
    } catch (err) {
        piciLiebiao.value = [];
    } finally {
        yiJiazai.value = false;
    }
}

function xuanze(xiang) {
    kaiQi.value = false;
    guanjianzi.value = '';
    xiang.zhixing();
}

function huiChe() {
    if (guolvXiang.value.length > 0) {
        xuanze(guolvXiang.value[0]);
    }
}

watch(kaiQi, async (zhi) => {
    if (zhi) {
        jiazaiPici();
        await nextTick();
        shuruKuang.value?.focus();
    }
});
</script>

<template>
    <el-dialog v-model="kaiQi" width="560px" :show-close="false" class="ct-mingling" align-center>
        <div class="ct-mingling-shuru">
            <el-icon><Search /></el-icon>
            <input
                ref="shuruKuang"
                v-model="guanjianzi"
                type="text"
                placeholder="输入页面名称或溯源码，回车直达"
                @keydown.enter="huiChe"
            />
            <kbd>Esc</kbd>
        </div>

        <div class="ct-mingling-liebiao">
            <button
                v-for="(xiang, suoyin) in guolvXiang"
                :key="`${xiang.leixing}-${xiang.biaoti}-${suoyin}`"
                type="button"
                class="ct-mingling-xiang"
                @click="xuanze(xiang)"
            >
                <el-icon class="ct-mingling-tubiao"><component :is="xiang.tubiao" /></el-icon>
                <span class="ct-mingling-wenzi">
                    <span class="ct-mingling-biaoti">{{ xiang.biaoti }}</span>
                    <span class="ct-mingling-miaoshu">{{ xiang.miaoshu }}</span>
                </span>
                <span class="ct-mingling-leixing">{{ xiang.leixing }}</span>
            </button>
            <div v-if="guolvXiang.length === 0" class="ct-empty">没有匹配的结果</div>
        </div>
    </el-dialog>
</template>

<style scoped>
.ct-mingling-shuru {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 2px 12px;
    border-bottom: 1px solid var(--ct-border);
    color: var(--ct-text-2);
}

.ct-mingling-shuru input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    color: var(--ct-text);
    font-size: 15px;
    font-family: inherit;
}

.ct-mingling-shuru kbd {
    padding: 1px 6px;
    border-radius: 6px;
    border: 1px solid var(--ct-border);
    font-family: var(--ct-mono);
    font-size: 11px;
    color: var(--ct-text-3);
}

.ct-mingling-liebiao {
    margin-top: 10px;
    max-height: 360px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.ct-mingling-xiang {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 10px;
    border: none;
    border-radius: 10px;
    background: transparent;
    color: var(--ct-text);
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.14s ease;
}

.ct-mingling-xiang:hover {
    background: color-mix(in srgb, var(--ct-accent) 14%, transparent);
}

.ct-mingling-tubiao {
    font-size: 16px;
    color: var(--ct-text-2);
}

.ct-mingling-wenzi {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
}

.ct-mingling-biaoti {
    font-size: 13.5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ct-mingling-miaoshu {
    font-size: 11.5px;
    color: var(--ct-text-3);
}

.ct-mingling-leixing {
    font-size: 11px;
    color: var(--ct-text-3);
    padding: 1px 8px;
    border-radius: 999px;
    border: 1px solid var(--ct-border);
}
</style>
