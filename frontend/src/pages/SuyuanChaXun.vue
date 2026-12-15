<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { suyuanApi } from '../api/suyuan.js';
import { piciApi } from '../api/pici.js';
import { danzhengApi } from '../api/danzheng.js';
import { xiazaiDizhi } from '../api/http.js';
import ShiJianZhou from '../components/ShiJianZhou.vue';
import ErWeiMa from '../components/ErWeiMa.vue';
import { geshihuaDaxiao, duanHaxi, geshihuaMiao } from '../gongju/geshihua.js';

const route = useRoute();
const suyuanMa = ref('');
const jiazaiZhong = ref(false);
const cuowuXinxi = ref('');
const jieguo = ref(null);
const piciLiebiao = ref([]);

/* 单证核验 */
const heyanZhong = ref(false);
const heyanWenjian = ref(null);
const heyanJieguo = ref(null);

const erweimaWenben = computed(() => {
    if (!jieguo.value) {
        return '';
    }
    return `${location.origin}/chaxun?ma=${encodeURIComponent(jieguo.value.suyuanMa)}`;
});

const baogaoDizhi = computed(() => (jieguo.value ? xiazaiDizhi(`/baogao/${encodeURIComponent(jieguo.value.suyuanMa)}`) : ''));

async function jiazaiPici() {
    try {
        const liebiao = await piciApi.liebiao();
        piciLiebiao.value = liebiao.shuju || [];
    } catch (err) {
        piciLiebiao.value = [];
    }
}

async function chaxun(ma) {
    const mubiao = (ma || suyuanMa.value || '').trim();
    if (!mubiao) {
        ElMessage.warning('请输入溯源码，例如 FTP-2026-0001');
        return;
    }
    suyuanMa.value = mubiao;
    jiazaiZhong.value = true;
    cuowuXinxi.value = '';
    jieguo.value = null;
    heyanJieguo.value = null;
    try {
        jieguo.value = await suyuanApi.shijianzhou(mubiao);
    } catch (err) {
        cuowuXinxi.value = err.message;
    } finally {
        jiazaiZhong.value = false;
    }
}

async function yanzhengDanzheng(bianhao) {
    try {
        const fanhui = await danzhengApi.yanzheng(bianhao);
        const shuju = fanhui.shuju;
        ElMessage({
            type: shuju.yizhi ? 'success' : 'error',
            message: `${shuju.xiaoxi}（当前指纹 ${duanHaxi(shuju.dangqianHash, 10, 8)}）`,
            duration: 5000
        });
    } catch (err) {
        ElMessage.error(err.message);
    }
}

function chuliHeyanWenjian(wenjian, wenjianLie) {
    heyanWenjian.value = wenjian;
    if (wenjianLie.length > 1) {
        wenjianLie.splice(0, wenjianLie.length - 1);
    }
    heyanJieguo.value = null;
}

async function heyan() {
    if (!heyanWenjian.value) {
        ElMessage.warning('请选择要核验的单证原件');
        return;
    }
    const biaodanShuju = new FormData();
    biaodanShuju.append('wenjian', heyanWenjian.value.raw);
    if (suyuanMa.value) {
        biaodanShuju.append('suyuanMa', suyuanMa.value);
    }
    heyanZhong.value = true;
    try {
        const fanhui = await danzhengApi.heyan(biaodanShuju);
        heyanJieguo.value = fanhui.shuju;
        ElMessage({
            type: fanhui.shuju.yizhi ? 'success' : 'error',
            message: fanhui.shuju.xiaoxi
        });
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        heyanZhong.value = false;
    }
}

watch(() => route.query.ma, (ma) => {
    if (ma) {
        chaxun(String(ma));
    }
}, { immediate: true });

onMounted(async () => {
    await jiazaiPici();
    if (!route.query.ma && piciLiebiao.value.length > 0) {
        chaxun(piciLiebiao.value[0].suyuanMa);
    }
});
</script>

