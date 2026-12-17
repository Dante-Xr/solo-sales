/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：全面替换语义化主题 Token，移除工程版本号，完善中英文双语快捷回复与底栏避让。
 * 修改模型：Gemini
 */

"use client"

/**
 * ============================================
 * 智能导购与客服助手组件
 * ============================================
 * 功能：
 *   - 多轮对话支持
 *   - 中英文双语快捷回复建议
 *   - 满意度评价与历史清除
 *   - 适配亮/暗双主题与移动端底栏避让
 * ============================================
 */

import { useState, useRef, useEffect, useCallback } from "react"
import { MessageCircle, Send, Sparkles, Trash2, X } from "lucide-react"
import type { Intent, RAGResult } from "@/lib/rag/types"
import { cn } from "@/lib/utils"

interface ChatMessage {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  intent?: Intent
  confidence?: number
  sources?: RAGResult[]
  timestamp: Date
}

interface EnhancedChatbotProps {
  sessionId: string
  userId?: string
  userEmail?: string
  locale?: "zh" | "en"
  position?: "bottom-right" | "bottom-left"
  onEscalate?: (sessionId: string) => void
  onSessionEnd?: (sessionId: string, rating?: string) => void
}

const DEFAULT_MESSAGES = {
  welcome: {
    zh: "您好！我是 AI 导购助手，可以帮您挑选商品、解答规格与物流问题，请问有什么可以帮您？",
    en: "Hello! I'm your AI shopping assistant. Ask me about products, sizing, shipping, or orders.",
  },
  headerTitle: {
    zh: "AI 导购助手",
    en: "AI Shopping Assistant",
  },
  headerSubtitle: {
    zh: "在线咨询 · 秒级响应",
    en: "Online · Instant reply",
  },
  openLabel: {
    zh: "打开 AI 导购助手",
    en: "Open AI shopping assistant",
  },
  closeLabel: {
    zh: "关闭 AI 导购助手",
    en: "Close AI shopping assistant",
  },
  clearLabel: {
    zh: "清除对话记录",
    en: "Clear conversation",
  },
  placeholder: {
    zh: "输入您的问题...",
    en: "Type your message...",
  },
  sendLabel: {
    zh: "发送消息",
    en: "Send message",
  },
  error: {
    zh: "抱歉，服务暂时不可用，请稍后重试。",
    en: "Sorry, something went wrong. Please try again later.",
  },
  satisfaction: {
    zh: "您对这次服务满意吗？",
    en: "Are you satisfied with this service?",
  },
} as const

const SUGGESTED_RESPONSES: Record<"zh" | "en", Record<Intent, string[]>> = {
  zh: {
    product_inquiry: ["查看热销商品", "商品价格与优惠", "新品推荐"],
    order_status: ["我的订单状态", "发货时间", "物流查询"],
    return_refund: ["退货政策", "退款进度", "换货流程"],
    shipping_info: ["配送范围", "运费说明", "免邮门槛"],
    payment_issue: ["支持哪些支付方式", "优惠券使用", "结账问题"],
    complaint: ["联系人工客服", "意见反馈"],
    general: ["热销推荐", "运费与配送", "退换货政策"],
    unknown: ["热销推荐", "运费与配送", "退换货政策"],
  },
  en: {
    product_inquiry: ["Best sellers", "Pricing & deals", "New arrivals"],
    order_status: ["Order status", "Dispatch time", "Track package"],
    return_refund: ["Return policy", "Refund progress", "Exchange guide"],
    shipping_info: ["Shipping coverage", "Shipping fee", "Free shipping"],
    payment_issue: ["Payment methods", "Apply coupon", "Checkout help"],
    complaint: ["Contact support", "Submit feedback"],
    general: ["Popular picks", "Shipping info", "Return policy"],
    unknown: ["Popular picks", "Shipping info", "Return policy"],
  },
}

/**
 * 智能导购浮窗组件
 * @description 统一使用全站语义化主题 Token，适配深色模式与移动端底部导航避让
 */
