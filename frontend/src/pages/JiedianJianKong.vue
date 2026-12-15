<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { jiedianApi } from '../api/jiedian.js';
import { dingyueShijian } from '../api/http.js';
import JiedianKapian from '../components/JiedianKapian.vue';
import JiedianTopo from '../components/JiedianTopo.vue';
import QuKuaiBiaoGe from '../components/QuKuaiBiaoGe.vue';
import QuKuaiChouTi from '../components/QuKuaiChouTi.vue';

const jiazaiZhong = ref(false);
const zhuangtai = ref({ quanwangYizhi: false, zongKuaiGao: 0, zongshu: 3, zaixianShu: 0, jiedian: [] });
const qukuaiLiebiao = ref([]);
const laiyuanMingcheng = ref('');
const lianYouxiao = ref(true);
const jiaoyanMingxi = ref([]);
const tongbuZhongJuese = ref('');
const xuanzhongQukuai = ref(null);
const chouTiKaiQi = ref(false);

let shijianLaiyuan = null;
let shuaxinJishi = null;

const hengfuWenben = computed(() => {
    const zaixianShu = zhuangtai.value.jiedian.filter((xiang) => xiang.zaixian).length;
    if (zhuangtai.value.jiedian.length === 0) {
        return '正在巡检节点状态…';
    }
    if (zhuangtai.value.quanwangYizhi && zaixianShu === zhuangtai.value.zongshu) {
        return `全网 ${zaixianShu} 节点在线 · 最新区块哈希一致 · 整链校验通过`;
    }
    if (zhuangtai.value.quanwangYizhi) {
        return `${zaixianShu}/${zhuangtai.value.zongshu} 节点在线 · 在线节点账本一致（存在离线节点）`;
    }
    return '检测到节点离线或账本校验异常，请核查异常卡片并触发同步恢复';
});

async function jiazai() {
    jiazaiZhong.value = true;
    try {
        const [zhuangtaiShuju, qukuaiShuju, jiaoyanShuju] = await Promise.all([
            jiedianApi.zhuangtai(),
            jiedianApi.qukuai(),
            jiedianApi.jiaoyan()
        ]);
        zhuangtai.value = zhuangtaiShuju;
        qukuaiLiebiao.value = qukuaiShuju.qukuaiLiebiao || [];
        laiyuanMingcheng.value = qukuaiShuju.laiyuanMingcheng || '';
        lianYouxiao.value = Boolean(qukuaiShuju.lianYouxiao);
        jiaoyanMingxi.value = jiaoyanShuju.jiedian || [];
    } catch (err) {
        ElMessage.error(`读取节点状态失败：${err.message}`);
    } finally {
        jiazaiZhong.value = false;
    }
}

async function tongbu(juese) {
    tongbuZhongJuese.value = juese;
    try {
        const jieguo = await jiedianApi.tongbu(juese);
        ElMessage.success(jieguo.xiaoxi);
        // 等底层 P2P 同步完成后再刷新
        await new Promise((jiejue) => setTimeout(jiejue, 500));
        await jiazai();
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        tongbuZhongJuese.value = '';
    }
}

function dakaiChouTi(qukuai) {
    xuanzhongQukuai.value = qukuai;
    chouTiKaiQi.value = true;
}

onMounted(() => {
    jiazai();
    // 链上出块后自动刷新，页面始终展示最新账本
    shijianLaiyuan = dingyueShijian((jilu) => {
        if (jilu.leixing === 'lian-block' || jilu.leixing === 'lian-chain') {
            clearTimeout(shuaxinJishi);
            shuaxinJishi = setTimeout(jiazai, 700);
        }
    });
});

onUnmounted(() => {
    clearTimeout(shuaxinJishi);
    if (shijianLaiyuan) {
        shijianLaiyuan.close();
    }
});
</script>