<template>
    <div class="ct-page">
        <div class="ct-page-head">
            <div>
                <h2 class="ct-title">溯源查询与验真</h2>
                <p class="ct-sub">按溯源码还原全链路流转记录，逐笔核验哈希与签名</p>
            </div>
        </div>

        <div class="ct-card">
            <div class="ct-card-body">
                <div class="ct-chaxun-qu">
                    <el-input
                        v-model="suyuanMa"
                        placeholder="请输入或扫描溯源码，例如 FTP-2026-0001"
                        clearable
                        class="ct-chaxun-shuru"
                        @keyup.enter="chaxun()"
                    >
                        <template #prefix><el-icon><Search /></el-icon></template>
                    </el-input>
                    <el-button type="primary" :loading="jiazaiZhong" @click="chaxun()">查询溯源</el-button>
                    <el-button @click="jiazaiPici">刷新批次</el-button>
                </div>

                <div v-if="piciLiebiao.length" class="ct-pici-qu">
                    <span class="ct-dim">已建档批次：</span>
                    <button
                        v-for="pici in piciLiebiao"
                        :key="pici.suyuanMa"
                        type="button"
                        class="ct-pici-biaoqian"
                        :class="{ 'is-active': pici.suyuanMa === suyuanMa }"
                        @click="chaxun(pici.suyuanMa)"
                    >
                        {{ pici.suyuanMa }} · {{ pici.shangpinMingcheng }}
                    </button>
                </div>
            </div>
        </div>

        <el-alert v-if="cuowuXinxi" type="error" :closable="false" show-icon :title="cuowuXinxi" />

        <template v-if="jieguo">
            <!-- 概览 + 二维码 -->
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>批次概览</span>
                    <div class="ct-gaikuang-caozuo">
                        <span class="ct-pill" :class="jieguo.lianJiaoyan.valid ? 'ok' : 'bad'">
                            <i class="ct-pill-dot"></i>{{ jieguo.lianJiaoyan.xiaoxi }}
                        </span>
                        <a class="ct-baogao" :href="baogaoDizhi" target="_blank">
                            <el-icon><Printer /></el-icon>导出核验报告
                        </a>
                    </div>
                </div>
                <div class="ct-card-body ct-gaikuang">
                    <div class="ct-gaikuang-xinxi">
                        <el-descriptions :column="3" border size="small">
                            <el-descriptions-item label="溯源码">{{ jieguo.suyuanMa }}</el-descriptions-item>
                            <el-descriptions-item label="商品名称">{{ jieguo.shangpinMingcheng || '-' }}</el-descriptions-item>
                            <el-descriptions-item label="链上事件">{{ jieguo.shijianzhou.length }} 笔</el-descriptions-item>
                            <el-descriptions-item label="全链区块">{{ jieguo.zongQukuai }} 个</el-descriptions-item>
                            <el-descriptions-item label="存证单证">{{ jieguo.danzheng.length }} 份</el-descriptions-item>
                            <el-descriptions-item label="链上凭证">{{ jieguo.pingzheng.length }} 张</el-descriptions-item>
                            <template v-if="jieguo.pici">
                                <el-descriptions-item label="品牌 / 规格">
                                    {{ jieguo.pici.pinpai || '-' }} / {{ jieguo.pici.guige || '-' }}
                                </el-descriptions-item>
                                <el-descriptions-item label="原产地">{{ jieguo.pici.yuanchandi || '-' }}</el-descriptions-item>
                                <el-descriptions-item label="供应商">{{ jieguo.pici.gongyingshang || '-' }}</el-descriptions-item>
                                <el-descriptions-item label="生产日期 / 保质期">
                                    {{ jieguo.pici.shengchanRiqi || '-' }} / {{ jieguo.pici.baozhiqi || '-' }}
                                </el-descriptions-item>
                                <el-descriptions-item label="货号">{{ jieguo.pici.huohao || '-' }}</el-descriptions-item>
                                <el-descriptions-item label="建档人">{{ jieguo.pici.jianDangRen || '-' }}</el-descriptions-item>
                            </template>
                        </el-descriptions>
                    </div>
                    <div class="ct-gaikuang-erweima">
                        <ErWeiMa :wenben="erweimaWenben" :size="150" />
                        <div class="ct-dim">扫码直达本批次溯源页</div>
                    </div>
                </div>
            </div>

            <!-- 时间轴 -->
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>全链跨境时间轴</span>
                    <span class="ct-card-sub">每笔事件均可重算哈希并校验 Ed25519 签名</span>
                </div>
                <div class="ct-card-body">
                    <ShiJianZhou :shijianzhou="jieguo.shijianzhou" />
                </div>
            </div>

            <div class="ct-grid ct-grid-liang">
                <!-- 单证 -->
                <div class="ct-card">
                    <div class="ct-card-head">
                        <span>存证单证</span>
                        <span class="ct-card-sub">原件留链下，指纹上链</span>
                    </div>
                    <div class="ct-card-body">
                        <el-table :data="jieguo.danzheng" size="small" empty-text="该批次暂无存证单证">
                            <el-table-column prop="danzhengBianhao" label="编号" width="160" />
                            <el-table-column prop="danzhengLeixingMingcheng" label="类型" width="100" />
                            <el-table-column prop="danzhengMingcheng" label="名称" min-width="140" show-overflow-tooltip />
                            <el-table-column label="大小" width="84" align="center">
                                <template #default="{ row }">{{ geshihuaDaxiao(row.wenjianDaxiao) }}</template>
                            </el-table-column>
                            <el-table-column label="上链" width="84" align="center">
                                <template #default="{ row }">
                                    <span v-if="row.shangLian && row.shangLian.hash" class="ct-pill ok">#{{ row.shangLian.index }}</span>
                                    <span v-else class="ct-pill warn">未上链</span>
                                </template>
                            </el-table-column>
                            <el-table-column label="操作" width="120" align="center">
                                <template #default="{ row }">
                                    <el-button link type="primary" @click="yanzhengDanzheng(row.danzhengBianhao)">验签</el-button>
                                    <a class="ct-lianjie" :href="danzhengApi.xiazaiDizhi(row.danzhengBianhao)" target="_blank">下载</a>
                                </template>
                            </el-table-column>
                        </el-table>
                    </div>
                </div>

                <!-- 单证核验 -->
                <div class="ct-card">
                    <div class="ct-card-head">
                        <span>单证原件核验</span>
                        <span class="ct-card-sub">重算 SHA-256 后与链上指纹比对</span>
                    </div>
                    <div class="ct-card-body">
                        <el-upload
                            drag
                            :auto-upload="false"
                            :limit="1"
                            :on-change="chuliHeyanWenjian"
                            :on-remove="() => (heyanWenjian = null)"
                        >
                            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
                            <div class="el-upload__text">把待核验的单证拖到这里，或<em>点击选择</em></div>
                            <template #tip>
                                <div class="el-upload__tip">比对范围：{{ suyuanMa || '全链' }}</div>
                            </template>
                        </el-upload>

                        <div class="ct-heyan-caozuo">
                            <el-button type="primary" :loading="heyanZhong" @click="heyan">开始核验</el-button>
                        </div>

                        <el-alert
                            v-if="heyanJieguo"
                            class="ct-heyan-jieguo"
                            :type="heyanJieguo.yizhi ? 'success' : 'error'"
                            :closable="false"
                            show-icon
                            :title="heyanJieguo.xiaoxi"
                        />
                        <div v-if="heyanJieguo" class="ct-heyan-mingxi">
                            <div><b>当前文件指纹：</b><span class="ct-mono">{{ heyanJieguo.dangqianHash }}</span></div>
                            <div v-if="heyanJieguo.lianShangHash">
                                <b>链上存证指纹：</b><span class="ct-mono">{{ heyanJieguo.lianShangHash }}</span>
                            </div>
                            <div v-if="heyanJieguo.qukuaiIndex !== null && heyanJieguo.qukuaiIndex !== undefined">
                                <b>命中区块：</b>#{{ heyanJieguo.qukuaiIndex }}
                                <span class="ct-mono">（{{ duanHaxi(heyanJieguo.qukuaiHash, 10, 8) }}）</span>
                            </div>
                            <div v-if="heyanJieguo.danzhengMingcheng"><b>单证名称：</b>{{ heyanJieguo.danzhengMingcheng }}</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 链上凭证 -->
            <div v-if="jieguo.pingzheng.length" class="ct-card">
                <div class="ct-card-head">
                    <span>链上凭证</span>
                    <span class="ct-card-sub">由凭证合约签发，可在合约上独立核验</span>
                </div>
                <div class="ct-card-body">
                    <el-table :data="jieguo.pingzheng" size="small">
                        <el-table-column label="凭证编号" width="96" align="center">
                            <template #default="{ row }">#{{ row.id }}</template>
                        </el-table-column>
                        <el-table-column label="溯源指纹" min-width="200">
                            <template #default="{ row }">
                                <el-tooltip :content="row.traceHash" placement="top">
                                    <span class="ct-mono">{{ duanHaxi(row.traceHash, 12, 10) }}</span>
                                </el-tooltip>
                            </template>
                        </el-table-column>
                        <el-table-column label="绑定存证链区块" width="140" align="center">
                            <template #default="{ row }">#{{ row.blockIndex }}</template>
                        </el-table-column>
                        <el-table-column prop="qianfaRen" label="签发人" width="100" />
                        <el-table-column label="交易哈希" min-width="180">
                            <template #default="{ row }">
                                <el-tooltip :content="row.txHash" placement="top">
                                    <span class="ct-mono">{{ duanHaxi(row.txHash, 10, 8) }}</span>
                                </el-tooltip>
                            </template>
                        </el-table-column>
                        <el-table-column prop="chuangjianShijian" label="签发时间" width="165" />
                    </el-table>
                </div>
            </div>
        </template>
    </div>
