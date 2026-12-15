<script setup>
import { computed, ref } from 'vue';
import JsonChaKanQi from './JsonChaKanQi.vue';
import { duanHaxi, geshihuaShijian } from '../gongju/geshihua.js';
import { quHuanjieMingcheng, quJueseMingcheng } from '../gongju/zidian.js';

// 区块账本表格：支持展开看载荷、点击行看详情
const props = defineProps({
    qukuaiLiebiao: {
        type: Array,
        default: () => []
    },
    laiyuanMingcheng: {
        type: String,
        default: ''
    },
    lianYouxiao: {
        type: Boolean,
        default: true
    },
    jiazaiZhong: {
        type: Boolean,
        default: false
    }
});

const emit = defineEmits(['xuanze']);
const daoxu = ref(true);

const xianshiLiebiao = computed(() => {
    const fuben = [...props.qukuaiLiebiao];
    return daoxu.value ? fuben.reverse() : fuben;
});

function yewuZhaiyao(row) {
    if (row.index === 0 || typeof row.data !== 'object' || !row.data) {
        return { chuangshi: true, wenben: String(row.data ?? '') };
    }
    return {
        chuangshi: false,
        huanjie: row.data.huanjieMingcheng || quHuanjieMingcheng(row.data.huanjie),
        suyuanMa: row.data.suyuanMa || '',
        juese: row.data.caozuoJuese ? quJueseMingcheng(row.data.caozuoJuese) : '',
        caozuoRen: row.data.caozuoRen || '',
        qianming: Boolean(row.data.qianming),
        danzheng: Boolean(row.data.danzhengHash)
    };
}
</script>

<template>
    <div class="ct-qukuai">
        <div class="ct-qukuai-toubu">
            <div class="ct-qukuai-zuo">
                <span class="ct-qukuai-biaoti">区块链账本</span>
                <span v-if="laiyuanMingcheng" class="ct-qukuai-laiyuan">
                    数据源：{{ laiyuanMingcheng }} · {{ lianYouxiao ? '整链有效' : '账本异常' }}
                </span>
                <span class="ct-pill" :class="lianYouxiao ? 'ok' : 'bad'">
                    <i class="ct-pill-dot"></i>{{ lianYouxiao ? '校验通过' : '校验异常' }}
                </span>
            </div>
            <div class="ct-qukuai-you">
                <span class="ct-dim ct-num">共 {{ qukuaiLiebiao.length }} 块</span>
                <el-switch v-model="daoxu" active-text="最新在前" inactive-text="正序" />
            </div>
        </div>

        <el-table
            v-loading="jiazaiZhong"
            :data="xianshiLiebiao"
            row-key="hash"
            empty-text="暂无区块数据，请确认链节点与业务后端已启动"
            @row-click="(row) => emit('xuanze', row)"
        >
            <el-table-column type="expand">
                <template #default="{ row }">
                    <div class="ct-qukuai-zhankai">
                        <div class="ct-qukuai-haxi">
                            <div><strong>本块哈希：</strong><span class="ct-mono">{{ row.hash }}</span></div>
                            <div><strong>前块哈希：</strong><span class="ct-mono">{{ row.previousHash }}</span></div>
                        </div>
                        <JsonChaKanQi :shuju="row.data" :biaoti="`block-${row.index}.json`" />
                    </div>
                </template>
            </el-table-column>

            <el-table-column label="高度" width="86" align="center">
                <template #default="{ row }">
                    <span class="ct-gaodu ct-num">#{{ row.index }}</span>
                </template>
            </el-table-column>

            <el-table-column label="区块业务与可信标识" min-width="300">
                <template #default="{ row }">
                    <div v-if="yewuZhaiyao(row).chuangshi" class="ct-chuangshi">
                        <span class="ct-chuangshi-ming">创世区块</span>
                        <span class="ct-dim">{{ yewuZhaiyao(row).wenben }}</span>
                    </div>
                    <div v-else class="ct-yewu">
                        <div class="ct-yewu-zhu">
                            <strong>{{ yewuZhaiyao(row).huanjie }}</strong>
                            <span v-if="yewuZhaiyao(row).suyuanMa" class="ct-suyuanma ct-mono">{{ yewuZhaiyao(row).suyuanMa }}</span>
                            <span v-if="yewuZhaiyao(row).juese" class="ct-dim">
                                {{ yewuZhaiyao(row).juese }}<template v-if="yewuZhaiyao(row).caozuoRen"> · {{ yewuZhaiyao(row).caozuoRen }}</template>
                            </span>
                        </div>
                        <div class="ct-yewu-xin">
                            <span class="ct-pill" :class="yewuZhaiyao(row).qianming ? 'ok' : 'info'">
                                {{ yewuZhaiyao(row).qianming ? 'Ed25519 已签名' : '历史无签名' }}
                            </span>
                            <span v-if="yewuZhaiyao(row).danzheng" class="ct-pill warn">含单证指纹</span>
                        </div>
                    </div>
                </template>
            </el-table-column>

            <el-table-column label="PoW Nonce" width="110" align="center">
                <template #default="{ row }">
                    <span class="ct-mono ct-num">{{ row.nonce }}</span>
                </template>
            </el-table-column>

            <el-table-column label="出块时间" width="176">
                <template #default="{ row }">
                    <span class="ct-num">{{ geshihuaShijian(row.timestamp) }}</span>
                </template>
            </el-table-column>

            <el-table-column label="区块哈希" min-width="190">
                <template #default="{ row }">
                    <el-tooltip :content="row.hash" placement="top">
                        <span class="ct-mono">{{ duanHaxi(row.hash) }}</span>
                    </el-tooltip>
                </template>
            </el-table-column>
        </el-table>
    </div>
</template>

<style scoped>
.ct-qukuai-toubu {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 18px;
    border-bottom: 1px solid var(--ct-border);
    flex-wrap: wrap;
}

.ct-qukuai-zuo,
.ct-qukuai-you {
    display: flex;
    align-items: center;
    gap: 12px;
}

.ct-qukuai-biaoti {
    font-weight: 600;
}

.ct-qukuai-laiyuan {
    font-size: 12px;
    color: var(--ct-text-2);
}

.ct-gaodu {
    font-weight: 600;
    color: var(--ct-accent);
}

.ct-chuangshi {
    display: flex;
    align-items: center;
    gap: 8px;
}

.ct-chuangshi-ming {
    font-weight: 600;
}

.ct-yewu-zhu {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.ct-suyuanma {
    color: var(--ct-accent-2);
    font-weight: 600;
}

.ct-yewu-xin {
    margin-top: 5px;
    display: flex;
    gap: 6px;
}

.ct-qukuai-zhankai {
    padding: 14px 20px 18px;
    background: color-mix(in srgb, var(--ct-bg-soft) 70%, transparent);
}

.ct-qukuai-haxi {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
    margin-bottom: 12px;
    word-break: break-all;
}
</style>
