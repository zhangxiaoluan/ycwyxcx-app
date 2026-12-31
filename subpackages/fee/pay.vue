<template>
	<view class="page">
		<view class="login-card" v-if="!isLoggedIn">
			<u-icon name="lock" size="48" color="#3b5598"></u-icon>
			<text class="login-title">登录后查看物业账单</text>
			<text class="login-desc">请使用绑定房屋时的微信账号登录，即可按月缴纳物业费、停车费，也可多个月一起缴纳</text>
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

			<view v-if="bills.length" class="tip-bar">
				<text>点击账单可勾选月份，可单交一个月，也可多个月合并一起交</text>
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

			<view v-for="group in roomGroups" :key="group.roomKey" class="room-section">
				<view class="room-header">
					<view class="room-header-left">
						<u-icon name="home" size="18" color="#3b5598"></u-icon>
						<text class="room-title">房号：{{ group.roomNumber }}</text>
					</view>
					<text class="room-sub">{{ group.bills.length }} 笔 · ¥{{ groupAmount(group.bills) }}</text>
				</view>

				<view
					v-for="bill in group.bills"
					:key="String(bill.id)"
					class="bill-card"
					:class="{ checked: isSelected(bill) }"
					@click="toggleBill(bill)"
				>
					<view class="check-box" :class="{ active: isSelected(bill) }">
						<u-icon v-if="isSelected(bill)" name="checkmark" size="14" color="#ffffff"></u-icon>
					</view>
					<view class="bill-main">
						<view class="bill-title-row">
							<text class="month-text">{{ monthRange(bill) }}</text>
							<text class="fee-tag">{{ bill.feeType }}</text>
						</view>
						<view class="bill-sub-row" v-if="bill.ownerName || bill.remark">
							<text v-if="bill.ownerName" class="sub-text">{{ bill.ownerName }}</text>
							<text v-if="bill.remark" class="sub-text remark-text">{{ bill.remark }}</text>
						</view>
					</view>
					<view class="amount-box">
						<text class="amount-symbol">¥</text>
						<text class="amount-num">{{ formatMoney(bill.amount) }}</text>
					</view>
				</view>
			</view>

			<!-- 底部结算占位 -->
			<view v-if="bills.length" class="bottom-spacer"></view>

			<view v-if="bills.length" class="footer-bar">
				<view class="select-all" @click="toggleSelectAll">
					<view class="check-box small" :class="{ active: isAllSelected }">
						<u-icon v-if="isAllSelected" name="checkmark" size="12" color="#ffffff"></u-icon>
					</view>
					<text class="select-all-text">全选</text>
				</view>
				<view class="footer-right">
					<view class="selected-info">
						<text class="selected-count">已选 {{ selectedBills.length }} 项</text>
						<text class="selected-amount">¥{{ selectedAmount }}</text>
					</view>
					<button class="pay-btn" :class="{ disabled: selectedBills.length === 0 }" :disabled="paying" @click="onPaySelected">
						{{ paying ? '支付中...' : '去缴费' }}
					</button>
				</view>
			</view>
		</template>

		<!-- 确认缴费底部弹层 -->
		<view v-if="showPayModal" class="pay-mask" @click="closePayModal">
			<view class="pay-sheet" @click.stop="noop">
				<view class="sheet-handle"></view>
				<view class="sheet-header">
					<text class="sheet-title">确认缴费</text>
					<view class="sheet-close" @click="closePayModal">
						<view class="close-line l1"></view>
						<view class="close-line l2"></view>
					</view>
				</view>
				<text class="sheet-subtitle">请核对缴费明细，支付完成后账单自动更新</text>

				<view class="sheet-card">
					<view class="sheet-room-row">
						<view class="room-info">
							<text class="room-label">缴费房号</text>
							<text class="room-value">{{ payModalRoom }}</text>
						</view>
						<text class="count-badge">共 {{ payModalBills.length }} 笔</text>
					</view>
					<view class="sheet-divider"></view>
					<scroll-view scroll-y class="month-scroll">
						<view v-for="item in payModalBills" :key="String(item.id)" class="sheet-bill-row">
							<view class="dot"></view>
							<view class="sheet-bill-left">
								<text class="sheet-month">{{ monthRange(item) }}</text>
								<text class="sheet-fee-type">{{ item.feeType }}</text>
							</view>
							<view class="sheet-bill-price">
								<text class="p-sym">¥</text>
								<text class="p-num">{{ formatMoney(item.amount) }}</text>
							</view>
						</view>
					</scroll-view>
				</view>

				<view class="pay-channel-row">
					<text class="channel-label">支付方式</text>
					<view class="channel-right">
						<view class="wx-badge"><text class="wx-yen">¥</text></view>
						<text class="channel-name">微信支付</text>
					</view>
				</view>

				<view class="sheet-total-row">
					<text class="total-label">合计支付</text>
					<view class="total-amount">
						<text class="total-sym">¥</text>
						<text class="total-num">{{ payModalAmountText }}</text>
					</view>
				</view>

				<view class="sheet-pay-btn" :class="{ loading: paying }" @click="confirmPayModal">
					{{ paying ? '正在发起支付...' : '确认支付 ¥' + payModalAmountText }}
				</view>
				<text class="sheet-safe-tip">款项由小区绑定的物业官方商户号收取，安全有保障</text>
			</view>
		</view>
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
				selectedIds: [],
				paying: false,
				payingOrderNo: '',
				showPayModal: false,
				payModalBills: []
			}
		},
		computed: {
			totalAmount() {
				let sum = 0
				this.bills.forEach((b) => { sum += Number(b.amount || 0) })
				return sum.toFixed(2)
			},
			roomGroups() {
				const map = {}
				this.bills.forEach((b) => {
					const key = b.roomId ? String(b.roomId) : String(b.roomNumber || 'unknown')
					if (!map[key]) {
						map[key] = { roomKey: key, roomNumber: b.roomNumber || '-', bills: [] }
					}
					map[key].bills.push(b)
				})
				const groups = Object.values(map)
				groups.forEach((g) => {
					g.bills.sort((a, b) => String(a.startMonth || '').localeCompare(String(b.startMonth || '')))
				})
				groups.sort((a, b) => String(a.roomNumber).localeCompare(String(b.roomNumber)))
				return groups
			},
			selectedBills() {
				return this.bills.filter((b) => this.isSelected(b))
			},
			selectedAmount() {
				let sum = 0
				this.selectedBills.forEach((b) => { sum += Number(b.amount || 0) })
				return sum.toFixed(2)
			},
			isAllSelected() {
				return this.bills.length > 0 && this.bills.every((b) => this.isSelected(b))
			},
			payModalAmountText() {
				let sum = 0
				this.payModalBills.forEach((b) => { sum += Number(b.amount || 0) })
				return sum.toFixed(2)
			},
			payModalRoom() {
				if (!this.payModalBills.length) return ''
				return this.payModalBills[0].roomNumber || '-'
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
					// 清理已不存在的勾选（如已缴成功）
					const alive = this.bills.map((b) => String(b.id))
					this.selectedIds = this.selectedIds.filter((id) => alive.indexOf(id) >= 0)
				}).catch(() => {
					// request.js 已提示错误信息
				}).finally(() => {
					this.loading = false
				})
			},
			groupAmount(bills) {
				let sum = 0
				bills.forEach((b) => { sum += Number(b.amount || 0) })
				return sum.toFixed(2)
			},
			isSelected(bill) {
				return this.selectedIds.indexOf(String(bill.id)) >= 0
			},
			toggleBill(bill) {
				if (this.paying) return
				const id = String(bill.id)
				const idx = this.selectedIds.indexOf(id)
				if (idx >= 0) {
					this.selectedIds.splice(idx, 1)
					return
				}
				// 合并支付建议同一房间：选了其他房间的账单时，自动只勾选当前这张
				const selectedRoomKeys = {}
				this.bills.forEach((b) => {
					if (this.selectedIds.indexOf(String(b.id)) >= 0) {
						const rk = b.roomId ? String(b.roomId) : String(b.roomNumber)
						selectedRoomKeys[rk] = true
					}
				})
				const currentRoomKey = bill.roomId ? String(bill.roomId) : String(b.roomNumber)
				const keys = Object.keys(selectedRoomKeys)
				if (keys.length > 0 && (keys.length > 1 || !selectedRoomKeys[currentRoomKey])) {
					this.selectedIds = [id]
					uni.showToast({ title: '一次合并请勾选同一房间的账单，已为您切换', icon: 'none' })
					return
				}
				this.selectedIds.push(id)
			},
			toggleSelectAll() {
				if (this.paying) return
				if (this.isAllSelected) {
					this.selectedIds = []
				} else {
					this.selectedIds = this.bills.map((b) => String(b.id))
				}
			},
			onPaySelected() {
				if (this.paying) return
				if (!this.selectedBills.length) {
					uni.showToast({ title: '请先勾选要缴纳的账单', icon: 'none' })
					return
				}
				const list = this.selectedBills.slice().sort((a, b) =>
					String(a.startMonth || '').localeCompare(String(b.startMonth || '')))
				this.payModalBills = list
				this.showPayModal = true
			},
			closePayModal() {
				if (this.paying) return
				this.showPayModal = false
			},
			noop() {},
			confirmPayModal() {
				if (this.paying) return
				const billIds = this.payModalBills.map((b) => String(b.id))
				if (!billIds.length) {
					this.showPayModal = false
					return
				}
				this.showPayModal = false
				this.doPay(billIds)
			},
			doPay(billIds) {
				this.paying = true
				this.payingOrderNo = billIds[0]
				createBillPayment(billIds).then((params) => {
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
						this.selectedIds = []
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
			formatSingleMonth(m) {
				if (!m || m.indexOf('-') < 0) return m
				const parts = m.split('-')
				return `${parts[0]}年${parts[1]}月`
			},
			monthRange(bill) {
				if (bill.startMonth && bill.endMonth) {
					if (bill.startMonth === bill.endMonth) {
						return this.formatSingleMonth(bill.startMonth)
					}
					return `${bill.startMonth} 至 ${bill.endMonth}`
				}
				if (bill.startMonth) return this.formatSingleMonth(bill.startMonth)
				return '待缴费用'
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

	.tip-bar {
		margin-top: 20rpx;
		padding: 16rpx 24rpx;
		background: rgba(59, 85, 152, 0.06);
		border-radius: 12rpx;
		font-size: 24rpx;
		color: #3b5598;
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

	.room-section {
		margin-top: 24rpx;
	}

	.room-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 8rpx 8rpx 16rpx;
	}

	.room-header-left {
		display: flex;
		align-items: center;
	}

	.room-title {
		font-size: 28rpx;
		font-weight: 600;
		color: #333;
		margin-left: 10rpx;
	}

	.room-sub {
		font-size: 24rpx;
		color: #888;
	}

	.bill-card {
		background: #fff;
		border-radius: 20rpx;
		margin-bottom: 16rpx;
		padding: 26rpx 24rpx;
		display: flex;
		align-items: center;
		border: 2rpx solid transparent;
		box-sizing: border-box;
	}

	.bill-card.checked {
		border-color: #3b5598;
		background: #fafbff;
	}

	.check-box {
		width: 40rpx;
		height: 40rpx;
		border-radius: 50%;
		border: 2rpx solid #cccccc;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		margin-right: 20rpx;
		box-sizing: border-box;
		background: #fff;
	}

	.check-box.small {
		width: 36rpx;
		height: 36rpx;
		margin-right: 12rpx;
	}

	.check-box.active {
		background: #3b5598;
		border-color: #3b5598;
	}

	.bill-main {
		flex: 1;
		min-width: 0;
	}

	.bill-title-row {
		display: flex;
		align-items: center;
	}

	.month-text {
		font-size: 32rpx;
		font-weight: 600;
		color: #222;
		margin-right: 14rpx;
	}

	.fee-tag {
		background: rgba(59, 85, 152, 0.1);
		color: #3b5598;
		font-size: 22rpx;
		font-weight: 500;
		padding: 4rpx 12rpx;
		border-radius: 8rpx;
	}

	.bill-sub-row {
		margin-top: 10rpx;
		display: flex;
	}

	.sub-text {
		font-size: 24rpx;
		color: #999;
		margin-right: 16rpx;
	}

	.amount-box {
		display: flex;
		align-items: baseline;
		color: #e64340;
		flex-shrink: 0;
		margin-left: 12rpx;
	}

	.amount-symbol {
		font-size: 26rpx;
		margin-right: 4rpx;
	}

	.amount-num {
		font-size: 38rpx;
		font-weight: 700;
	}

	.bottom-spacer {
		height: 150rpx;
	}

	.footer-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		background: #ffffff;
		padding: 20rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
		box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.06);
		display: flex;
		align-items: center;
		justify-content: space-between;
		z-index: 99;
	}

	.select-all {
		display: flex;
		align-items: center;
		padding: 10rpx 0;
	}

	.select-all-text {
		font-size: 28rpx;
		color: #333;
	}

	.footer-right {
		display: flex;
		align-items: center;
	}

	.selected-info {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		margin-right: 24rpx;
	}

	.selected-count {
		font-size: 24rpx;
		color: #666;
	}

	.selected-amount {
		font-size: 34rpx;
		font-weight: 700;
		color: #e64340;
		margin-top: 4rpx;
	}

	.pay-btn {
		margin: 0;
		width: 210rpx;
		height: 84rpx;
		line-height: 84rpx;
		font-size: 30rpx;
		background: #3b5598;
		color: #fff;
		border-radius: 42rpx;
	}

	.pay-btn.disabled {
		background: #b8c4e2;
	}

	.pay-btn::after {
		border: none;
	}

	/* 确认缴费底部弹层 */
	.pay-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.45);
		z-index: 998;
		animation: fadeIn 0.2s ease;
	}

	.pay-sheet {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		max-height: 88vh;
		background: #ffffff;
		border-radius: 32rpx 32rpx 0 0;
		padding: 20rpx 32rpx calc(28rpx + env(safe-area-inset-bottom));
		box-sizing: border-box;
		z-index: 999;
		animation: slideUp 0.28s ease-out;
	}

	@keyframes fadeIn {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	@keyframes slideUp {
		from { transform: translateY(100%); }
		to { transform: translateY(0); }
	}

	.sheet-handle {
		width: 64rpx;
		height: 8rpx;
		border-radius: 8rpx;
		background: #e5e7eb;
		margin: 0 auto 20rpx;
	}

	.sheet-header {
		position: relative;
		height: 64rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.sheet-title {
		font-size: 34rpx;
		font-weight: 600;
		color: #1f2937;
	}

	.sheet-close {
		position: absolute;
		right: -8rpx;
		top: 0;
		width: 64rpx;
		height: 64rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.close-line {
		position: absolute;
		width: 28rpx;
		height: 3rpx;
		background: #999999;
		border-radius: 3rpx;
	}

	.close-line.l1 {
		transform: rotate(45deg);
	}

	.close-line.l2 {
		transform: rotate(-45deg);
	}

	.sheet-subtitle {
		display: block;
		text-align: center;
		font-size: 24rpx;
		color: #999999;
		margin-top: 6rpx;
		margin-bottom: 28rpx;
	}

	.sheet-card {
		background: #f7f8fc;
		border-radius: 20rpx;
		padding: 24rpx;
	}

	.sheet-room-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.room-info {
		display: flex;
		align-items: baseline;
	}

	.room-label {
		font-size: 24rpx;
		color: #888888;
		margin-right: 16rpx;
	}

	.room-value {
		font-size: 32rpx;
		font-weight: 600;
		color: #222222;
	}

	.count-badge {
		font-size: 22rpx;
		color: #3b5598;
		background: #e8edf9;
		padding: 6rpx 18rpx;
		border-radius: 22rpx;
	}

	.sheet-divider {
		height: 1rpx;
		background: #e5e8f0;
		margin: 22rpx 0 10rpx;
	}

	.month-scroll {
		max-height: 340rpx;
	}

	.sheet-bill-row {
		display: flex;
		align-items: center;
		padding: 16rpx 0;
	}

	.dot {
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
		background: #3b5598;
		margin-right: 16rpx;
		flex-shrink: 0;
	}

	.sheet-bill-left {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
	}

	.sheet-month {
		font-size: 28rpx;
		color: #333333;
		font-weight: 500;
		margin-right: 12rpx;
	}

	.sheet-fee-type {
		font-size: 22rpx;
		color: #999999;
	}

	.sheet-bill-price {
		display: flex;
		align-items: baseline;
		color: #222222;
		margin-left: 12rpx;
	}

	.p-sym {
		font-size: 24rpx;
		color: #666666;
		margin-right: 2rpx;
	}

	.p-num {
		font-size: 28rpx;
		font-weight: 600;
	}

	.pay-channel-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 28rpx 4rpx 0;
	}

	.channel-label {
		font-size: 26rpx;
		color: #666666;
	}

	.channel-right {
		display: flex;
		align-items: center;
	}

	.wx-badge {
		width: 36rpx;
		height: 36rpx;
		border-radius: 50%;
		background: #07c160;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-right: 12rpx;
	}

	.wx-yen {
		color: #ffffff;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 36rpx;
		height: 36rpx;
	}

	.channel-name {
		font-size: 26rpx;
		color: #333333;
	}

	.sheet-total-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding: 30rpx 4rpx 30rpx;
	}

	.total-label {
		font-size: 28rpx;
		font-weight: 600;
		color: #222222;
	}

	.total-amount {
		display: flex;
		align-items: baseline;
	}

	.total-sym {
		font-size: 30rpx;
		color: #e64340;
		font-weight: 700;
		margin-right: 4rpx;
	}

	.total-num {
		font-size: 52rpx;
		color: #e64340;
		font-weight: 700;
	}

	.sheet-pay-btn {
		margin: 0;
		width: 100%;
		height: 92rpx;
		line-height: 92rpx;
		text-align: center;
		border-radius: 46rpx;
		background: linear-gradient(135deg, #3b5598, #5b7cd6);
		color: #ffffff;
		font-size: 32rpx;
		font-weight: 600;
		letter-spacing: 2rpx;
		box-shadow: 0 10rpx 24rpx rgba(59, 85, 152, 0.24);
	}

	.sheet-pay-btn.loading {
		opacity: 0.7;
	}

	.sheet-safe-tip {
		display: block;
		text-align: center;
		font-size: 22rpx;
		color: #aaaaaa;
		margin-top: 20rpx;
	}
</style>
