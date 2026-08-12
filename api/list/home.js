import { sendRequest } from '../request'


export function articleCarousel() {
    const json = {
        url: '/app/community/article/carousel',
        method: 'get'
    }
    return sendRequest(json)
}

export function getArticleDetail(id) {
    const json = {
        url: `/app/community/article/${id}`,
        method: 'get'
    }
    return sendRequest(json)
}

export function securityCheckin(data) {
    const json = {
        url: '/app/api/security-checkin',
        method: 'post',
        data: data
    }
    return sendRequest(json)
}

/**
 * 获取首页聚合数据
 */
export function homeSummary() {
    const json = {
        url: '/app/home/summary',
        method: 'get'
    }
    return sendRequest(json)
}

/**
 * 获取首页公告列表（最近 3 条置顶或最新公告）
 */
export function getHomeNotices() {
    const json = {
        url: '/app/announcement/top',
        method: 'get'
    }
    return sendRequest(json)
}

/**
 * 获取首页社区动态列表（最近 4 条）
 */
export function getHomeActivities() {
    const json = {
        url: '/app/community/article/page',
        method: 'get',
        data: { current: 1, size: 4 }
    }
    return sendRequest(json)
}
