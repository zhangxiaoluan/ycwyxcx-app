import { sendRequest } from '../request'

// 进行中的问卷（首页卡片用）
export function getActiveSurveys() {
    const json = {
        url: '/app/survey/active',
        method: 'get'
    }
    return sendRequest(json)
}

// 问卷详情（含题目，带是否已填写）
export function getSurveyDetail(id) {
    const json = {
        url: '/app/survey/' + id,
        method: 'get'
    }
    return sendRequest(json)
}

// 提交答卷
export function submitSurvey(id, answers) {
    const json = {
        url: '/app/survey/' + id + '/submit',
        method: 'post',
        data: { answers }
    }
    return sendRequest(json)
}
