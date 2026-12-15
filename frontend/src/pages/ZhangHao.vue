<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { authApi } from '../api/auth.js';
import { quYonghu, baocunYonghu } from '../gongju/cunchu.js';
import { zhuti, qiehuanZhuti } from '../gongju/zhuti.js';

const yonghu = computed(() => quYonghu() || {});
const xiugaiZhong = ref(false);
const zhanghaoLiebiao = ref([]);

const biaodan = reactive({
    jiuMima: '',
    xinMima: '',
    querenMima: ''
});

async function jiazaiZhanghao() {
    try {
        const jieguo = await authApi.zhanghaoLiebiao();
        zhanghaoLiebiao.value = jieguo.shuju || [];
    } catch (err) {
        zhanghaoLiebiao.value = [];
    }
}

async function xiugaiMima() {
    if (!biaodan.jiuMima || !biaodan.xinMima) {
        ElMessage.warning('请填写原密码与新密码');
        return;
    }
    if (biaodan.xinMima.length < 6) {
        ElMessage.warning('新密码不少于 6 位');
        return;
    }
    if (biaodan.xinMima !== biaodan.querenMima) {
        ElMessage.warning('两次输入的新密码不一致');
        return;
    }
    xiugaiZhong.value = true;
    try {
        const jieguo = await authApi.xiugaiMima(biaodan.jiuMima, biaodan.xinMima);
        ElMessage.success(jieguo.xiaoxi);
        biaodan.jiuMima = '';
        biaodan.xinMima = '';
        biaodan.querenMima = '';
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        xiugaiZhong.value = false;
    }
}

async function shuaxinYonghu() {
    try {
        const jieguo = await authApi.wo();
        baocunYonghu(jieguo.yonghu);
        ElMessage.success('账号信息已刷新');
    } catch (err) {
        ElMessage.error(err.message);
    }
}

onMounted(jiazaiZhanghao);
</script>

<template>
    <div class="ct-page">
        <div class="ct-page-head">
            <div>
                <h2 class="ct-title">账号与设置</h2>
                <p class="ct-sub">当前登录身份、密码与界面偏好</p>
            </div>
        </div>

        <div class="ct-grid ct-grid-liang">
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>当前账号</span>
                    <el-button link type="primary" @click="shuaxinYonghu">刷新</el-button>
                </div>
                <div class="ct-card-body ct-zhanghao">
                    <div class="ct-zhanghao-touxiang">{{ (yonghu.xingming || '?').slice(0, 1) }}</div>
                    <div class="ct-zhanghao-xinxi">
                        <div class="ct-zhanghao-ming">{{ yonghu.xingming || '-' }}</div>
                        <div class="ct-dim">{{ yonghu.zhanghao || '-' }} · {{ yonghu.jueseMingcheng || '-' }}</div>
                        <div class="ct-zhanghao-quanxian">
                            <span class="ct-pill" :class="yonghu.keXie ? 'ok' : 'info'">
                                {{ yonghu.keXie ? '可写入（建档 / 上链 / 存证）' : '只读（查询与核验）' }}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="ct-card">
                <div class="ct-card-head">
                    <span>界面偏好</span>
                </div>
                <div class="ct-card-body ct-zhuti">
                    <div>
                        <div class="ct-zhuti-biaoti">主题</div>
                        <div class="ct-dim">深色控制台适合长时间盯盘，浅色适合投影汇报</div>
                    </div>
                    <el-switch
                        :model-value="zhuti === 'dark'"
                        active-text="深色"
                        inactive-text="浅色"
                        @change="qiehuanZhuti"
                    />
                </div>
            </div>
        </div>

        <div class="ct-grid ct-grid-liang">
            <div class="ct-card">
                <div class="ct-card-head">
                    <span>修改密码</span>
                    <span class="ct-card-sub">修改后下次登录生效</span>
                </div>
                <div class="ct-card-body">
                    <el-form :model="biaodan" label-width="92px">
                        <el-form-item label="原密码">
                            <el-input v-model="biaodan.jiuMima" type="password" show-password />
                        </el-form-item>
                        <el-form-item label="新密码">
                            <el-input v-model="biaodan.xinMima" type="password" show-password placeholder="不少于 6 位" />
                        </el-form-item>
                        <el-form-item label="确认新密码">
                            <el-input v-model="biaodan.querenMima" type="password" show-password />
                        </el-form-item>
                        <div class="ct-biaodan-jiaobiao">
                            <el-button type="primary" :loading="xiugaiZhong" @click="xiugaiMima">更新密码</el-button>
                        </div>
                    </el-form>
                </div>
            </div>

            <div class="ct-card">
                <div class="ct-card-head">
                    <span>系统账号</span>
                    <span class="ct-card-sub">小组成员密码为学号，角色演示账号密码为 123456，均以 scrypt 哈希保存</span>
                </div>
                <div class="ct-card-body">
                    <el-table :data="zhanghaoLiebiao" size="small" empty-text="暂无账号">
                        <el-table-column prop="zhanghao" label="账号" width="130" />
                        <el-table-column prop="xingming" label="姓名" width="90" />
                        <el-table-column prop="jueseMingcheng" label="角色" min-width="120" />
                        <el-table-column label="类型" width="90" align="center">
                            <template #default="{ row }">
                                <span class="ct-pill" :class="row.leixing === 'chengyuan' ? 'ok' : 'info'">
                                    {{ row.leixing === 'chengyuan' ? '小组成员' : '演示' }}
                                </span>
                            </template>
                        </el-table-column>
                        <el-table-column label="权限" width="90" align="center">
                            <template #default="{ row }">
                                <span class="ct-pill" :class="row.keXie ? 'ok' : 'info'">{{ row.keXie ? '可写' : '只读' }}</span>
                            </template>
                        </el-table-column>
                    </el-table>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.ct-grid-liang {
    grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 1100px) {
    .ct-grid-liang {
        grid-template-columns: 1fr;
    }
}

.ct-zhanghao {
    display: flex;
    align-items: center;
    gap: 16px;
}

.ct-zhanghao-touxiang {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: linear-gradient(135deg, #a78bfa, #3b82f6);
    color: #fff;
    font-size: 22px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
}

.ct-zhanghao-ming {
    font-size: 18px;
    font-weight: 650;
}

.ct-zhanghao-quanxian {
    margin-top: 8px;
}

.ct-zhuti {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
}

.ct-zhuti-biaoti {
    font-weight: 600;
    margin-bottom: 4px;
}

.ct-biaodan-jiaobiao {
    display: flex;
    justify-content: flex-end;
}
</style>
