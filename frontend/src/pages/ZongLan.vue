<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { tongjiApi, shenjiApi } from '../api/tongji.js';
import { dingyueShijian } from '../api/http.js';
import TongJiKa from '../components/TongJiKa.vue';
import QuShiTu from '../components/QuShiTu.vue';
import HuanjieFenBu from '../components/HuanjieFenBu.vue';
import JiedianTopo from '../components/JiedianTopo.vue';
import HuoDongLiu from '../components/HuoDongLiu.vue';
import { duanHaxi } from '../gongju/geshihua.js';

const router = useRouter();
const jiazaiZhong = ref(false);
const gaikuang = ref(null);
const huodong = ref([]);

let dingShiQi = null;
let shijianLaiyuan = null;
let shuaxinJishi = null;

const kpi = computed(() => {
    const k = (gaikuang.value && gaikuang.value.kpi) || {};
    return [
        { biaoti: '在线节点', shuzi: `${k.zaixianJiedian ?? 0}/${k.jiedianZongshu ?? 3}`, beizhu: k.quanwangYizhi ? '全网账本一致' : '存在离线或分叉', tubiao: 'Monitor', yanse: k.quanwangYizhi ? 'ok' : 'warn' },
        { biaoti: '区块高度', shuzi: k.zuiGaoKuaiGao ?? 0, beizhu: '含创世区块', tubiao: 'Link', yanse: 'accent' },
        { biaoti: '链上事件', shuzi: k.lianShangShijian ?? 0, beizhu: '溯源流转记录', tubiao: 'EditPen', yanse: 'cyan' },
        { biaoti: '溯源批次', shuzi: k.suyuanPici ?? 0, beizhu: `本地档案 ${k.piciShu ?? 0} 份`, tubiao: 'Goods', yanse: 'violet' },
        { biaoti: '存证单证', shuzi: k.danzhengShu ?? 0, beizhu: '指纹已上链', tubiao: 'Document', yanse: 'warn' },
        { biaoti: '链上凭证', shuzi: k.pingzhengShu ?? 0, beizhu: '凭证合约签发', tubiao: 'Medal', yanse: 'ok' }
    ];
});

const hetong = computed(() => (gaikuang.value && gaikuang.value.hetong) || { keyong: false });

async function jiazai() {
    jiazaiZhong.value = true;
    try {
        const [gaikuangShuju, huodongShuju] = await Promise.all([
            tongjiApi.gaikuang(),
            shenjiApi.huodong(30)
        ]);
        gaikuang.value = gaikuangShuju;
        huodong.value = huodongShuju.shuju || [];
    } catch (err) {
        ElMessage.error(`读取总览失败：${err.message}`);
    } finally {
        jiazaiZhong.value = false;
    }
}

/**
 * 收到链上出块事件后稍等片刻再刷新（等三个节点都同步完）
 */
function chuliShijian(jilu) {
    huodong.value.unshift(jilu);
    if (huodong.value.length > 40) {
        huodong.value.length = 40;
    }
    if (jilu.leixing === 'lian-block') {
        clearTimeout(shuaxinJishi);
        shuaxinJishi = setTimeout(jiazai, 600);
    }
}

onMounted(() => {
    jiazai();
    dingShiQi = setInterval(jiazai, 15000);
    shijianLaiyuan = dingyueShijian(chuliShijian);
});

onUnmounted(() => {
    if (dingShiQi) {
        clearInterval(dingShiQi);
    }
    clearTimeout(shuaxinJishi);
    if (shijianLaiyuan) {
        shijianLaiyuan.close();
    }
});
</script>

