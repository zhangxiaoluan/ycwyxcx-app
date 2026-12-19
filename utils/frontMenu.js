import { getMyMenus } from '@/api/list/menu'

const CACHE_KEY = 'frontMenus'
const CACHE_TIME_KEY = 'frontMenusTime'
const CACHE_TOKEN_KEY = 'frontMenusToken'
const CACHE_TTL = 10 * 60 * 1000 // 10分钟

/**
 * 清空前台菜单缓存（退出登录/切换账号时调用）
 */
export function clearFrontMenus() {
    uni.removeStorageSync(CACHE_KEY)
    uni.removeStorageSync(CACHE_TIME_KEY)
    uni.removeStorageSync(CACHE_TOKEN_KEY)
}

/**
 * 拉取并缓存当前用户的前台菜单（静默失败，不抛异常）
 * 未登录时不请求接口并清空缓存，避免 401 把游客强制踢到登录页
 */
export function refreshFrontMenus() {
    const token = uni.getStorageSync('token')
    if (!token) {
        clearFrontMenus()
        return Promise.resolve(null)
    }
    return getMyMenus()
        .then((list) => {
            if (Array.isArray(list)) {
                uni.setStorageSync(CACHE_KEY, JSON.stringify(list))
                uni.setStorageSync(CACHE_TIME_KEY, Date.now())
                uni.setStorageSync(CACHE_TOKEN_KEY, token)
            }
            return list
        })
        .catch(() => {
            // 接口失败不更新缓存（沿用旧缓存），首次失败则无缓存
            return null
        })
}

function getCachedMenus() {
    try {
        const time = uni.getStorageSync(CACHE_TIME_KEY)
        if (!time || Date.now() - Number(time) > CACHE_TTL) {
            return null
        }
        // 缓存与当前登录态绑定，切换账号后不沿用上一账号权限
        if (uni.getStorageSync(CACHE_TOKEN_KEY) !== uni.getStorageSync('token')) {
            return null
        }
        const raw = uni.getStorageSync(CACHE_KEY)
        return raw ? JSON.parse(raw) : null
    } catch (e) {
        return null
    }
}

/**
 * 当前用户是否有某页面的菜单权限
 * 规则：无缓存（未登录/未拉取/接口失败）= 放行（保底可用）
 */
export function hasMenu(url) {
    if (!url) return true
    const menus = getCachedMenus()
    if (!menus || !menus.length) {
        return true
    }
    return menus.some((m) => m && m.url === url)
}

/**
 * 取后台配置的菜单标题（入口文字跟随「前台菜单」的 title）
 * 未登录/未加载/无该菜单/标题为空时，返回页面写死的默认文案
 */
export function menuTitle(url, fallback) {
    if (!url) return fallback
    const menus = getCachedMenus()
    if (!menus || !menus.length) return fallback
    const hit = menus.find((m) => m && m.url === url)
    const title = hit && typeof hit.title === 'string' ? hit.title.trim() : ''
    return title || fallback
}

/**
 * 页面级权限拦截：无权限时提示并返回上一页
 * 在受限页面 onLoad 里调用
 */
export function guardPage(url) {
    if (!hasMenu(url)) {
        uni.showToast({ title: '暂无使用权限', icon: 'none' })
        setTimeout(() => {
            uni.navigateBack({ fail: () => uni.switchTab({ url: '/pages/index/index' }) })
        }, 600)
        return false
    }
    return true
}
