import { sendRequest } from '../request'

// 获取当前登录用户的前台菜单（按角色过滤，后端判定）
export function getMyMenus() {
    const json = {
        url: '/app/front-menu/my',
        method: 'get'
    }
    return sendRequest(json)
}