<template>
    <div class="ct-page" v-loading="jiazaiZhong && !gaikuang">
        <div class="ct-page-head">
            <div>
                <h2 class="ct-title">运行总览</h2>
                <p class="ct-sub">存证联盟链、凭证合约与业务存证的实时态势</p>
            </div>
            <div class="ct-head-caozuo">
                <el-button @click="jiazai">
                    <el-icon class="el-icon--left"><Refresh /></el-icon>刷新
                </el-button>
                <el-button type="primary" @click="router.push('/luru')">
                    <el-icon class="el-icon--left"><Plus /></el-icon>新增流转
                </el-button>
            </div>
        </div>

        <div class="ct-kpi-wangge">
            <TongJiKa v-for="ka in kpi" :key="ka.biaoti" v-bind="ka" />
        </div>

        <div class="ct-grid ct-grid-liang">
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>近 7 日上链趋势</span>
                    <span class="ct-card-sub">按出块日期统计</span>
                </div>
                <div class="ct-card-body">
                    <QuShiTu :shuju="gaikuang ? gaikuang.qushi : []" />
                </div>
            </div>

            <div class="ct-card">
                <div class="ct-card-head">
                    <span>环节分布</span>
                    <span class="ct-card-sub">链上事件按环节统计</span>
                </div>
                <div class="ct-card-body">
                    <HuanjieFenBu :shuju="gaikuang ? gaikuang.huanjieFenbu : []" />
                </div>
            </div>
        </div>

        <div class="ct-grid ct-grid-liang">
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>联盟链拓扑</span>
                    <span class="ct-pill" :class="gaikuang && gaikuang.kpi.quanwangYizhi ? 'ok' : 'warn'">
                        <i class="ct-pill-dot"></i>
                        {{ gaikuang && gaikuang.kpi.quanwangYizhi ? '全网一致' : '存在异常' }}
                    </span>
                </div>
                <div class="ct-card-body">
                    <JiedianTopo :jiedian="gaikuang ? gaikuang.jiedian : []" />
                </div>
            </div>

            <div class="ct-card">
                <div class="ct-card-head">
                    <span>实时活动流</span>
                    <span class="ct-card-sub">链上出块与业务写入</span>
                </div>
                <div class="ct-card-body">
                    <HuoDongLiu :huodong="huodong" />
                </div>
            </div>
        </div>

        <div class="ct-card">
            <div class="ct-card-head">
                <span>凭证合约概况</span>
                <span class="ct-pill" :class="hetong.keyong ? 'ok' : 'warn'">
                    <i class="ct-pill-dot"></i>{{ hetong.keyong ? '合约在线' : '合约不可用' }}
                </span>
            </div>
            <div class="ct-card-body">
                <div v-if="hetong.keyong" class="ct-hetong">
                    <div><span class="ct-dim">合约地址</span><span class="ct-mono">{{ hetong.address }}</span></div>
                    <div><span class="ct-dim">链 ID</span><span class="ct-num">{{ hetong.chainId }}</span></div>
                    <div><span class="ct-dim">当前区块</span><span class="ct-num">{{ hetong.blockNumber }}</span></div>
                    <div><span class="ct-dim">已签发凭证</span><span class="ct-num">{{ hetong.totalIssued }}</span></div>
                    <div><span class="ct-dim">已锚定区块</span><span class="ct-num">{{ hetong.totalAnchored }}</span></div>
                    <div><span class="ct-dim">管理员</span><span class="ct-mono">{{ duanHaxi(hetong.admin, 10, 8) }}</span></div>
                </div>
                <div v-else class="ct-empty">
                    {{ hetong.cuowu || '凭证合约不可用' }}
                    <div class="ct-dim" style="margin-top: 6px">
                        启动顺序：hardhat node → 部署合约 → 业务后端
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.ct-head-caozuo {
    display: flex;
    gap: 10px;
}

.ct-kpi-wangge {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 14px;
}

@media (max-width: 1400px) {
    .ct-kpi-wangge {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@media (max-width: 820px) {
    .ct-kpi-wangge {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

.ct-grid-liang {
    grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 1100px) {
    .ct-grid-liang {
        grid-template-columns: 1fr;
    }
}

.ct-hetong {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px 20px;
    font-size: 13.5px;
}

.ct-hetong > div {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    word-break: break-all;
}

@media (max-width: 900px) {
    .ct-hetong {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}
</style>
