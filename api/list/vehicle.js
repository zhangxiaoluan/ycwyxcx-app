import { sendRequest } from '../request'

// 登记页小区信息（扫码参数）
export function vehicleCommunityInfo(communityId) {
    const json = {
        url: '/app/vehicle/community-info',
        method: 'get',
        data: { communityId }
    }
    return sendRequest(json)
}

// 临时车辆登记
export function vehicleRegister(params) {
    const json = {
        url: '/app/vehicle/register',
        method: 'post',
        data: params
    }
    return sendRequest(json)
}

// 保安端：小区下拉
export function vehicleCommunities() {
    const json = {
        url: '/app/vehicle/communities',
        method: 'get'
    }
    return sendRequest(json)
}

// 保安端：登记记录查询
export function vehicleList(params) {
    const json = {
        url: '/app/vehicle/list',
        method: 'get',
        data: params
    }
    return sendRequest(json)
}

// 登记页：闸口最近识别车牌（预填）
export function vehicleLatestPlate(communityId) {
    const json = {
        url: '/app/vehicle/latest-plate',
        method: 'get',
        data: { communityId }
    }
    return sendRequest(json)
}
