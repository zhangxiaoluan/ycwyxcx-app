<template>
	<view class="page">
		<view class="login-card" v-if="!isLoggedIn">
			<u-icon name="lock" size="48" color="#3b5598"></u-icon>
			<text class="login-title">登录后查看物业账单</text>
			<text class="login-desc">请使用绑定房屋时的微信账号登录，即可在线缴纳物业费、停车费等费用</text>
			<button class="login-btn" @click="goLogin">微信一键登录</button>
		</view>

		<template v-else>
			<view class="summary-card">
				<view class="summary-left">
					<text class="summary-label">待缴费用合计</text>
					<view class="summary-amount">
						<text class="currency">¥</text>
						<text class="num">{{ totalAmount }}</text>
					</view>
				</view>
				<view class="summary-right">
					<text class="count">{{ bills.length }} 笔待缴</text>
					<view class="refresh-btn" @click="loadBills">
						<u-icon name="reload" size="14" color="#3b5598"></u-icon>
						<text class="refresh-text">刷新</text>
					</view>
				</view>
			</view>

			<view v-if="loading && !bills.length" class="empty-box">
				<u-loading-icon mode="circle" color="#3b5598" size="30"></u-loading-icon>
				<text class="empty-text">账单加载中...</text>
			</view>

			<view v-else-if="!bills.length" class="empty-box">
				<u-icon name="checkmark-circle" size="64" color="#52c41a"></u-icon>
				<text class="empty-title">{{ emptyTip || '暂无待缴费用' }}</text>
				<text class="empty-sub">已缴费用会自动同步到物业缴费台账</text>
			</view>

			<view v-for="bill in bills" :key="bill.id" class="bill-card">
				<view class="bill-header">
					<view class="fee-tag">{{ bill.feeType }}</view>
					<text class="room-text">房号：{{ bill.roomNumber }}</text>
				</view>
				<view class="bill-body">
					<view class="info-row" v-if="bill.startMonth || bill.endMonth">
						<text class="info-label">费用周期</text>
						<text class="info-value">{{ monthRange(bill) }}</text>
					</view>
					<view class="info-row" v-if="bill.ownerName">
						<text class="info-label">业主姓名</text>
						<text class="info-value">{{ bill.ownerName }}</text>
					</view>
					<view class="info-row" v-if="bill.remark">
						<text class="info-label">备注</text>
						<text class="info-value">{{ bill.remark }}</text>
					</view>
				</view>
				<view class="bill-footer">
					<view class="amount-box">
						<text class="amount-symbol">¥</text>
						<text class="amount-num">{{ formatMoney(bill.amount) }}</text>
					</view>
					<button class="pay-btn" :disabled="paying" @click="onPay(bill)">
						{{ payingOrderNo === bill.id ? '支付中...' : '去缴费' }}
					</button>
				</view>
			</view>
		</template>
	</view>
</template>

<script>
	import { getMyPendingBills, createBillPayment, syncBillPayment } from '@/api/list/fee.js'

	export default {
		data() {
			return {
				isLoggedIn: false,
				loading: false,
				bills: [],
				emptyTip: '',
				paying: false,
				payingOrderNo: ''
			}
		},
		computed: {
			totalAmount() {
				let sum = 0
				this.bills.forEach((b) => { sum += Number(b.amount || 0) })
				return sum.toFixed(2)
			}
		},
		onShow() {
			this.isLoggedIn = !!uni.getStorageSync('token')
			if (this.isLoggedIn) {
				this.loadBills()
			}
		},
		methods: {
			goLogin() {
				uni.navigateTo({ url: '/pages/login/login' })
			},
			loadBills() {
				if (this.loading) return
				this.loading = true
				getMyPendingBills().then((res) => {
					this.bills = (res && Array.isArray(res.list)) ? res.list : []
					this.emptyTip = (res && res.emptyTip) || ''
				}).catch(() => {
					// request.js 已提示错误信息
				}).finally(() => {
					this.loading = false
				})
			},
			onPay(bill) {
				if (this.paying) return
				const amount = this.formatMoney(bill.amount)
				uni.showModal({
					title: '确认缴费',
					content: `房号：${bill.roomNumber}\n费用：${bill.feeType}\n金额：¥${amount}`,
					confirmText: '立即支付',
					confirmColor: '#3b5598',
					success: (r) => {
						if (r.confirm) {
							this.doPay(bill)
						}
					}
				})
			},
			doPay(bill) {
				this.paying = true
				this.payingOrderNo = bill.id
				createBillPayment(bill.id).then((params) => {
					if (!params || !params.timeStamp) {
						uni.showToast({ title: '下单失败，请稍后重试', icon: 'none' })
						return
					}
					uni.requestPayment({
						provider: 'wxpay',
						timeStamp: String(params.timeStamp),
						nonceStr: params.nonceStr,
						package: params['package'],
						signType: params.signType || 'RSA',
						paySign: params.paySign,
						success: () => {
							this.confirmPaid(params.orderNo)
						},
						fail: (err) => {
							const msg = (err && err.errMsg) || ''
							if (msg.indexOf('cancel') >= 0) {
								uni.showToast({ title: '已取消支付', icon: 'none' })
							} else {
								uni.showToast({ title: '支付未完成，如已扣款将自动入账', icon: 'none' })
								this.syncQuietly(params.orderNo)
							}
							setTimeout(() => { this.loadBills() }, 1200)
						}
					})
				}).catch(() => {
					// request.js 已弹出后端业务提示
				}).finally(() => {
					this.paying = false
					this.payingOrderNo = ''
				})
			},
			confirmPaid(orderNo) {
				uni.showLoading({ title: '确认支付结果...', mask: true })
				syncBillPayment(orderNo).then((res) => {
					if (res && res.paid) {
						uni.showToast({ title: '缴费成功', icon: 'success' })
					} else {
						uni.showToast({ title: '支付结果同步中，请稍后刷新', icon: 'none' })
					}
					setTimeout(() => { this.loadBills() }, 1000)
				}).catch(() => {
					uni.showToast({ title: '结果确认延迟，请稍后刷新', icon: 'none' })
					setTimeout(() => { this.loadBills() }, 1000)
				}).finally(() => {
					uni.hideLoading()
				})
			},
			syncQuietly(orderNo) {
				if (!orderNo) return
				syncBillPayment(orderNo).then(() => {}).catch(() => {})
			},
			formatMoney(v) {
				return Number(v || 0).toFixed(2)
			},
			monthRange(bill) {
				if (bill.startMonth && bill.endMonth) {
					return bill.startMonth === bill.endMonth ? bill.startMonth : `${bill.startMonth} 至 ${bill.endMonth}`
				}
				return bill.startMonth || bill.endMonth
			}
		}
	}
