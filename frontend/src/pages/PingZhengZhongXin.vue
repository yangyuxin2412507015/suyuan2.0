<script setup>
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { pingzhengApi } from '../api/pingzheng.js';
import { piciApi } from '../api/pici.js';
import { duanHaxi, geshihuaMiao } from '../gongju/geshihua.js';
import { quYonghu } from '../gongju/cunchu.js';

const yonghu = computed(() => quYonghu() || {});
const keXie = computed(() => yonghu.value.juese !== 'jianguan');

const jiazaiZhong = ref(false);
const hetong = ref({ keyong: false });
const pingzhengLiebiao = ref([]);
const maodingLiebiao = ref([]);
const piciLiebiao = ref([]);
const qianfaZhong = ref(false);
const maodingZhong = ref(false);
const xuanzePici = ref('');
const maodingGaodu = ref('');
const yanzhengJieguo = ref(null);

async function jiazai() {
    jiazaiZhong.value = true;
    try {
        const [hetongShuju, pingzheng, maoding, pici] = await Promise.all([
            pingzhengApi.hetong(),
            pingzhengApi.liebiao(),
            pingzhengApi.maodingLiebiao(),
            piciApi.liebiao()
        ]);
        hetong.value = hetongShuju.shuju || { keyong: false };
        pingzhengLiebiao.value = pingzheng.shuju || [];
        maodingLiebiao.value = maoding.shuju || [];
        piciLiebiao.value = pici.shuju || [];
        if (!xuanzePici.value && piciLiebiao.value.length > 0) {
            xuanzePici.value = piciLiebiao.value[0].suyuanMa;
        }
    } catch (err) {
        ElMessage.error(`读取凭证数据失败：${err.message}`);
    } finally {
        jiazaiZhong.value = false;
    }
}

async function qianfa() {
    if (!xuanzePici.value) {
        ElMessage.warning('请选择要签发凭证的批次');
        return;
    }
    qianfaZhong.value = true;
    try {
        const jieguo = await pingzhengApi.qianfa(xuanzePici.value);
        ElMessage.success(`凭证 #${jieguo.shuju.id} 签发成功，交易 ${duanHaxi(jieguo.shuju.txHash, 10, 8)}`);
        await jiazai();
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        qianfaZhong.value = false;
    }
}

async function yanzheng(suyuanMa) {
    try {
        const jieguo = await pingzhengApi.yanzheng(suyuanMa);
        yanzhengJieguo.value = jieguo.shuju;
        ElMessage({
            type: jieguo.shuju.cunzai ? 'success' : 'warning',
            message: jieguo.shuju.xiaoxi
        });
    } catch (err) {
        ElMessage.error(err.message);
    }
}

async function maoding() {
    maodingZhong.value = true;
    try {
        const gaodu = maodingGaodu.value === '' ? null : Number(maodingGaodu.value);
        const jieguo = await pingzhengApi.maoding(gaodu);
        ElMessage.success(jieguo.xiaoxi);
        maodingGaodu.value = '';
        await jiazai();
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        maodingZhong.value = false;
    }
}

async function yanzhengMaoding(blockIndex) {
    try {
        const jieguo = await pingzhengApi.yanzhengMaoding(blockIndex);
        ElMessage({
            type: jieguo.shuju.yizhi ? 'success' : 'error',
            message: jieguo.shuju.xiaoxi,
            duration: 5000
        });
    } catch (err) {
        ElMessage.error(err.message);
    }
}

onMounted(jiazai);
</script>

