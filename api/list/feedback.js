import { sendRequest } from '../request'

// 提交意见反馈
export function submitFeedback(data) {
    const json = {
        url: '/app/feedback',
        method: 'post',
        data: data
    }
    return sendRequest(json)
}

// 我的反馈列表
export function getMyFeedbacks(page = 1, size = 20) {
    const json = {
        url: '/app/feedback/my',
        method: 'get',
        data: { page, size }
    }
    return sendRequest(json)
}

// 获取业务配置（热线等）
export function getAppConfig(keys) {
    const json = {
        url: '/app/property/config',
        method: 'get',
        data: { keys }
    }
    return sendRequest(json)
}
