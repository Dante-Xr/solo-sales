/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：扩展 productId 与 variant 规格字段，支持同商品不同规格独立计数与持久化。
 * 修改模型：Gemini
 */

/**
 * 购物车状态管理 (v1.4)
 * 功能说明：
 *   - 管理购物车状态（添加/删除/更新/清空商品）
 *   - 支持商品规格（variant）区分，同商品不同规格独立计数
 *   - 商品选中状态管理（全选/取消全选/单选）
 *   - 批量删除已选商品
 *   - 自动计算购物车总价、商品总数量、已选商品总价
 *   - 使用 Zustand persist middleware 实现 localStorage 持久化
 */

import { create } from "zustand"
import { persist } from "zustand/middleware"

export interface CartItem {
  /** 购物车项唯一标识（无规格时为商品 ID，有规格时为商品 ID 与规格组合键） */
  id: string
  /** 原始商品 ID */
  productId?: string
  name: string
  price: number
  originalPrice?: number
  quantity: number
  image: string
  selected?: boolean
  /** 已选规格键值对（如 { color: "black", size: "m" }） */
  variant?: Record<string, string>
}

interface CartState {
  cart: CartItem[]
  addToCart: (item: Omit<CartItem, "quantity" | "selected">, quantity?: number) => void
  removeFromCart: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  toggleSelect: (id: string) => void
  toggleSelectAll: () => void
  removeSelected: () => void
  clearCart: () => void
  cartTotal: number
  cartCount: number
  selectedTotal: number
  selectedCount: number
  isAllSelected: boolean
}

/** 根据商品 ID 与已选规格生成稳定的购物车唯一键 */
function resolveCartItemKey(product: Omit<CartItem, "quantity" | "selected">): string {
  const baseId = product.productId || product.id
  if (!product.variant) return product.id
  const entries = Object.entries(product.variant)
    .filter(([, value]) => Boolean(value))
    .sort(([a], [b]) => a.localeCompare(b))
  if (entries.length === 0) return product.id
  const suffix = entries.map(([key, value]) => `${key}=${value}`).join("|")
  return `${baseId}::${suffix}`
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      cart: [],
      addToCart: (product, quantity = 1) => {
        const safeQty = Math.max(1, Math.floor(quantity))
        const itemKey = resolveCartItemKey(product)
        const baseProductId = product.productId || product.id
        set((state) => {
          const existingItem = state.cart.find((item) => item.id === itemKey)
          if (existingItem) {
            return {
              cart: state.cart.map((item) =>
                item.id === itemKey
                  ? { ...item, quantity: item.quantity + safeQty }
                  : item
              ),
            }
          }
          return {
            cart: [
              ...state.cart,
              {
                ...product,
                id: itemKey,
                productId: baseProductId,
                quantity: safeQty,
                selected: true,
              },
            ],
          }
        })
      },
      removeFromCart: (id) => {
        set((state) => ({
          cart: state.cart.filter((item) => item.id !== id),
        }))
      },
      updateQuantity: (id, quantity) => {
        if (quantity < 1) return
        set((state) => ({
          cart: state.cart.map((item) =>
            item.id === id ? { ...item, quantity } : item
          ),
        }))
      },
      toggleSelect: (id) => {
        set((state) => ({
          cart: state.cart.map((item) =>
            item.id === id ? { ...item, selected: !item.selected } : item
          ),
        }))
      },
      toggleSelectAll: () => {
        const { cart, isAllSelected } = get()
        set({
          cart: cart.map((item) => ({ ...item, selected: !isAllSelected })),
        })
      },
      removeSelected: () => {
        set((state) => ({
          cart: state.cart.filter((item) => !item.selected),
        }))
      },
      clearCart: () => set({ cart: [] }),
      cartTotal: 0,
      cartCount: 0,
      selectedTotal: 0,
      selectedCount: 0,
      isAllSelected: false,
    }),
    {
      name: "solo:cart",
      partialize: (state) => ({ cart: state.cart }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          const cart = state.cart
          state.cartTotal = cart.reduce(
            (total, item) => total + item.price * item.quantity,
            0
          )
          state.cartCount = cart.reduce(
            (count, item) => count + item.quantity,
            0
          )
          const selected = cart.filter((item) => item.selected)
          state.selectedTotal = selected.reduce(
            (total, item) => total + item.price * item.quantity,
            0
          )
          state.selectedCount = selected.reduce(
            (count, item) => count + item.quantity,
            0
          )
          state.isAllSelected = cart.length > 0 && cart.every((item) => item.selected)
        }
      },
    }
  )
)

useCartStore.subscribe((state) => {
  const cartTotal = state.cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )
  const cartCount = state.cart.reduce(
    (count, item) => count + item.quantity,
    0
  )
  const selected = state.cart.filter((item) => item.selected)
  const selectedTotal = selected.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )
  const selectedCount = selected.reduce(
    (count, item) => count + item.quantity,
    0
  )
  const isAllSelected = state.cart.length > 0 && state.cart.every((item) => item.selected)

  if (
    state.cartTotal !== cartTotal ||
    state.cartCount !== cartCount ||
    state.selectedTotal !== selectedTotal ||
    state.selectedCount !== selectedCount ||
    state.isAllSelected !== isAllSelected
  ) {
    useCartStore.setState({ cartTotal, cartCount, selectedTotal, selectedCount, isAllSelected })
  }
})
