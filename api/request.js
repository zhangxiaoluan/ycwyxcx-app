import {setObjToUrlParams} from "@/utils";

// #ifdef H5 | WEB
const BASE_URL = ''
const TX_BASE_URL = ''
// #endif

// #ifdef MP-WEIXIN
// 本地环境：http://localhost:18802
//const BASE_URL = 'http://localhost:18802'
const BASE_URL = 'https://app.dszhwy.cn'
const TX_BASE_URL = 'https://apis.map.qq.com'
// #endif


/**
 * 401 统一处理：只清理失效登录态，不做任何自动跳转。
 *
 * 原因：自动跳登录页会在「游客点暂不登录」或后台请求返回 401 时把用户强制弹回登录页，
 * 属于微信审核明确禁止的「强制登录 / 反复弹窗」。登录引导统一由用户主动操作触发
 * （点"我的"、进入需登录的功能页等）。
 */
let authExpiredNotified = false

const handleUnauthorized = (message) => {
    try {
        // 游客本身就没有 token，无需清理也无需提示
        if (!uni.getStorageSync('token')) {
            return
        }
        uni.removeStorageSync('token')
        uni.removeStorageSync('wyToken')
        uni.removeStorageSync('wyUserInfo')
        // 前端菜单缓存与登录态绑定，一并清掉避免串权限
        uni.removeStorageSync('frontMenus')
        uni.removeStorageSync('frontMenusTime')
        uni.removeStorageSync('frontMenusToken')
    } catch (e) {
        // 清理失败不影响业务流程
    }
    if (!authExpiredNotified) {
        authExpiredNotified = true
        uni.showToast({title: message || '登录已失效，请重新登录', icon: 'none'})
        setTimeout(() => { authExpiredNotified = false }, 3000)
    }
}

export const sendRequest = (target, config) => {
    let token = uni.getStorageSync('token')
    if (!target.url) throw new Error('url地址不能为空')
    let result = null
    let method = target.method.toUpperCase()
    switch (method) {
        case 'POST':
        case 'GET':
        case 'PUT':
            result = target.data
            break
        case 'DELETE':
            // 调用方可能已把 id 拼在 url 里（未传 data），此时不能追加 /undefined
            if (target.data !== undefined && target.data !== null && target.data !== '') {
                target.url = target.url + '/' + target.data
            }
            break
    }
    return new Promise((resolve, reject) => {
        let json = {
            url: BASE_URL + target.url,
            data: result,
            method: method,
			header: {
                // #ifdef MP-WEIXIN
                Cookie: `satoken=${token}`,
                satoken: token
                // #endif
			},
            ...config
        }
        return uni.request({
            ...json,
			withCredentials: true,
			enableCookie: true,
            success: function (res) {
                if (res.statusCode === 500) {
                    uni.showToast({title: res.data || '服务器响应超时', icon: 'none'})
                    setTimeout(function () {
                        uni.reLaunch({url: '/pages/err-page/home/home'})
                    }, 500)
                }
                let data = res.data
                let code = Number(data.code)
                let result = data.result || {}

                switch (code) {
                    case 500:
                        uni.showToast({icon: 'none', title: data.message || '系统错误'})
                        reject(data)
                        break
                    case 200:
                        resolve(result)
                        break
                    case 401:
                        // 不自动跳登录页：只清失效登录态，登录引导由用户主动操作触发
                        handleUnauthorized(data.message)
                        reject(data)
                        break
                    default:
                        reject(data)
                }
            },
            fail(err) {
                uni.showToast({
                    title: '网络请求失败，请检查网络后重试',
                    icon: 'none'
                })
                reject(err)
            }
        })
    })
}

// 微信接口请求
export const wxSendRequest = (target, config) => {
    if (!target.url) throw new Error('url地址不能为空')
    let result = null
    let method = target.method.toUpperCase()
    switch (method) {
        case 'POST':
        case 'GET':
        case 'PUT':
            result = target.data
            break
        case 'DELETE':
            // 调用方可能已把 id 拼在 url 里（未传 data），此时不能追加 /undefined
            if (target.data !== undefined && target.data !== null && target.data !== '') {
                target.url = target.url + '/' + target.data
            }
            break
    }
    return new Promise((resolve, reject) => {
        let json = {
            url: target.url,
            data: result,
            method: method,
            ...config
        }
        return uni.request({
            ...json,
            success: function (res) {
                let data = res.data
                resolve(data)
            },
            fail(err) {
                uni.showToast({title: '网络请求失败，请检查网络后重试', icon: 'none'})
                reject(err)
            }
        })
    })
}

// 上传图片
export const sendUpload = async (url, filePath, file) => {
    let token = uni.getStorageSync('token')
    return new Promise((resolve, reject) => {
        uni.uploadFile({
            url: BASE_URL + url,
            filePath: filePath,
            file: file,
            name: 'file',
            header: {
                // #ifdef MP-WEIXIN
                Cookie: `satoken=${token}`,
                satoken: token
                // #endif
            },
            success: res => {
                let data = JSON.parse(res.data)
                resolve(data)
            },
            fail(err) {
                console.log('err', err)
                reject(err)
            },
        })
    })
}

// 上传图片(多个)
export const sendUploads = async (url, fileList) => {
    return new Promise((resolve, reject) => {
        uni.uploadFile({
            url: BASE_URL + url,
            files: fileList,
            success: res => {
                let data = JSON.parse(res.data)
                resolve(data)
            },
            fail(err) {
                console.log('err', err)
                reject(err)
            },
        })
    })
}


// 腾讯地图接口请求
export const txSendRequest = (target, config) => {
    if (!target.url) throw new Error('url地址不能为空')
    let key = 'B3HBZ-DBPWU-YSZVK-GSVGQ-UQIWO-V6FE7'
    let result = null
    let method = target.method.toUpperCase()
    switch (method) {
        case 'POST':
        case 'PUT':
            result = target.data
            break
        case 'GET':
            target.url = setObjToUrlParams(target.url, { key, ...target.data })
            break
    }
    return new Promise((resolve, reject) => {
        let json = {
            url: TX_BASE_URL + target.url,
            data: result,
            method: method,
            ...config
        }
        return uni.request({
            ...json,
            success: function (res) {
                let data = res.data || {}
                let status = Number(data.status)
                if (status === 0) {
                    resolve(data.result)
                }else {
                    uni.showToast({title: data.message, icon: 'none'})
                    resolve(data)
                }
            },
            fail(err) {
                uni.showToast({title: '网络请求失败，请检查网络后重试', icon: 'none'})
                reject(err.errMsg)
            }
        })
    })
}