<template>
    <div class="ct-page">
        <div class="ct-page-head">
            <div>
                <h2 class="ct-title">联盟链监控</h2>
                <p class="ct-sub">三节点 P2P 组网、账本一致性与篡改定位</p>
            </div>
            <el-button @click="jiazai">
                <el-icon class="el-icon--left"><Refresh /></el-icon>刷新状态
            </el-button>
        </div>

        <el-alert
            :title="hengfuWenben"
            :type="zhuangtai.quanwangYizhi ? 'success' : 'warning'"
            show-icon
            :closable="false"
        />

        <div class="ct-jiedian-wangge">
            <JiedianKapian
                v-for="jiedian in zhuangtai.jiedian"
                :key="jiedian.juese"
                :jiedian="jiedian"
                :tongbu-zhong="tongbuZhongJuese === jiedian.juese"
                @tongbu="tongbu"
            />
        </div>

        <div class="ct-grid ct-grid-liang">
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>节点拓扑</span>
                    <span class="ct-card-sub">实线表示双方在线互联</span>
                </div>
                <div class="ct-card-body">
                    <JiedianTopo :jiedian="zhuangtai.jiedian" />
                </div>
            </div>

            <div class="ct-card">
                <div class="ct-card-head">
                    <span>整链校验明细</span>
                    <span class="ct-card-sub">逐块重算哈希并核对前序指向</span>
                </div>
                <div class="ct-card-body ct-jiaoyan">
                    <div v-for="jiedian in jiaoyanMingxi" :key="jiedian.juese" class="ct-jiaoyan-kuai">
                        <div class="ct-jiaoyan-toubu">
                            <span>{{ jiedian.mingcheng }}</span>
                            <span class="ct-pill" :class="!jiedian.zaixian ? 'bad' : (jiedian.valid ? 'ok' : 'warn')">
                                <i class="ct-pill-dot"></i>
                                {{ !jiedian.zaixian ? '离线' : (jiedian.valid ? '校验通过' : '校验异常') }}
                            </span>
                        </div>
                        <div v-if="!jiedian.zaixian" class="ct-dim ct-mono">{{ jiedian.cuowu }}</div>
                        <div v-else class="ct-jiaoyan-lie">
                            <div
                                v-for="xiang in jiedian.xiangqing"
                                :key="xiang.index"
                                class="ct-jiaoyan-hang"
                                :class="xiang.valid ? 'is-ok' : 'is-bad'"
                            >
                                <span class="ct-num">#{{ xiang.index }}</span>
                                <span>{{ xiang.valid ? '✔' : '✘' }}</span>
                                <span class="ct-jiaoyan-yuanyin">{{ xiang.yuanyin }}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="ct-card">
            <QuKuaiBiaoGe
                :qukuai-liebiao="qukuaiLiebiao"
                :laiyuan-mingcheng="laiyuanMingcheng"
                :lian-youxiao="lianYouxiao"
                :jiazai-zhong="jiazaiZhong"
                @xuanze="dakaiChouTi"
            />
        </div>

        <QuKuaiChouTi v-model="chouTiKaiQi" :qukuai="xuanzhongQukuai" />
    </div>
</template>

<style scoped>
.ct-jiedian-wangge {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
}

@media (max-width: 1100px) {
    .ct-jiedian-wangge {
        grid-template-columns: 1fr;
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

.ct-jiaoyan {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 320px;
    overflow-y: auto;
}

.ct-jiaoyan-kuai {
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--ct-border);
    background: color-mix(in srgb, var(--ct-bg-soft) 70%, transparent);
}

.ct-jiaoyan-toubu {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: 600;
    margin-bottom: 6px;
}

.ct-jiaoyan-lie {
    max-height: 150px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.ct-jiaoyan-hang {
    display: flex;
    gap: 8px;
    font-size: 12px;
    color: var(--ct-text-2);
}

.ct-jiaoyan-hang.is-ok span:nth-child(2) {
    color: var(--ct-ok);
}

.ct-jiaoyan-hang.is-bad span:nth-child(2) {
    color: var(--ct-bad);
}

.ct-jiaoyan-yuanyin {
    flex: 1;
}
</style>