export default function EnhancedChatbot({
  sessionId,
  userId,
  userEmail,
  locale = "zh",
  position = "bottom-right",
  onEscalate,
  onSessionEnd,
}: EnhancedChatbotProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showSatisfaction, setShowSatisfaction] = useState(false)
  const [lastIntent, setLastIntent] = useState<Intent | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const messageSequence = useRef(0)

  const t = DEFAULT_MESSAGES

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" })
  }, [])

  const nextMessageId = (prefix: "user" | "assistant" | "error") => {
    messageSequence.current += 1
    return `${prefix}-${messageSequence.current}`
  }

  useEffect(() => {
    if (isOpen) {
      scrollToBottom()
      inputRef.current?.focus()
    }
  }, [isOpen, messages, scrollToBottom])

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: t.welcome[locale],
          timestamp: new Date(),
        },
      ])
    }
  }, [isOpen, locale, messages.length, t.welcome])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen])

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return

    const userMessage: ChatMessage = {
      id: nextMessageId("user"),
      role: "user",
      content: content.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue("")
    setIsLoading(true)

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message: content.trim(),
          userId,
          userEmail,
        }),
      })

      const data = await response.json()

      if (data.success) {
        const { response: ragResponse } = data.data

        const assistantMessage: ChatMessage = {
          id: nextMessageId("assistant"),
          role: "assistant",
          content: ragResponse.answer,
          intent: ragResponse.intent,
          confidence: ragResponse.confidence,
          sources: ragResponse.sources,
          timestamp: new Date(),
        }

        setMessages((prev) => [...prev, assistantMessage])
        setLastIntent(ragResponse.intent)

        if (ragResponse.requiresHuman) {
          onEscalate?.(sessionId)
        }

        if (ragResponse.confidence < 0.5 && ragResponse.sources.length === 0) {
          setShowSatisfaction(true)
        }
      } else {
        throw new Error(data.error)
      }
    } catch {
      const errorMessage: ChatMessage = {
        id: nextMessageId("error"),
        role: "assistant",
        content: t.error[locale],
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const submitFeedback = async (rating: "satisfied" | "neutral" | "dissatisfied") => {
    try {
      await fetch("/api/chat/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          rating,
          comment: "",
        }),
      })

      setShowSatisfaction(false)
      onSessionEnd?.(sessionId, rating)
    } catch (error: unknown) {
      console.error("Failed to submit feedback:", error)
    }
  }

  const clearHistory = async () => {
    try {
      await fetch(`/api/chat/feedback?sessionId=${sessionId}`, {
        method: "DELETE",
      })
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: t.welcome[locale],
          timestamp: new Date(),
        },
      ])
      setLastIntent(null)
    } catch (error: unknown) {
      console.error("Failed to clear history:", error)
    }
  }

  const getSuggestedResponses = (): string[] => {
    const intentKey: Intent = lastIntent || "general"
    return SUGGESTED_RESPONSES[locale][intentKey] || SUGGESTED_RESPONSES[locale].unknown
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString(locale === "zh" ? "zh-CN" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const isRight = position === "bottom-right"

  return (
    <>
      {/* 悬浮唤醒按钮 */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? t.closeLabel[locale] : t.openLabel[locale]}
        aria-expanded={isOpen}
        className={cn(
          "fixed bottom-20 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-brand text-brand-foreground shadow-xl transition-all duration-200 hover:scale-105 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:bottom-5 md:h-12 md:w-12",
          isRight ? "right-4 md:right-5" : "left-4 md:left-5"
        )}
      >
        {isOpen ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        )}
      </button>

      {/* 对话面板 */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={t.headerTitle[locale]}
          className={cn(
            "fixed bottom-36 z-50 flex h-[30rem] max-h-[calc(100vh-10rem)] w-96 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl md:bottom-24 md:h-[32rem]",
            isRight ? "right-4 md:right-6" : "left-4 md:left-6"
          )}
        >
          {/* 头部（深色模式下使用深色表面色避免纯白反色刺眼） */}
          <div className="flex items-center justify-between border-b border-border/20 bg-brand px-4 py-3 text-brand-foreground dark:border-border dark:bg-secondary dark:text-foreground">
            <div className="flex items-center gap-2.5">
              <div className="grid size-8 place-items-center rounded-full border border-white/20 bg-white/15 dark:border-border dark:bg-muted">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-sm font-semibold">{t.headerTitle[locale]}</div>
                <div className="text-[11px] opacity-80">{t.headerSubtitle[locale]}</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearHistory}
                className="min-h-0 min-w-0 rounded-full p-1.5 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                title={t.clearLabel[locale]}
                aria-label={t.clearLabel[locale]}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="min-h-0 min-w-0 rounded-full p-1.5 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label={t.closeLabel[locale]}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 消息列表 */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-muted/40 p-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={cn(
                    "max-w-[82%] rounded-2xl px-4 py-2.5 shadow-xs",
                    message.role === "user"
                      ? "rounded-br-sm bg-brand text-brand-foreground"
                      : "rounded-bl-sm border border-border bg-card text-card-foreground"
                  )}
                >
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</div>
                  <div
                    className={cn(
                      "mt-1 text-[11px] tabular-nums",
                      message.role === "user" ? "text-brand-foreground/70" : "text-muted-foreground"
                    )}
                  >
                    {formatTime(message.timestamp)}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 shadow-xs">
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60" style={{ animationDelay: "0ms" }} />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60" style={{ animationDelay: "150ms" }} />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}

            {showSatisfaction && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 shadow-xs">
                  <div className="mb-2 text-xs text-muted-foreground">{t.satisfaction[locale]}</div>
                  <div className="flex gap-2">
                    {(["satisfied", "neutral", "dissatisfied"] as const).map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => submitFeedback(rating)}
                        className={cn(
                          "min-h-0 min-w-0 rounded-full px-3 py-1 text-sm text-white transition-opacity hover:opacity-90",
                          rating === "satisfied"
                            ? "bg-success"
                            : rating === "neutral"
                              ? "bg-warning"
                              : "bg-destructive"
                        )}
                      >
                        {rating === "satisfied" ? "👍" : rating === "neutral" ? "😐" : "👎"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 快捷回复建议 */}
          {!isLoading && (
            <div className="border-t border-border bg-card px-3 py-2">
              <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                {getSuggestedResponses().map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                    className="min-h-0 shrink-0 whitespace-nowrap rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground transition-colors hover:border-brand/50 hover:bg-muted"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 输入框 */}
          <div className="border-t border-border bg-card p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendMessage(inputValue)
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t.placeholder[locale]}
                className="flex-1 rounded-full border border-input bg-background px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                aria-label={t.sendLabel[locale]}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground transition-colors hover:bg-brand-hover disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