<template>
    <div class="ct-page" v-loading="jiazaiZhong && pingzhengLiebiao.length === 0">
        <div class="ct-page-head">
            <div>
                <h2 class="ct-title">凭证中心</h2>
                <p class="ct-sub">凭证合约签发不可篡改的链上凭证，并把存证链区块哈希锚定到合约</p>
            </div>
            <el-button @click="jiazai">
                <el-icon class="el-icon--left"><Refresh /></el-icon>刷新
            </el-button>
        </div>

        <el-alert
            v-if="!hetong.keyong"
            type="warning"
            :closable="false"
            show-icon
            :title="hetong.cuowu || '凭证合约不可用'"
        />

        <!-- 合约概况 -->
        <div class="ct-card">
            <div class="ct-card-head">
                <span>凭证合约概况</span>
                <span class="ct-pill" :class="hetong.keyong ? 'ok' : 'warn'">
                    <i class="ct-pill-dot"></i>{{ hetong.keyong ? '合约在线' : '合约不可用' }}
                </span>
            </div>
            <div class="ct-card-body">
                <div v-if="hetong.keyong" class="ct-hetong-wangge">
                    <div><span class="ct-dim">合约地址</span><span class="ct-mono">{{ hetong.address }}</span></div>
                    <div><span class="ct-dim">链 ID</span><span class="ct-num">{{ hetong.chainId }}</span></div>
                    <div><span class="ct-dim">当前区块</span><span class="ct-num">{{ hetong.blockNumber }}</span></div>
                    <div><span class="ct-dim">已签发凭证</span><span class="ct-num">{{ hetong.totalIssued }}</span></div>
                    <div><span class="ct-dim">已锚定区块</span><span class="ct-num">{{ hetong.totalAnchored }}</span></div>
                    <div><span class="ct-dim">管理员</span><span class="ct-mono">{{ duanHaxi(hetong.admin, 10, 8) }}</span></div>
                </div>
                <div v-else class="ct-empty">
                    凭证功能需要本地合约链：<span class="ct-mono">cd contracts && npx hardhat node</span>，再执行
                    <span class="ct-mono">npx hardhat run scripts/deploy.js --network localhost</span>
                </div>
            </div>
        </div>

        <div class="ct-grid ct-grid-liang">
            <!-- 签发 -->
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>签发链上凭证</span>
                    <span class="ct-card-sub">绑定该批次在存证链上的最新区块哈希</span>
                </div>
                <div class="ct-card-body">
                    <el-form label-width="92px">
                        <el-form-item label="选择批次">
                            <el-select v-model="xuanzePici" filterable placeholder="选择批次" style="width: 100%">
                                <el-option
                                    v-for="pici in piciLiebiao"
                                    :key="pici.suyuanMa"
                                    :label="`${pici.suyuanMa} · ${pici.shangpinMingcheng}`"
                                    :value="pici.suyuanMa"
                                />
                            </el-select>
                        </el-form-item>
                        <div class="ct-biaodan-jiaobiao">
                            <el-button
                                type="primary"
                                :loading="qianfaZhong"
                                :disabled="!hetong.keyong || !keXie"
                                @click="qianfa"
                            >
                                签发凭证
                            </el-button>
                        </div>
                    </el-form>
                    <p v-if="!keXie" class="ct-dim">监管方为只读角色，不能签发凭证。</p>
                </div>
            </div>

            <!-- 锚定 -->
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>锚定存证链区块</span>
                    <span class="ct-card-sub">把区块哈希写入合约，实现双链互证</span>
                </div>
                <div class="ct-card-body">
                    <el-form label-width="92px">
                        <el-form-item label="区块高度">
                            <el-input
                                v-model="maodingGaodu"
                                placeholder="留空则锚定最新区块"
                                clearable
                            />
                        </el-form-item>
                        <div class="ct-biaodan-jiaobiao">
                            <el-button
                                type="primary"
                                :loading="maodingZhong"
                                :disabled="!hetong.keyong || !keXie"
                                @click="maoding"
                            >
                                锚定到合约
                            </el-button>
                        </div>
                    </el-form>

                    <el-table :data="maodingLiebiao" size="small" empty-text="暂无锚定记录" style="margin-top: 8px">
                        <el-table-column label="存证链区块" width="110" align="center">
                            <template #default="{ row }">#{{ row.blockIndex }}</template>
                        </el-table-column>
                        <el-table-column label="区块哈希" min-width="160">
                            <template #default="{ row }">
                                <el-tooltip :content="row.blockHash" placement="top">
                                    <span class="ct-mono">{{ duanHaxi(row.blockHash, 10, 8) }}</span>
                                </el-tooltip>
                            </template>
                        </el-table-column>
                        <el-table-column prop="yonghu" label="操作人" width="90" />
                        <el-table-column label="校验" width="80" align="center">
                            <template #default="{ row }">
                                <el-button link type="primary" @click="yanzhengMaoding(row.blockIndex)">校验</el-button>
                            </template>
                        </el-table-column>
                    </el-table>
                </div>
            </div>
        </div>

        <!-- 凭证列表 -->
        <div class="ct-card">
            <div class="ct-card-head">
                <span>已签发凭证</span>
                <span class="ct-card-sub">共 {{ pingzhengLiebiao.length }} 张</span>
            </div>
            <div class="ct-card-body">
                <el-table :data="pingzhengLiebiao" size="small" empty-text="尚未签发任何凭证">
                    <el-table-column label="编号" width="80" align="center">
                        <template #default="{ row }">#{{ row.id }}</template>
                    </el-table-column>
                    <el-table-column prop="suyuanMa" label="溯源码" width="150" />
                    <el-table-column label="溯源指纹" min-width="200">
                        <template #default="{ row }">
                            <el-tooltip :content="row.traceHash" placement="top">
                                <span class="ct-mono">{{ duanHaxi(row.traceHash, 12, 10) }}</span>
                            </el-tooltip>
                        </template>
                    </el-table-column>
                    <el-table-column label="绑定区块" width="100" align="center">
                        <template #default="{ row }">#{{ row.blockIndex }}</template>
                    </el-table-column>
                    <el-table-column prop="qianfaRen" label="签发人" width="90" />
                    <el-table-column label="交易哈希" min-width="170">
                        <template #default="{ row }">
                            <el-tooltip :content="row.txHash" placement="top">
                                <span class="ct-mono">{{ duanHaxi(row.txHash, 10, 8) }}</span>
                            </el-tooltip>
                        </template>
                    </el-table-column>
                    <el-table-column prop="chuangjianShijian" label="签发时间" width="165" />
                    <el-table-column label="操作" width="90" align="center">
                        <template #default="{ row }">
                            <el-button link type="primary" @click="yanzheng(row.suyuanMa)">合约核验</el-button>
                        </template>
                    </el-table-column>
                </el-table>

                <div v-if="yanzhengJieguo" class="ct-yanzheng-jieguo">
                    <div class="ct-yanzheng-toubu">
                        <span>合约核验结果 · {{ yanzhengJieguo.suyuanMa }}</span>
                        <span class="ct-pill" :class="yanzhengJieguo.cunzai ? 'ok' : 'warn'">
                            {{ yanzhengJieguo.xiaoxi }}
                        </span>
                    </div>
                    <div v-for="xiang in yanzhengJieguo.liebiao || []" :key="xiang.id" class="ct-yanzheng-hang">
                        <span class="ct-num">#{{ xiang.id }}</span>
                        <span class="ct-pill" :class="xiang.cunzai ? (xiang.revoked ? 'warn' : 'ok') : 'bad'">
                            {{ xiang.cunzai ? (xiang.revoked ? '已撤销' : '有效') : '不存在' }}
                        </span>
                        <span class="ct-dim">签发时间 {{ geshihuaMiao(xiang.issuedAt) }}</span>
                        <span class="ct-mono">签发账户 {{ duanHaxi(xiang.issuer, 10, 8) }}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.ct-hetong-wangge {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px 20px;
    font-size: 13.5px;
}

.ct-hetong-wangge > div {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    word-break: break-all;
}

@media (max-width: 900px) {
    .ct-hetong-wangge {
        grid-template-columns: repeat(2, minmax(0, 1fr));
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

.ct-biaodan-jiaobiao {
    display: flex;
    justify-content: flex-end;
}

.ct-yanzheng-jieguo {
    margin-top: 14px;
    padding: 12px 14px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--ct-bg-soft) 70%, transparent);
    border: 1px dashed var(--ct-border-strong);
}

.ct-yanzheng-toubu {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-weight: 600;
    margin-bottom: 8px;
}

.ct-yanzheng-hang {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12.5px;
    padding: 4px 0;
    flex-wrap: wrap;
}
</style>
