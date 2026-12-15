<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { authApi } from '../api/auth.js';
import { baocunToken, baocunYonghu } from '../gongju/cunchu.js';
import { zhuti, qiehuanZhuti } from '../gongju/zhuti.js';

const router = useRouter();
const jiazaiZhong = ref(false);
const yanzhengKaiguan = ref(false);
const biaodan = reactive({
    zhanghao: '',
    mima: ''
});

// 演示账号：点击即可填入
const zhanghaoLiebiao = ref([]);

// 小组成员名单：先给静态兜底，接口返回后以接口为准
const chengyuanMingdan = ref(['孙和彤', '盖英杰', '王慧', '杨雨欣', '刘千赫', '徐浩然']);

// 学校与课程信息
const xuexiao = {
    mingcheng: '三亚学院',
    kecheng: '数字经济区块链课程设计',
    xiaohui: '/sanya-xiaohui.png'
};

// 平台能力说明
const nengli = [
    '三节点 P2P 联盟链，账本落盘可逐块校验',
    '每笔上链数据带 Ed25519 签名，可逐笔核验',
    '存证链区块哈希锚定进 Solidity 凭证合约'
];

// 按类型拆成两组：小组成员（密码为学号）与角色演示账号（密码 123456）
const chengyuanZhanghao = computed(() => zhanghaoLiebiao.value.filter((xiang) => xiang.leixing === 'chengyuan'));
const yanshiZhanghao = computed(() => zhanghaoLiebiao.value.filter((xiang) => xiang.leixing !== 'chengyuan'));

async function jiazaiYanshiZhanghao() {
    try {
        const jieguo = await authApi.zhanghaoLiebiao();
        zhanghaoLiebiao.value = jieguo.shuju || [];
        const chengyuan = chengyuanZhanghao.value.map((xiang) => xiang.xingming);
        if (chengyuan.length > 0) {
            chengyuanMingdan.value = chengyuan;
        }
    } catch (err) {
        zhanghaoLiebiao.value = [];
    }
}

// 角色演示账号：账号与密码一起填入
function tianchong(zhanghao) {
    biaodan.zhanghao = zhanghao.zhanghao;
    biaodan.mima = '123456';
}

// 小组成员账号：只填账号，密码需输入学号（学号不会下发到前端）
function tianchongChengyuan(zhanghao) {
    biaodan.zhanghao = zhanghao.zhanghao;
    biaodan.mima = '';
    ElMessage.info(`已填入账号「${zhanghao.xingming}」，密码请输入学号`);
}

async function denglu() {
    if (!biaodan.zhanghao.trim() || !biaodan.mima) {
        ElMessage.warning('请输入账号和密码');
        return;
    }
    jiazaiZhong.value = true;
    try {
        const jieguo = await authApi.denglu(biaodan.zhanghao.trim(), biaodan.mima);
        baocunToken(jieguo.token);
        baocunYonghu(jieguo.yonghu);
        ElMessage.success(`欢迎回来，${jieguo.yonghu.xingming}（${jieguo.yonghu.jueseMingcheng}）`);
        router.push('/zonglan');
    } catch (err) {
        ElMessage.error(err.message);
    } finally {
        jiazaiZhong.value = false;
    }
}

onMounted(jiazaiYanshiZhanghao);
</script>

