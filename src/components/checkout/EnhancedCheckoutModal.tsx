/**
 * 修改时间：2026-12-16 17:05:00 +08:00
 * 修改内容：修复订单摘要件数文案、移除已登录态多余登录按钮、补充表单字段级校验与单品数量支持。
 * 修改模型：Gemini
 */
"use client"

/**
 * 修改时间：2026-05-02 18:13:41 +08:00
 * 修改内容：下单请求不再提交客户端价格和总金额，并兼容统一 API 响应解包。
 * 修改模型：gpt-5.5
 */

// 2026-04-26: 移动端 Sheet 化 + CSS 变量类名替代硬编码颜色

import { useState } from "react"
import { useSession } from "@/lib/auth-client"
import { useCsrfToken } from "@/hooks/useCsrfToken"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2 } from "lucide-react"
import { AuthModal } from "@/components/auth/AuthModal"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { useRouter } from "@/i18n/navigation"
import { useIsMobile } from "@/hooks/use-mobile"

// 增强版结账弹窗 Props 接口
interface EnhancedCheckoutModalProps {
  isOpen: boolean      // 弹窗是否打开
  onClose: () => void  // 关闭弹窗回调
  product: {
    name: string       // 商品名称
    price: number       // 商品单价
    id?: string        // 商品 ID
    quantity?: number  // 单品购买数量
  }
  isCart?: boolean     // 是否为购物车结算
  cartItems?: Array<{
    id: string
    name: string
    price: number
    quantity: number
  }>
  cartTotal?: number   // 购物车总价
}

// 收货信息接口
interface ShippingInfo {
  name: string
  phone: string
  email: string
  address: string
}

