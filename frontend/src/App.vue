<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import CeBianLan from './components/CeBianLan.vue';
import DingBu from './components/DingBu.vue';
import MingLingMianBan from './components/MingLingMianBan.vue';
import { dingyueShijian } from './api/http.js';
import { quToken } from './gongju/cunchu.js';

const route = useRoute();
const mingLingKaiQi = ref(false);
const sseLianjie = ref(false);
let shijianLaiyuan = null;

// 登录页不显示布局
const shiDengLuYe = computed(() => route.path === '/denglu');

// 调试开关：地址带 ?nosse=1 时不订阅事件流（无头截图等场景用）
const jinZhiSSE = new URLSearchParams(location.search).has('nosse');

/**
 * 订阅后端事件流：链上出块、业务写入都会实时推过来
 * 只在已登录且不在登录页时订阅，避免无令牌时反复 401 重试
 */
function kaiQiSSE() {
    if (shijianLaiyuan || jinZhiSSE || !quToken()) {
        return;
    }
    shijianLaiyuan = dingyueShijian(() => {
        sseLianjie.value = true;
    });
    if (!shijianLaiyuan) {
        return;
    }
    shijianLaiyuan.onopen = () => {
        sseLianjie.value = true;
    };
    shijianLaiyuan.onerror = () => {
        sseLianjie.value = false;
    };
}

function guanBiSSE() {
    if (shijianLaiyuan) {
        shijianLaiyuan.close();
        shijianLaiyuan = null;
    }
    sseLianjie.value = false;
}

function chuliJianPan(shijian) {
    if ((shijian.ctrlKey || shijian.metaKey) && shijian.key.toLowerCase() === 'k') {
        shijian.preventDefault();
        mingLingKaiQi.value = !mingLingKaiQi.value;
    }
}

onMounted(() => {
    window.addEventListener('keydown', chuliJianPan);
    kaiQiSSE();
});

// 登录成功跳转到业务页后补订阅；退出回到登录页时断开
watch(shiDengLuYe, (shiDengLu) => {
    if (shiDengLu) {
        guanBiSSE();
    } else {
        kaiQiSSE();
    }
});

onUnmounted(() => {
    window.removeEventListener('keydown', chuliJianPan);
    guanBiSSE();
});
</script>

<template>
    <router-view v-if="shiDengLuYe" />

    <div v-else class="ct-zhengti">
        <CeBianLan />

        <div class="ct-neirong">
            <DingBu
                :sse-lianjie="sseLianjie"
                @dakai-mingling="mingLingKaiQi = true"
            />
            <main class="ct-zhuti">
                <router-view v-slot="{ Component, route: dangqianLuyou }">
                    <transition name="ct-fade" mode="out-in">
                        <component :is="Component" :key="dangqianLuyou.path" />
                    </transition>
                </router-view>
            </main>
        </div>

        <MingLingMianBan v-model="mingLingKaiQi" />
    </div>
</template>

<style scoped>
.ct-zhengti {
    display: flex;
    height: 100vh;
    overflow: hidden;
}

.ct-neirong {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
}

.ct-zhuti {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 20px 24px 28px;
}
</style>
