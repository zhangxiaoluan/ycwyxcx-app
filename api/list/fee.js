import { sendRequest } from '../request'

// 查询我的待缴账单（不传 communityId 则返回全部已绑定房屋的待缴账单）
export function getMyPendingBills(communityId) {
    const data = {}
    if (communityId !== undefined && communityId !== null && communityId !== '') {
        data.communityId = communityId
    }
    return sendRequest({
        url: '/app/fee/bill/pending',
        method: 'get',
        data
    })
}

// 发起账单微信支付，返回 { orderNo, timeStamp, nonceStr, package, signType, paySign }
export function createBillPayment(billId) {
    return sendRequest({
        url: '/app/fee/bill/pay',
        method: 'post',
        data: { billId }
    })
}

// 主动同步支付结果（支付完成后调用，兜底回调延迟）
export function syncBillPayment(orderNo) {
    return sendRequest({
        url: '/app/fee/bill/sync',
        method: 'post',
        data: { orderNo }
    })
}