<template>
    <div class="ct-denglu">
        <div class="ct-denglu-beijing"></div>

        <button type="button" class="ct-denglu-zhuti" @click="qiehuanZhuti">
            <el-icon><Sunny v-if="zhuti === 'dark'" /><Moon v-else /></el-icon>
        </button>

        <div class="ct-denglu-kuang">
            <!-- 左：品牌展示区 -->
            <section class="ct-denglu-zuo">
                <div class="ct-denglu-hui">
                    <img :src="xuexiao.xiaohui" :alt="`${xuexiao.mingcheng}校徽`">
                </div>

                <div>
                    <h1 class="ct-denglu-biaoti">链溯 ChainTrace</h1>
                    <p class="ct-denglu-fu">自贸港跨境电商溯源与存证平台</p>
                </div>

                <div class="ct-denglu-fenge"></div>

                <div class="ct-denglu-xuexiao">{{ xuexiao.mingcheng }} · {{ xuexiao.kecheng }}</div>

                <ul class="ct-denglu-nengli">
                    <li v-for="xiang in nengli" :key="xiang">
                        <span class="ct-denglu-dian"></span>{{ xiang }}
                    </li>
                </ul>

                <div class="ct-denglu-chengyuan">
                    <div class="ct-denglu-chengyuan-biaoti">课程设计小组成员</div>
                    <div class="ct-denglu-chengyuan-lie">
                        <span v-for="mingzi in chengyuanMingdan" :key="mingzi" class="ct-denglu-chengyuan-ming">
                            {{ mingzi }}
                        </span>
                    </div>
                </div>
            </section>

            <!-- 右：登录表单 -->
            <section class="ct-denglu-you">
                <div class="ct-denglu-ka">
                    <div class="ct-denglu-pinpai">
                        <div class="ct-denglu-ka-hui">
                            <img :src="xuexiao.xiaohui" :alt="`${xuexiao.mingcheng}校徽`">
                        </div>
                        <div>
                            <h2 class="ct-denglu-ka-biaoti">登录系统</h2>
                            <p class="ct-denglu-fu">自贸港跨境电商溯源与存证平台</p>
                        </div>
                    </div>

                    <el-form :model="biaodan" label-position="top" @submit.prevent="denglu">
                        <el-form-item label="账号">
                            <el-input v-model="biaodan.zhanghao" placeholder="小组成员请输入姓名" size="large" @keyup.enter="denglu">
                                <template #prefix><el-icon><User /></el-icon></template>
                            </el-input>
                        </el-form-item>
                        <el-form-item label="密码">
                            <el-input
                                v-model="biaodan.mima"
                                :type="yanzhengKaiguan ? 'text' : 'password'"
                                placeholder="小组成员请输入学号"
                                size="large"
                                @keyup.enter="denglu"
                            >
                                <template #prefix><el-icon><Lock /></el-icon></template>
                                <template #suffix>
                                    <el-icon class="ct-denglu-yanjing" @click="yanzhengKaiguan = !yanzhengKaiguan">
                                        <View v-if="!yanzhengKaiguan" /><Hide v-else />
                                    </el-icon>
                                </template>
                            </el-input>
                        </el-form-item>

                        <el-button type="primary" size="large" class="ct-denglu-anniu" :loading="jiazaiZhong" @click="denglu">
                            登录系统
                        </el-button>
                    </el-form>

                    <div v-if="chengyuanZhanghao.length > 0" class="ct-denglu-yanshi">
                        <div class="ct-denglu-yanshi-biaoti">小组成员账号（密码为学号）</div>
                        <div class="ct-denglu-yanshi-lie">
                            <button
                                v-for="zhanghao in chengyuanZhanghao"
                                :key="zhanghao.zhanghao"
                                type="button"
                                class="ct-denglu-zhanghao"
                                :class="{ 'is-active': biaodan.zhanghao === zhanghao.zhanghao }"
                                @click="tianchongChengyuan(zhanghao)"
                            >
                                <span class="ct-denglu-zhanghao-ming">{{ zhanghao.xingming }}</span>
                                <span class="ct-denglu-zhanghao-hao">{{ zhanghao.jueseMingcheng }}</span>
                            </button>
                        </div>
                    </div>

                    <div v-if="yanshiZhanghao.length > 0" class="ct-denglu-yanshi">
                        <div class="ct-denglu-yanshi-biaoti">角色演示账号（点击填入，默认密码 123456）</div>
                        <div class="ct-denglu-yanshi-lie">
                            <button
                                v-for="zhanghao in yanshiZhanghao"
                                :key="zhanghao.zhanghao"
                                type="button"
                                class="ct-denglu-zhanghao"
                                :class="{ 'is-active': biaodan.zhanghao === zhanghao.zhanghao }"
                                @click="tianchong(zhanghao)"
                            >
                                <span class="ct-denglu-zhanghao-ming">{{ zhanghao.jueseMingcheng }}</span>
                                <span class="ct-denglu-zhanghao-hao ct-mono">{{ zhanghao.zhanghao }}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    </div>
</template>

<style scoped>
.ct-denglu {
    position: relative;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    overflow: hidden;
}

.ct-denglu-beijing {
    position: absolute;
    inset: 0;
    background:
        radial-gradient(600px 400px at 20% 20%, rgba(59, 130, 246, 0.25), transparent 60%),
        radial-gradient(500px 380px at 80% 75%, rgba(34, 211, 238, 0.2), transparent 60%);
    pointer-events: none;
}

.ct-denglu-zhuti {
    position: absolute;
    top: 20px;
    right: 22px;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    border: 1px solid var(--ct-border);
    background: var(--ct-panel);
    color: var(--ct-text-2);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    z-index: 2;
}

/* ---------- 两栏外框 ---------- */

.ct-denglu-kuang {
    position: relative;
    width: 100%;
    max-width: 1080px;
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    border-radius: 20px;
    border: 1px solid var(--ct-border);
    overflow: hidden;
    box-shadow: var(--ct-shadow);
}

