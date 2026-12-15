<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { piciApi } from '../api/pici.js';
import { suyuanApi } from '../api/suyuan.js';
import { danzhengApi } from '../api/danzheng.js';
import { quYonghu } from '../gongju/cunchu.js';
import { quJuesePeizhi, huanjieMingcheng, danzhengLeixing } from '../gongju/zidian.js';
import { geshihuaDaxiao, duanHaxi } from '../gongju/geshihua.js';

const yonghu = computed(() => quYonghu() || {});
const juesePeizhi = computed(() => quJuesePeizhi(yonghu.value.juese) || null);
const keXie = computed(() => Boolean(juesePeizhi.value && juesePeizhi.value.keXie));
const shiGongyingshang = computed(() => yonghu.value.juese === 'gongyingshang');

const piciLiebiao = ref([]);
const danzhengLiebiao = ref([]);

/* ---------------- 批次建档 ---------------- */
const jianDangZhong = ref(false);
const jianDangBiaodan = reactive({
    suyuanMa: '',
    shangpinMingcheng: '',
    pinpai: '',
    guige: '',
    yuanchandi: '澳大利亚',
    shengchanRiqi: '',
    baozhiqi: '24 个月',
    gongyingshang: '澳大利亚墨尔本工厂',
    huohao: '',
    beizhu: ''
});

/* ---------------- 流转事件上链 ---------------- */
const shangLianZhong = ref(false);
const shijianBiaodan = reactive({
    suyuanMa: '',
    huanjie: '',
    didian: '',
    beizhu: ''
});

const huanjieXuanxiang = computed(() => (juesePeizhi.value ? juesePeizhi.value.yunxuHuanjie : []));

function huanjieGaibian() {
    // 切换环节时把地点预设为该角色默认地点
    shijianBiaodan.didian = juesePeizhi.value ? juesePeizhi.value.morenDidian : '';
}

/* ---------------- 单证上传 ---------------- */
const shangchuanZhong = ref(false);
const wenjianDuiXiang = ref(null);
const danzhengBiaodan = reactive({
    suyuanMa: '',
    danzhengLeixing: 'yuandiZheng',
    danzhengMingcheng: ''
});

const leixingXuanxiang = Object.entries(danzhengLeixing).map(([bianma, mingcheng]) => ({ bianma, mingcheng }));

async function jiazai() {
    try {
        const [pici, danzheng] = await Promise.all([
            piciApi.liebiao(),
            danzhengApi.liebiao()
        ]);
        piciLiebiao.value = pici.shuju || [];
        danzhengLiebiao.value = danzheng.shuju || [];
        if (!shijianBiaodan.suyuanMa && piciLiebiao.value.length > 0) {
            shijianBiaodan.suyuanMa = piciLiebiao.value[0].suyuanMa;
            danzhengBiaodan.suyuanMa = piciLiebiao.value[0].suyuanMa;
        }
    } catch (err) {
        ElMessage.error(`加载数据失败：${err.message}`);
    }
}

async function jianDang() {
    if (!jianDangBiaodan.shangpinMingcheng.trim()) {
        ElMessage.warning('请填写商品名称');
        return;
    }
    jianDangZhong.value = true;
    try {
        const jieguo = await piciApi.xinzeng({ ...jianDangBiaodan });
        const shangLian = jieguo.shangLian;
        if (shangLian && shangLian.success) {
            ElMessage.success(`建档成功并已上链（区块 #${shangLian.index}），溯源码 ${jieguo.shuju.suyuanMa}`);
        } else if (shangLian && shangLian.cuowu) {
            ElMessage.warning(`已写入本地档案，但上链失败：${shangLian.cuowu}`);
        } else {
            ElMessage.success('批次建档成功');
        }
        shijianBiaodan.suyuanMa = jieguo.shuju.suyuanMa;
        danzhengBiaodan.suyuanMa = jieguo.shuju.suyuanMa;
        Object.assign(jianDangBiaodan, {
            suyuanMa: '',
            shangpinMingcheng: '',
            pinpai: '',
            guige: '',
            huohao: '',
            beizhu: ''
        });
        await jiazai();
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        jianDangZhong.value = false;
    }
}