</template>

<style scoped>
.ct-chaxun-qu {
    display: flex;
    align-items: center;
    gap: 10px;
}

.ct-chaxun-shuru {
    max-width: 400px;
}

.ct-pici-qu {
    margin-top: 12px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 13px;
}

.ct-pici-biaoqian {
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--ct-border);
    background: transparent;
    color: var(--ct-text-2);
    font-size: 12.5px;
    font-family: inherit;
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}

.ct-pici-biaoqian:hover,
.ct-pici-biaoqian.is-active {
    border-color: var(--ct-accent);
    color: var(--ct-text);
    background: color-mix(in srgb, var(--ct-accent) 14%, transparent);
}

.ct-gaikuang-caozuo {
    display: flex;
    align-items: center;
    gap: 12px;
}

.ct-baogao {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--ct-accent);
    text-decoration: none;
}

.ct-gaikuang {
    display: flex;
    gap: 20px;
    align-items: flex-start;
}

.ct-gaikuang-xinxi {
    flex: 1;
    min-width: 0;
}

.ct-gaikuang-erweima {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    flex-shrink: 0;
}

@media (max-width: 1000px) {
    .ct-gaikuang {
        flex-direction: column;
    }
}

.ct-grid-liang {
    grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 1200px) {
    .ct-grid-liang {
        grid-template-columns: 1fr;
    }
}

.ct-heyan-caozuo {
    margin-top: 12px;
    display: flex;
    justify-content: flex-end;
}

.ct-heyan-jieguo {
    margin-top: 12px;
}

.ct-heyan-mingxi {
    margin-top: 10px;
    padding: 10px 12px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--ct-bg-soft) 70%, transparent);
    border: 1px dashed var(--ct-border-strong);
    font-size: 13px;
    line-height: 1.8;
    color: var(--ct-text-2);
    word-break: break-all;
}

.ct-heyan-mingxi b {
    color: var(--ct-text);
    font-weight: 600;
}

.ct-lianjie {
    color: var(--ct-accent);
    font-size: 12px;
    text-decoration: none;
}
</style>
