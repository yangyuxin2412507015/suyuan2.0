<script setup>
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { shenjiApi } from '../api/tongji.js';
import { quJueseMingcheng } from '../gongju/zidian.js';
import HuoDongLiu from '../components/HuoDongLiu.vue';

const jiazaiZhong = ref(false);
const liebiao = ref([]);
const zongshu = ref(0);
const jueseXuanxiang = ref([]);
const shaixuan = ref({
    juese: '',
    zhanghao: '',
    limit: 100
});
const huodong = ref([]);

async function jiazai() {
    jiazaiZhong.value = true;
    try {
        const [log, juese, huodongShuju] = await Promise.all([
            shenjiApi.log(shaixuan.value),
            shenjiApi.juese(),
            shenjiApi.huodong(40)
        ]);
        liebiao.value = log.shuju || [];
        zongshu.value = log.zongshu || 0;
        jueseXuanxiang.value = juese.shuju || [];
        huodong.value = huodongShuju.shuju || [];
    } catch (err) {
        ElMessage.error(`读取审计日志失败：${err.message}`);
    } finally {
        jiazaiZhong.value = false;
    }
}

function qingkongShaixuan() {
    shaixuan.value = { juese: '', zhanghao: '', limit: 100 };
    jiazai();
}

onMounted(jiazai);
</script>

<template>
    <div class="ct-page">
        <div class="ct-page-head">
            <div>
                <h2 class="ct-title">审计日志</h2>
                <p class="ct-sub">谁、在什么时间、做了什么、对谁做的、结果如何，全部留痕</p>
            </div>
            <el-button @click="jiazai">
                <el-icon class="el-icon--left"><Refresh /></el-icon>刷新
            </el-button>
        </div>

        <div class="ct-card">
            <div class="ct-card-body ct-shaixuan">
                <el-select v-model="shaixuan.juese" placeholder="按角色筛选" clearable style="width: 180px" @change="jiazai">
                    <el-option
                        v-for="xiang in jueseXuanxiang"
                        :key="xiang.juese"
                        :label="xiang.mingcheng"
                        :value="xiang.juese"
                    />
                </el-select>
                <el-input
                    v-model="shaixuan.zhanghao"
                    placeholder="按账号筛选"
                    clearable
                    style="width: 220px"
                    @keyup.enter="jiazai"
                />
                <el-button type="primary" @click="jiazai">查询</el-button>
                <el-button @click="qingkongShaixuan">重置</el-button>
                <span class="ct-dim ct-num">共 {{ zongshu }} 条记录，当前显示 {{ liebiao.length }} 条</span>
            </div>
        </div>

        <div class="ct-grid ct-grid-zhu">
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>操作审计</span>
                    <span class="ct-card-sub">按时间倒序</span>
                </div>
                <div class="ct-card-body">
                    <el-table :data="liebiao" v-loading="jiazaiZhong" size="small" empty-text="暂无审计记录" max-height="560">
                        <el-table-column prop="shijian" label="时间" width="165" />
                        <el-table-column prop="yonghu" label="操作人" width="170" show-overflow-tooltip />
                        <el-table-column label="角色" width="110">
                            <template #default="{ row }">{{ quJueseMingcheng(row.juese) }}</template>
                        </el-table-column>
                        <el-table-column prop="dongzuo" label="操作" width="130" />
                        <el-table-column prop="duixiang" label="对象" min-width="180" show-overflow-tooltip />
                        <el-table-column label="结果" min-width="160">
                            <template #default="{ row }">
                                <span class="ct-pill" :class="String(row.jieguo).startsWith('失败') ? 'bad' : 'ok'">
                                    {{ row.jieguo }}
                                </span>
                            </template>
                        </el-table-column>
                    </el-table>
                </div>
            </div>

            <div class="ct-card">
                <div class="ct-card-head">
                    <span>活动流</span>
                    <span class="ct-card-sub">最近 40 条</span>
                </div>
                <div class="ct-card-body">
                    <HuoDongLiu :huodong="huodong" />
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.ct-shaixuan {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}

.ct-grid-zhu {
    grid-template-columns: 1fr;
}
</style>