// 增强版结账弹窗组件
// 功能：登录用户结账、收货信息填写、订单创建
// 移动端使用 Sheet（底部弹出），PC 端使用 Dialog（居中弹窗）
export function EnhancedCheckoutModal({
  isOpen,
  onClose,
  product,
  isCart = false,
  cartItems = [],
  cartTotal = 0,
}: EnhancedCheckoutModalProps) {
  const { data: session } = useSession()
  const t = useTranslations()
  const router = useRouter()
  const { csrfHeaders } = useCsrfToken()
  const isMobile = useIsMobile()  // 检测是否为移动端

  const [showAuthModal, setShowAuthModal] = useState(false)  // 是否显示认证弹窗
  const [authMode, setAuthMode] = useState<"login" | "register">('login')  // 认证弹窗模式
  const [shippingInfo, setShippingInfo] = useState<ShippingInfo>({  // 收货信息
    name: "",
    phone: "",
    email: "",
    address: "",
  })
  const [loading, setLoading] = useState(false)   // 加载状态
  const [error, setError] = useState("")          // 错误信息
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string
    phone?: string
    address?: string
  }>({})

  const itemQuantity = Math.max(1, product.quantity ?? 1)
  // 计算总金额：购物车模式用 cartTotal，否则用单品价格乘以购买数量
  const totalAmount = isCart ? cartTotal : product.price * itemQuantity

  // 处理继续结账流程
  // 未登录用户先弹出认证弹窗
  const _handleProceedToCheckout = () => {
    if (!session) {
      setShowAuthModal(true)
      return
    }
  }

  // 已登录用户确认下单
  const handleAuthenticatedCheckout = async () => {
    const trimmedName = shippingInfo.name.trim()
    const trimmedPhone = shippingInfo.phone.trim()
    const trimmedAddress = shippingInfo.address.trim()
    const nextFieldErrors: { name?: string; phone?: string; address?: string } = {}

    if (!trimmedName) {
      nextFieldErrors.name = t('checkout.nameRequired')
    }
    if (!trimmedPhone) {
      nextFieldErrors.phone = t('checkout.phoneRequired')
    } else if (!/^[\d\s+\-()]{6,20}$/.test(trimmedPhone)) {
      nextFieldErrors.phone = t('checkout.phoneInvalid')
    }
    if (!trimmedAddress) {
      nextFieldErrors.address = t('checkout.addressRequired')
    }

    setFieldErrors(nextFieldErrors)
    if (Object.keys(nextFieldErrors).length > 0) {
      setError(t('checkout.fillShippingInfo'))
      return
    }

    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...csrfHeaders },
        body: JSON.stringify({
          items: isCart
            ? cartItems.map((item) => ({
                productId: item.id,
                quantity: item.quantity,
              }))
            : [{ productId: product.id, quantity: itemQuantity }],
          shippingAddress: trimmedAddress,
          contactInfo: {
            name: trimmedName,
            phone: trimmedPhone,
            email: session?.user?.email || shippingInfo.email,
          },
          isGuest: false,
        }),
      })

      if (!res.ok) {
        throw new Error(t('checkout.createOrderFailed'))
      }

      const data = await res.json()
      const order = data?.success ? data.data : data
      toast.success(t('checkout.orderCreated', { id: order.id }))
      onClose()
      router.push(`/orders/confirmation/${order.id}`)
    } catch {
      setError(t('checkout.orderCreationFailed'))
    } finally {
      setLoading(false)
    }
  }

  // 认证成功后的回调
  const _handleAuthSuccess = () => {
    setShowAuthModal(false)
  }

  // 已登录用户的结账表单
  const renderCheckoutForm = () => (
    <div className="space-y-4">
      {/* 订单摘要 */}
      <div className="bg-brand/5 p-4 rounded-lg">
        <p className="text-sm text-muted-foreground mb-1">
          {isCart ? t('checkout.cartItems') : t('checkout.product')}
        </p>
        <p className="font-medium line-clamp-2">
          {isCart
            ? t('checkout.totalItemsCount', { count: cartItems.length })
            : itemQuantity > 1
              ? `${product.name} × ${itemQuantity}`
              : product.name}
        </p>
        <p className="text-xl font-bold text-brand mt-2">
          ${totalAmount.toFixed(2)}
        </p>
      </div>

      {/* 收货信息表单 */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="checkout-name">{t('checkout.recipientName')}</Label>
          <Input
            id="checkout-name"
            required
            placeholder={t('checkout.enterRecipientName')}
            value={shippingInfo.name}
            aria-invalid={Boolean(fieldErrors.name)}
            onChange={(e) => {
              const value = e.target.value
              setShippingInfo((prev) => ({ ...prev, name: value }))
              if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }))
            }}
            disabled={loading}
          />
          {fieldErrors.name && <p className="text-xs text-destructive">{fieldErrors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="checkout-phone">{t('checkout.phoneNumber')}</Label>
          <Input
            id="checkout-phone"
            type="tel"
            required
            placeholder={t('checkout.enterPhone')}
            value={shippingInfo.phone}
            aria-invalid={Boolean(fieldErrors.phone)}
            onChange={(e) => {
              const value = e.target.value
              setShippingInfo((prev) => ({ ...prev, phone: value }))
              if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }))
            }}
            disabled={loading}
          />
          {fieldErrors.phone && <p className="text-xs text-destructive">{fieldErrors.phone}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="checkout-address">{t('checkout.shippingAddress')}</Label>
          <Input
            id="checkout-address"
            required
            placeholder={t('checkout.enterAddress')}
            value={shippingInfo.address}
            aria-invalid={Boolean(fieldErrors.address)}
            onChange={(e) => {
              const value = e.target.value
              setShippingInfo((prev) => ({ ...prev, address: value }))
              if (fieldErrors.address) setFieldErrors((prev) => ({ ...prev, address: undefined }))
            }}
            disabled={loading}
          />
          {fieldErrors.address && <p className="text-xs text-destructive">{fieldErrors.address}</p>}
        </div>
      </div>

      {/* 错误提示 */}
      {error && <p className="text-destructive text-sm text-center">{error}</p>}

      {/* 操作按钮（已登录态不再展示误导性的登录/注册按钮） */}
      <div className="space-y-2">
        <Button
          className="w-full bg-brand hover:bg-brand/90 text-brand-foreground"
          onClick={handleAuthenticatedCheckout}
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {t('checkout.processing')}
            </>
          ) : (
            t('checkout.placeOrder')
          )}
        </Button>
      </div>
    </div>
  )

  // 未登录用户的选项
  const renderGuestOptions = () => (
    <div className="space-y-4">
      {/* 订单金额展示 */}
      <div className="bg-brand/5 p-4 rounded-lg">
        <p className="text-sm text-muted-foreground mb-1">{t('checkout.orderTotal')}</p>
        <p className="text-xl font-bold text-brand">
          ${totalAmount.toFixed(2)}
        </p>
      </div>

      {/* 登录按钮 */}
      <Button
        className="w-full bg-brand hover:bg-brand/90 text-brand-foreground"
        onClick={() => {
          setAuthMode('login')
          setShowAuthModal(true)
        }}
      >
        {t('auth.login')}
      </Button>

      {/* 注册链接 */}
      <Button
        variant="ghost"
        className="w-full"
        onClick={() => {
          setAuthMode('register')
          setShowAuthModal(true)
        }}
      >
        {t('auth.register')}
      </Button>
    </div>
  )

  // 弹窗主体内容（Dialog 和 Sheet 共用）
  const modalContent = session ? renderCheckoutForm() : renderGuestOptions()

  // 弹窗标题区域
  const modalTitle = t('checkout.confirmOrder')
  const modalDescription = session
    ? t('checkout.fillShippingInfo')
    : t('checkout.loginRegister')

  return (
    <>
      {/* PC 端：居中 Dialog 弹窗 */}
      {!isMobile && (
        <Dialog open={isOpen} onOpenChange={onClose}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">{modalTitle}</DialogTitle>
              <DialogDescription>{modalDescription}</DialogDescription>
            </DialogHeader>
            {modalContent}
          </DialogContent>
        </Dialog>
      )}

      {/* 移动端：底部 Sheet 弹出，补充水平与底部安全内边距及拖拽指示条 */}
      {isMobile && (
        <Sheet open={isOpen} onOpenChange={onClose}>
          <SheetContent side="bottom" className="h-[90vh] rounded-t-2xl overflow-y-auto px-4 pb-8 pt-3">
            <div className="mx-auto mb-1 h-1.5 w-12 shrink-0 rounded-full bg-muted-foreground/25" aria-hidden="true" />
            <SheetHeader className="px-0 pt-2">
              <SheetTitle className="text-xl font-bold">{modalTitle}</SheetTitle>
              <SheetDescription>{modalDescription}</SheetDescription>
            </SheetHeader>
            {modalContent}
          </SheetContent>
        </Sheet>
      )}

      {/* 认证弹窗 */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        mode={authMode}
      />
    </>
  )
}