async function tiJiaoShiJian() {
    if (!shijianBiaodan.suyuanMa.trim()) {
        ElMessage.warning('请选择溯源码');
        return;
    }
    if (!shijianBiaodan.huanjie) {
        ElMessage.warning('请选择流转环节');
        return;
    }
    shangLianZhong.value = true;
    try {
        const jieguo = await suyuanApi.shangLian({
            suyuanMa: shijianBiaodan.suyuanMa,
            huanjie: shijianBiaodan.huanjie,
            didian: shijianBiaodan.didian,
            beizhu: shijianBiaodan.beizhu
        });
        ElMessage.success(`${jieguo.jiedianMingcheng} 出块成功：区块 #${jieguo.qukuai.index} · ${jieguo.huanjieMingcheng}`);
        shijianBiaodan.beizhu = '';
        await jiazai();
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        shangLianZhong.value = false;
    }
}

function chuliWenjian(wenjian, wenjianLie) {
    wenjianDuiXiang.value = wenjian;
    if (wenjianLie.length > 1) {
        wenjianLie.splice(0, wenjianLie.length - 1);
    }
    if (!danzhengBiaodan.danzhengMingcheng) {
        danzhengBiaodan.danzhengMingcheng = wenjian.name;
    }
}

async function shangchuanDanzheng() {
    if (!wenjianDuiXiang.value) {
        ElMessage.warning('请选择要上传的单证原件');
        return;
    }
    if (!danzhengBiaodan.suyuanMa.trim()) {
        ElMessage.warning('请选择溯源码');
        return;
    }
    const biaodanShuju = new FormData();
    biaodanShuju.append('wenjian', wenjianDuiXiang.value.raw);
    biaodanShuju.append('suyuanMa', danzhengBiaodan.suyuanMa);
    biaodanShuju.append('danzhengLeixing', danzhengBiaodan.danzhengLeixing);
    biaodanShuju.append('danzhengMingcheng', danzhengBiaodan.danzhengMingcheng || wenjianDuiXiang.value.name);

    shangchuanZhong.value = true;
    try {
        const jieguo = await danzhengApi.shangchuan(biaodanShuju);
        const shangLian = jieguo.shuju.shangLian;
        if (shangLian && shangLian.hash) {
            ElMessage.success(`上传成功，指纹已上链存证（区块 #${shangLian.index}）`);
        } else {
            ElMessage.warning(jieguo.xiaoxi);
        }
        wenjianDuiXiang.value = null;
        danzhengBiaodan.danzhengMingcheng = '';
        await jiazai();
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        shangchuanZhong.value = false;
    }
}

async function buShangLian(bianhao) {
    try {
        const jieguo = await danzhengApi.buShangLian(bianhao);
        ElMessage.success(jieguo.xiaoxi);
        await jiazai();
    } catch (err) {
        ElMessage.error(err.message);
    }
}