/* ---------- 左：品牌展示区 ---------- */

.ct-denglu-zuo {
    position: relative;
    padding: 46px 44px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 18px;
    background:
        radial-gradient(520px 360px at 18% 12%, rgba(59, 130, 246, 0.26), transparent 62%),
        radial-gradient(460px 340px at 88% 92%, rgba(34, 211, 238, 0.18), transparent 60%),
        linear-gradient(180deg, rgba(18, 27, 48, 0.95), rgba(8, 13, 26, 0.95));
    border-right: 1px solid var(--ct-border);
}

html.light .ct-denglu-zuo {
    background:
        radial-gradient(520px 360px at 18% 12%, rgba(37, 99, 235, 0.12), transparent 62%),
        radial-gradient(460px 340px at 88% 92%, rgba(8, 145, 178, 0.1), transparent 60%),
        linear-gradient(180deg, #ffffff, #eef3fb);
}

.ct-denglu-hui {
    width: 132px;
    padding: 8px;
    border-radius: 14px;
    background: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
}

.ct-denglu-hui img {
    height: 118px;
    width: auto;
    display: block;
}

.ct-denglu-biaoti {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.01em;
}

.ct-denglu-ka-biaoti {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
}

.ct-denglu-fu {
    margin: 6px 0 0;
    font-size: 13.5px;
    color: var(--ct-text-2);
}

.ct-denglu-fenge {
    height: 1px;
    max-width: 320px;
    background: var(--ct-border);
}

.ct-denglu-xuexiao {
    font-size: 12.5px;
    color: var(--ct-text-3);
    letter-spacing: 0.02em;
}

.ct-denglu-nengli {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 9px;
}

.ct-denglu-nengli li {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 13px;
    color: var(--ct-text-2);
}

.ct-denglu-dian {
    width: 7px;
    height: 7px;
    border-radius: 2px;
    background: var(--ct-accent-2);
    flex: none;
}

.ct-denglu-chengyuan {
    margin-top: 4px;
}

.ct-denglu-chengyuan-biaoti {
    font-size: 12px;
    color: var(--ct-text-3);
    margin-bottom: 9px;
}

.ct-denglu-chengyuan-lie {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
}

.ct-denglu-chengyuan-ming {
    padding: 4px 11px;
    border-radius: 999px;
    border: 1px solid var(--ct-border-strong);
    font-size: 12.5px;
    color: var(--ct-text-2);
    background: rgba(148, 163, 184, 0.06);
}

/* ---------- 右：登录表单 ---------- */

.ct-denglu-you {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 34px 30px;
    background: var(--ct-bg);
}

.ct-denglu-ka {
    width: 100%;
    max-width: 390px;
    padding: 28px 28px 24px;
    border-radius: 18px;
    border: 1px solid var(--ct-border);
    background: linear-gradient(180deg, var(--ct-panel), var(--ct-panel-2));
}

.ct-denglu-pinpai {
    display: flex;
    align-items: center;
    gap: 13px;
    margin-bottom: 22px;
}

.ct-denglu-ka-hui {
    width: 42px;
    height: 42px;
    border-radius: 13px;
    background: #fff;
    padding: 4px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
}

.ct-denglu-ka-hui img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
}

.ct-denglu-yanjing {
    cursor: pointer;
}

.ct-denglu-anniu {
    width: 100%;
    margin-top: 6px;
}

.ct-denglu-yanshi {
    margin-top: 18px;
    padding-top: 15px;
    border-top: 1px dashed var(--ct-border-strong);
}

.ct-denglu-yanshi-biaoti {
    font-size: 12px;
    color: var(--ct-text-3);
    margin-bottom: 10px;
}

.ct-denglu-yanshi-lie {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
}

.ct-denglu-zhanghao {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--ct-border);
    background: transparent;
    color: var(--ct-text);
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;
}

.ct-denglu-zhanghao:hover,
.ct-denglu-zhanghao.is-active {
    border-color: var(--ct-accent);
    background: color-mix(in srgb, var(--ct-accent) 12%, transparent);
}

.ct-denglu-zhanghao-ming {
    font-size: 13px;
    font-weight: 600;
}

.ct-denglu-zhanghao-hao {
    font-size: 11px;
    color: var(--ct-text-3);
}

/* ---------- 窄屏：退化为单栏 ---------- */

@media (max-width: 940px) {
    .ct-denglu-kuang {
        grid-template-columns: 1fr;
    }

    .ct-denglu-zuo {
        border-right: none;
        border-bottom: 1px solid var(--ct-border);
        padding: 32px 28px;
        align-items: flex-start;
    }

    .ct-denglu-hui img {
        height: 92px;
    }
}
</style>
