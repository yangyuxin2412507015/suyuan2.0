<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { zhuti, qiehuanZhuti } from '../gongju/zhuti.js';
import { quYonghu, qingkongDenglu } from '../gongju/cunchu.js';

defineProps({
    sseLianjie: {
        type: Boolean,
        default: false
    }
});

const emit = defineEmits(['dakai-mingling']);
const route = useRoute();
const router = useRouter();

const biaoti = computed(() => route.meta.biaoti || '');
const yonghu = computed(() => quYonghu() || {});

function tuichu() {
    qingkongDenglu();
    router.push('/denglu');
}
</script>

<template>
    <header class="ct-dingbu ct-no-print">
        <div class="ct-dingbu-zuo">
            <h1 class="ct-dingbu-biaoti">{{ biaoti }}</h1>
        </div>

        <div class="ct-dingbu-you">
            <button type="button" class="ct-sousuo" @click="emit('dakai-mingling')">
                <el-icon><Search /></el-icon>
                <span>搜索页面 / 批次</span>
                <kbd>Ctrl K</kbd>
            </button>

            <span class="ct-pill" :class="sseLianjie ? 'ok' : 'warn'" :title="sseLianjie ? '实时事件流已连接' : '实时事件流未连接'">
                <i class="ct-pill-dot" :class="{ 'ct-maichong': sseLianjie }"></i>
                {{ sseLianjie ? '实时' : '离线' }}
            </span>

            <el-tooltip :content="zhuti === 'dark' ? '切换到浅色' : '切换到深色'" placement="bottom">
                <button type="button" class="ct-tubiao-anniu" @click="qiehuanZhuti">
                    <el-icon><Sunny v-if="zhuti === 'dark'" /><Moon v-else /></el-icon>
                </button>
            </el-tooltip>

            <el-dropdown trigger="click">
                <button type="button" class="ct-touxiang-anniu">
                    <span class="ct-touxiang">{{ (yonghu.xingming || '?').slice(0, 1) }}</span>
                </button>
                <template #dropdown>
                    <el-dropdown-menu>
                        <el-dropdown-item @click="router.push('/zhanghao')">账号与设置</el-dropdown-item>
                        <el-dropdown-item divided @click="tuichu">退出登录</el-dropdown-item>
                    </el-dropdown-menu>
                </template>
            </el-dropdown>
        </div>
    </header>
</template>

<style scoped>
.ct-dingbu {
    height: 60px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 0 24px;
    border-bottom: 1px solid var(--ct-border);
    background: color-mix(in srgb, var(--ct-panel) 72%, transparent);
    backdrop-filter: blur(14px);
}

.ct-dingbu-biaoti {
    margin: 0;
    font-size: 17px;
    font-weight: 650;
}

.ct-dingbu-you {
    display: flex;
    align-items: center;
    gap: 12px;
}

.ct-sousuo {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 12px;
    border-radius: 10px;
    border: 1px solid var(--ct-border);
    background: color-mix(in srgb, var(--ct-panel-2) 80%, transparent);
    color: var(--ct-text-2);
    font-size: 13px;
    font-family: inherit;
    cursor: pointer;
    transition: border-color 0.16s ease, color 0.16s ease;
}

.ct-sousuo:hover {
    border-color: var(--ct-border-strong);
    color: var(--ct-text);
}

.ct-sousuo kbd {
    padding: 1px 6px;
    border-radius: 6px;
    border: 1px solid var(--ct-border);
    font-family: var(--ct-mono);
    font-size: 11px;
    color: var(--ct-text-3);
}

.ct-tubiao-anniu,
.ct-touxiang-anniu {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    border: 1px solid var(--ct-border);
    background: color-mix(in srgb, var(--ct-panel-2) 80%, transparent);
    color: var(--ct-text-2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: border-color 0.16s ease, color 0.16s ease;
}

.ct-tubiao-anniu:hover,
.ct-touxiang-anniu:hover {
    border-color: var(--ct-border-strong);
    color: var(--ct-text);
}

.ct-touxiang {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: linear-gradient(135deg, #a78bfa, #3b82f6);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
}
</style>