async function shanchuPici(row) {
    try {
        await ElMessageBox.confirm(
            `确认删除批次「${row.suyuanMa} · ${row.shangpinMingcheng}」的本地档案？链上存证不会删除。`,
            '删除确认',
            { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
        );
    } catch (err) {
        return;
    }
    try {
        await piciApi.shanchu(row.suyuanMa);
        ElMessage.success('已删除本地档案');
        await jiazai();
    } catch (err) {
        ElMessage.error(err.message);
    }
}

onMounted(() => {
    huanjieGaibian();
    if (huanjieXuanxiang.value.length > 0) {
        shijianBiaodan.huanjie = huanjieXuanxiang.value[0];
    }
    jiazai();
});
</script>

<template>
    <div class="ct-page">
        <div class="ct-page-head">
            <div>
                <h2 class="ct-title">跨境流转与存证</h2>
                <p class="ct-sub">
                    当前身份：{{ yonghu.xingming }}（{{ yonghu.jueseMingcheng }}）
                    <template v-if="!keXie"> · 只读角色，可查看但不能写入</template>
                </p>
            </div>
        </div>

        <el-alert
            v-if="!keXie"
            type="info"
            :closable="false"
            show-icon
            title="监管方账号为只读角色：可以查询与核验，但不能建档、上链或上传单证"
        />

        <div class="ct-grid ct-grid-liang">
            <!-- 批次建档 -->
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>① 批次建档</span>
                    <span class="ct-card-sub">仅海外供应商可操作 · 建档即上链</span>
                </div>
                <div class="ct-card-body">
                    <el-form :model="jianDangBiaodan" label-width="92px" :disabled="!shiGongyingshang">
                        <el-row :gutter="12">
                            <el-col :span="12">
                                <el-form-item label="溯源码">
                                    <el-input v-model="jianDangBiaodan.suyuanMa" placeholder="留空自动生成" clearable />
                                </el-form-item>
                            </el-col>
                            <el-col :span="12">
                                <el-form-item label="商品名称" required>
                                    <el-input v-model="jianDangBiaodan.shangpinMingcheng" placeholder="如 澳洲进口成人奶粉" />
                                </el-form-item>
                            </el-col>
                            <el-col :span="12">
                                <el-form-item label="品牌">
                                    <el-input v-model="jianDangBiaodan.pinpai" />
                                </el-form-item>
                            </el-col>
                            <el-col :span="12">
                                <el-form-item label="规格">
                                    <el-input v-model="jianDangBiaodan.guige" placeholder="900g/罐" />
                                </el-form-item>
                            </el-col>
                            <el-col :span="12">
                                <el-form-item label="原产地">
                                    <el-input v-model="jianDangBiaodan.yuanchandi" />
                                </el-form-item>
                            </el-col>
                            <el-col :span="12">
                                <el-form-item label="货号">
                                    <el-input v-model="jianDangBiaodan.huohao" />
                                </el-form-item>
                            </el-col>
                            <el-col :span="12">
                                <el-form-item label="生产日期">
                                    <el-date-picker
                                        v-model="jianDangBiaodan.shengchanRiqi"
                                        type="date"
                                        value-format="YYYY-MM-DD"
                                        placeholder="选择日期"
                                        style="width: 100%"
                                    />
                                </el-form-item>
                            </el-col>
                            <el-col :span="12">
                                <el-form-item label="保质期">
                                    <el-input v-model="jianDangBiaodan.baozhiqi" />
                                </el-form-item>
                            </el-col>
                            <el-col :span="24">
                                <el-form-item label="供应商">
                                    <el-input v-model="jianDangBiaodan.gongyingshang" />
                                </el-form-item>
                            </el-col>
                            <el-col :span="24">
                                <el-form-item label="备注">
                                    <el-input v-model="jianDangBiaodan.beizhu" type="textarea" :rows="2" />
                                </el-form-item>
                            </el-col>
                        </el-row>
                        <div class="ct-biaodan-jiaobiao">
                            <el-button
                                type="primary"
                                :loading="jianDangZhong"
                                :disabled="!shiGongyingshang"
                                @click="jianDang"
                            >
                                建档并上链
                            </el-button>
                        </div>
                    </el-form>
                </div>
            </div>

            <!-- 流转事件上链 -->
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>② 流转事件上链</span>
                    <span class="ct-card-sub">后端签名后路由到你的角色节点出块</span>
                </div>
                <div class="ct-card-body">
                    <el-form :model="shijianBiaodan" label-width="92px" :disabled="!keXie">
                        <el-form-item label="溯源码" required>
                            <el-select
                                v-model="shijianBiaodan.suyuanMa"
                                filterable
                                allow-create
                                default-first-option
                                placeholder="选择已建档批次，或直接输入"
                                style="width: 100%"
                            >
                                <el-option
                                    v-for="pici in piciLiebiao"
                                    :key="pici.suyuanMa"
                                    :label="`${pici.suyuanMa} · ${pici.shangpinMingcheng}`"
                                    :value="pici.suyuanMa"
                                />
                            </el-select>
                        </el-form-item>
                        <el-form-item label="流转环节" required>
                            <el-select v-model="shijianBiaodan.huanjie" style="width: 100%" @change="huanjieGaibian">
                                <el-option
                                    v-for="huanjie in huanjieXuanxiang"
                                    :key="huanjie"
                                    :label="huanjieMingcheng[huanjie] || huanjie"
                                    :value="huanjie"
                                />
                            </el-select>
                        </el-form-item>
                        <el-form-item label="操作地点">
                            <el-input v-model="shijianBiaodan.didian" clearable />
                        </el-form-item>
                        <el-form-item label="备注">
                            <el-input v-model="shijianBiaodan.beizhu" placeholder="选填，如柜号、查验结论" clearable />
                        </el-form-item>
                        <div class="ct-biaodan-jiaobiao">
                            <el-button type="primary" :loading="shangLianZhong" :disabled="!keXie" @click="tiJiaoShiJian">
                                提交并挖矿上链
                            </el-button>
                        </div>
                    </el-form>

                    <div v-if="juesePeizhi" class="ct-jiaose-tishi">
                        <span class="ct-dim">你所在节点可写环节：</span>
                        <span v-for="huanjie in huanjieXuanxiang" :key="huanjie" class="ct-pill info">
                            {{ huanjieMingcheng[huanjie] || huanjie }}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <!-- 单证上传 -->
        <div class="ct-card">
            <div class="ct-card-head">
                <span>③ 电子单证上传存证</span>
                <span class="ct-card-sub">原件留链下，SHA-256 指纹 + Ed25519 签名上链</span>
            </div>
            <div class="ct-card-body">
                <el-form :model="danzhengBiaodan" label-width="92px" :disabled="!keXie">
                    <el-row :gutter="12">
                        <el-col :span="24">
                            <el-form-item label="单证原件" required>
                                <el-upload
                                    drag
                                    :auto-upload="false"
                                    :limit="1"
                                    :on-change="chuliWenjian"
                                    :on-remove="() => (wenjianDuiXiang = null)"
                                    style="width: 100%"
                                >
                                    <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
                                    <div class="el-upload__text">把单证拖到这里，或<em>点击选择文件</em></div>
                                    <template #tip>
                                        <div class="el-upload__tip">支持 PDF、图片、Office 文档，单个文件不超过 20MB</div>
                                    </template>
                                </el-upload>
                            </el-form-item>
                        </el-col>
                        <el-col :span="8">
                            <el-form-item label="溯源码" required>
                                <el-select
                                    v-model="danzhengBiaodan.suyuanMa"
                                    filterable
                                    allow-create
                                    default-first-option
                                    placeholder="选择批次"
                                    style="width: 100%"
                                >
                                    <el-option
                                        v-for="pici in piciLiebiao"
                                        :key="pici.suyuanMa"
                                        :label="pici.suyuanMa"
                                        :value="pici.suyuanMa"
                                    />
                                </el-select>
                            </el-form-item>
                        </el-col>
                        <el-col :span="8">
                            <el-form-item label="单证类型">
                                <el-select v-model="danzhengBiaodan.danzhengLeixing" style="width: 100%">
                                    <el-option
                                        v-for="xiang in leixingXuanxiang"
                                        :key="xiang.bianma"
                                        :label="xiang.mingcheng"
                                        :value="xiang.bianma"
                                    />
                                </el-select>
                            </el-form-item>
                        </el-col>
                        <el-col :span="8">
                            <el-form-item label="单证名称">
                                <el-input v-model="danzhengBiaodan.danzhengMingcheng" placeholder="默认取文件名" />
                            </el-form-item>
                        </el-col>
                    </el-row>
                    <div class="ct-biaodan-jiaobiao">
                        <el-button type="primary" :loading="shangchuanZhong" :disabled="!keXie" @click="shangchuanDanzheng">
                            上传并存证
                        </el-button>
                    </div>
                </el-form>

                <el-table :data="danzhengLiebiao" size="small" empty-text="暂无单证记录" style="margin-top: 8px">
                    <el-table-column prop="danzhengBianhao" label="单证编号" width="170" />
                    <el-table-column prop="suyuanMa" label="溯源码" width="140" />
                    <el-table-column prop="danzhengLeixingMingcheng" label="类型" width="110" />
                    <el-table-column prop="danzhengMingcheng" label="名称" min-width="160" show-overflow-tooltip />
                    <el-table-column label="大小" width="90" align="center">
                        <template #default="{ row }">{{ geshihuaDaxiao(row.wenjianDaxiao) }}</template>
                    </el-table-column>
                    <el-table-column label="SHA-256 指纹" width="160">
                        <template #default="{ row }">
                            <el-tooltip :content="row.danzhengHash" placement="top">
                                <span class="ct-mono">{{ duanHaxi(row.danzhengHash, 8, 6) }}</span>
                            </el-tooltip>
                        </template>
                    </el-table-column>
                    <el-table-column label="上链区块" width="96" align="center">
                        <template #default="{ row }">
                            <span v-if="row.shangLian && row.shangLian.hash" class="ct-pill ok">#{{ row.shangLian.index }}</span>
                            <span v-else class="ct-pill warn">未上链</span>
                        </template>
                    </el-table-column>
                    <el-table-column label="操作" width="140" align="center">
                        <template #default="{ row }">
                            <a class="ct-lianjie" :href="danzhengApi.xiazaiDizhi(row.danzhengBianhao)" target="_blank">下载</a>
                            <el-button
                                v-if="!(row.shangLian && row.shangLian.hash) && keXie"
                                link
                                type="warning"
                                @click="buShangLian(row.danzhengBianhao)"
                            >
                                补上链
                            </el-button>
                        </template>
                    </el-table-column>
                </el-table>
            </div>
        </div>

        <!-- 批次档案列表 -->
        <div class="ct-card">
            <div class="ct-card-head">
                <span>批次档案</span>
                <span class="ct-card-sub">共 {{ piciLiebiao.length }} 份 · 本地档案可改，链上记录不可改</span>
            </div>
            <div class="ct-card-body">
                <el-table :data="piciLiebiao" size="small" empty-text="暂无批次档案">
                    <el-table-column prop="suyuanMa" label="溯源码" width="150" />
                    <el-table-column prop="shangpinMingcheng" label="商品名称" min-width="170" show-overflow-tooltip />
                    <el-table-column prop="pinpai" label="品牌" width="120" />
                    <el-table-column prop="guige" label="规格" width="100" />
                    <el-table-column prop="yuanchandi" label="原产地" width="100" />
                    <el-table-column prop="jianDangRen" label="建档人" width="90" />
                    <el-table-column prop="chuangjianShijian" label="建档时间" width="165" />
                    <el-table-column label="状态" width="100" align="center">
                        <template #default="{ row }">
                            <span class="ct-pill" :class="row.zhuangtai === '已上链' ? 'ok' : 'warn'">{{ row.zhuangtai }}</span>
                        </template>
                    </el-table-column>
                    <el-table-column label="操作" width="90" align="center">
                        <template #default="{ row }">
                            <el-button link type="danger" :disabled="!shiGongyingshang" @click="shanchuPici(row)">删除</el-button>
                        </template>
                    </el-table-column>
                </el-table>
            </div>
        </div>
    </div>
</template>

<style scoped>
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

.ct-jiaose-tishi {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px dashed var(--ct-border-strong);
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 12.5px;
}

.ct-lianjie {
    color: var(--ct-accent);
    font-size: 12px;
    text-decoration: none;
    margin-right: 8px;
}
</style>
