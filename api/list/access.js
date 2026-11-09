import { sendRequest } from '../request'

// 我的门禁列表（按楼栋分组）
export function myDoors() {
    const json = {
        url: '/app/access/door/my-doors',
        method: 'get'
    }
    return sendRequest(json)
}

// 远程开门（瞬时解锁，数秒后自动回锁）
export function openDoor(doorId) {
    const json = {
        url: '/app/access/door/' + doorId + '/open',
        method: 'post'
    }
    return sendRequest(json)
}

// 当前用户是否物业人员（物业可查看并操作全部门禁）
export function isPropertyUser() {
    const json = {
        url: '/app/access/door/is-property',
        method: 'get'
    }
    return sendRequest(json)
}

// 物业控制门禁：open-开门 close-关门 always_open-常开 resume-恢复
export function controlDoor(doorId, action) {
    const json = {
        url: '/app/access/door/' + doorId + '/control?action=' + action,
        method: 'post'
    }
    return sendRequest(json)
}
