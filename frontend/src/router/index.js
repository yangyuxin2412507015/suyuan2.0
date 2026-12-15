import { createRouter, createWebHistory } from 'vue-router';
import { quToken } from '../gongju/cunchu.js';

import DengLu from '../pages/DengLu.vue';
import ZongLan from '../pages/ZongLan.vue';
import JiedianJianKong from '../pages/JiedianJianKong.vue';
import LiuZhuanLuRu from '../pages/LiuZhuanLuRu.vue';
import SuyuanChaXun from '../pages/SuyuanChaXun.vue';
import PingZhengZhongXin from '../pages/PingZhengZhongXin.vue';
import ShenJiRiZhi from '../pages/ShenJiRiZhi.vue';
import ZhangHao from '../pages/ZhangHao.vue';

const luyouBiao = [
    { path: '/denglu', name: 'denglu', component: DengLu, meta: { gongkai: true, biaoti: '登录' } },
    { path: '/', redirect: '/zonglan' },
    { path: '/zonglan', name: 'zonglan', component: ZongLan, meta: { biaoti: '运行总览', tubiao: 'DataBoard' } },
    { path: '/jiankong', name: 'jiankong', component: JiedianJianKong, meta: { biaoti: '联盟链监控', tubiao: 'Monitor' } },
    { path: '/luru', name: 'luru', component: LiuZhuanLuRu, meta: { biaoti: '跨境流转与存证', tubiao: 'EditPen' } },
    { path: '/chaxun', name: 'chaxun', component: SuyuanChaXun, meta: { biaoti: '溯源查询与验真', tubiao: 'Search' } },
    { path: '/pingzheng', name: 'pingzheng', component: PingZhengZhongXin, meta: { biaoti: '凭证中心', tubiao: 'Medal' } },
    { path: '/shenji', name: 'shenji', component: ShenJiRiZhi, meta: { biaoti: '审计日志', tubiao: 'DocumentChecked' } },
    { path: '/zhanghao', name: 'zhanghao', component: ZhangHao, meta: { biaoti: '账号与设置', tubiao: 'User' } }
];

const router = createRouter({
    history: createWebHistory(),
    routes: luyouBiao
});

// 路由守卫：未登录只能访问登录页
router.beforeEach((to) => {
    const yiDenglu = Boolean(quToken());
    if (to.meta.gongkai) {
        return yiDenglu && to.path === '/denglu' ? { path: '/zonglan' } : true;
    }
    return yiDenglu ? true : { path: '/denglu' };
});

export default router;
export { luyouBiao };