</script>

<style lang="scss" scoped>
	.page {
		min-height: 100vh;
		background: #f5f6fa;
		padding: 24rpx 24rpx 48rpx;
		box-sizing: border-box;
	}

	.login-card {
		background: #fff;
		border-radius: 20rpx;
		padding: 80rpx 48rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-top: 40rpx;
	}

	.login-title {
		font-size: 34rpx;
		font-weight: 600;
		color: #222;
		margin-top: 28rpx;
	}

	.login-desc {
		font-size: 26rpx;
		color: #888;
		text-align: center;
		line-height: 1.6;
		margin-top: 16rpx;
	}

	.login-btn {
		margin-top: 44rpx;
		width: 420rpx;
		height: 88rpx;
		line-height: 88rpx;
		background: #07c160;
		color: #fff;
		border-radius: 44rpx;
		font-size: 30rpx;
	}

	.summary-card {
		background: linear-gradient(135deg, #3b5598, #5b7cd6);
		border-radius: 20rpx;
		padding: 36rpx 32rpx;
		color: #fff;
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.summary-label {
		font-size: 26rpx;
		opacity: 0.85;
	}

	.summary-amount {
		margin-top: 12rpx;
		display: flex;
		align-items: baseline;
	}

	.currency {
		font-size: 32rpx;
		margin-right: 6rpx;
	}

	.num {
		font-size: 56rpx;
		font-weight: 700;
	}

	.summary-right {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 18rpx;
	}

	.count {
		font-size: 26rpx;
		background: rgba(255, 255, 255, 0.18);
		padding: 8rpx 20rpx;
		border-radius: 24rpx;
	}

	.refresh-btn {
		display: flex;
		align-items: center;
		background: rgba(255, 255, 255, 0.92);
		border-radius: 28rpx;
		padding: 8rpx 18rpx;
	}

	.refresh-text {
		font-size: 24rpx;
		color: #3b5598;
		margin-left: 6rpx;
	}

	.empty-box {
		background: #fff;
		border-radius: 20rpx;
		margin-top: 24rpx;
		padding: 96rpx 32rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.empty-title {
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
		margin-top: 24rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: #888;
		margin-top: 24rpx;
	}

	.empty-sub {
		font-size: 24rpx;
		color: #999;
		margin-top: 12rpx;
	}

	.bill-card {
		background: #fff;
		border-radius: 20rpx;
		margin-top: 24rpx;
		padding: 28rpx;
	}

	.bill-header {
		display: flex;
		align-items: center;
		padding-bottom: 22rpx;
		border-bottom: 1rpx solid #f2f2f2;
	}

	.fee-tag {
		background: rgba(59, 85, 152, 0.1);
		color: #3b5598;
		font-size: 24rpx;
		font-weight: 600;
		padding: 6rpx 18rpx;
		border-radius: 8rpx;
		margin-right: 16rpx;
	}

	.room-text {
		font-size: 28rpx;
		color: #333;
		font-weight: 500;
	}

	.bill-body {
		padding: 20rpx 0 4rpx;
	}

	.info-row {
		display: flex;
		margin-bottom: 12rpx;
	}

	.info-label {
		width: 140rpx;
		font-size: 26rpx;
		color: #888;
	}

	.info-value {
		flex: 1;
		font-size: 26rpx;
		color: #333;
	}

	.bill-footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 20rpx;
	}

	.amount-box {
		display: flex;
		align-items: baseline;
		color: #e64340;
	}

	.amount-symbol {
		font-size: 28rpx;
		margin-right: 4rpx;
	}

	.amount-num {
		font-size: 44rpx;
		font-weight: 700;
	}

	.pay-btn {
		margin: 0;
		width: 210rpx;
		height: 76rpx;
		line-height: 76rpx;
		font-size: 28rpx;
		background: #3b5598;
		color: #fff;
		border-radius: 38rpx;
	}

	.pay-btn::after {
		border: none;
	}
</style>
