import { sendRequest } from '../request'

// 获取家庭成员列表
export function getFamilyMemberList() {
    const json = {
        url: '/app/property/family-member/list',
        method: 'get'
    }
    return sendRequest(json)
}

// 新增家庭成员
export function addFamilyMember(data) {
    const json = {
        url: '/app/property/family-member',
        method: 'post',
        data: data
    }
    return sendRequest(json)
}

// 更新家庭成员
export function updateFamilyMember(id, data) {
    const json = {
        url: '/app/property/family-member/' + id,
        method: 'put',
        data: data
    }
    return sendRequest(json)
}

// 删除家庭成员
export function deleteFamilyMember(id) {
    const json = {
        url: '/app/property/family-member/' + id,
        method: 'delete'
    }
    return sendRequest(json)
}
