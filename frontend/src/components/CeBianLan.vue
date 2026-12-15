<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { luyouBiao } from '../router/index.js';
import { quYonghu, qingkongDenglu } from '../gongju/cunchu.js';

const route = useRoute();
const router = useRouter();

// 导航项：过滤掉登录页与重定向项
const daohangLiebiao = computed(() => luyouBiao.filter((xiang) => xiang.meta && xiang.meta.biaoti && !xiang.meta.gongkai));

const yonghu = computed(() => quYonghu() || {});

function tuichu() {
    qingkongDenglu();
    ElMessage.success('已退出登录');
    router.push('/denglu');
}
</script>

<template>
    <aside class="ct-cebianlan">
        <div class="ct-pinpai" @click="router.push('/zonglan')">
            <div class="ct-pinpai-hui">
                <img src="/sanya-xiaohui.png" alt="三亚学院校徽">
            </div>
            <div class="ct-pinpai-wenzi">
                <div class="ct-pinpai-zhuti">链溯 ChainTrace</div>
                <div class="ct-pinpai-fu">自贸港跨境溯源存证平台</div>
            </div>
        </div>

        <nav class="ct-daohang">
            <button
                v-for="xiang in daohangLiebiao"
                :key="xiang.path"
                type="button"
                class="ct-daohang-xiang"
                :class="{ 'is-active': route.path === xiang.path }"
                @click="router.push(xiang.path)"
            >
                <el-icon class="ct-daohang-tubiao"><component :is="xiang.meta.tubiao" /></el-icon>
                <span>{{ xiang.meta.biaoti }}</span>
            </button>
        </nav>

        <div class="ct-cebianlan-dibu">
            <div class="ct-yonghu">
                <div class="ct-yonghu-touxiang">{{ (yonghu.xingming || '?').slice(0, 1) }}</div>
                <div class="ct-yonghu-xinxi">
                    <div class="ct-yonghu-ming">{{ yonghu.xingming || '未登录' }}</div>
                    <div class="ct-yonghu-juese">{{ yonghu.jueseMingcheng || '-' }}</div>
                </div>
            </div>
            <el-button class="ct-tuichu" size="small" @click="tuichu">退出登录</el-button>
        </div>
    </aside>
</template>

<style scoped>
.ct-cebianlan {
    width: 244px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, rgba(18, 27, 48, 0.92), rgba(8, 13, 26, 0.92));
    border-right: 1px solid var(--ct-border);
    backdrop-filter: blur(18px);
}

html.light .ct-cebianlan {
    background: linear-gradient(180deg, #ffffff, #f3f6fc);
}

.ct-pinpai {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 20px 18px 18px;
    cursor: pointer;
    border-bottom: 1px solid var(--ct-border);
}

.ct-pinpai-hui {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: #fff;
    padding: 4px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
}

.ct-pinpai-hui img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
}

.ct-pinpai-zhuti {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.01em;
}

.ct-pinpai-fu {
    margin-top: 3px;
    font-size: 11.5px;
    color: var(--ct-text-3);
}

.ct-daohang {
    flex: 1;
    padding: 12px 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow-y: auto;
}

.ct-daohang-xiang {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    border: none;
    border-radius: 10px;
    background: transparent;
    color: var(--ct-text-2);
    font-size: 14px;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.16s ease, color 0.16s ease;
}

.ct-daohang-xiang:hover {
    background: color-mix(in srgb, var(--ct-accent) 12%, transparent);
    color: var(--ct-text);
}

.ct-daohang-xiang.is-active {
    background: linear-gradient(90deg, color-mix(in srgb, var(--ct-accent) 26%, transparent), transparent);
    color: var(--ct-text);
    font-weight: 600;
    box-shadow: inset 2px 0 0 var(--ct-accent);
}

.ct-daohang-tubiao {
    font-size: 17px;
}

.ct-cebianlan-dibu {
    padding: 14px 14px 16px;
    border-top: 1px solid var(--ct-border);
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.ct-yonghu {
    display: flex;
    align-items: center;
    gap: 10px;
}

.ct-yonghu-touxiang {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: linear-gradient(135deg, #a78bfa, #3b82f6);
    color: #fff;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
}

.ct-yonghu-ming {
    font-size: 13.5px;
    font-weight: 600;
}

.ct-yonghu-juese {
    font-size: 12px;
    color: var(--ct-text-3);
}

.ct-tuichu {
    width: 100%;
}
</style>
