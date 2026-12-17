/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：实现客服面板移动端单栏主从切换（选中会话后展示聊天区并提供返回列表按钮），消除 390px 窄屏挤压溢出。
 * 修改模型：Gemini
 */

"use client"

import { useState, useRef } from "react"
import { useList } from "@refinedev/core"
import { MessageSquare, Search, Send, User, Bot, RefreshCw, Info, FlaskConical, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useTranslations, useLocale } from "next-intl"
import { toast } from "sonner"

interface ChatMessage {
  id: string
  content: string
  isFromAdmin: boolean
  isRead: boolean
  createdAt: string
  user: {
    id: string
    name: string | null
    email: string | null
  }
}

interface Conversation {
  customerId: string
  customerName: string
  customerEmail: string | null
  lastMessage: string
  lastMessageTime: string
  unreadCount: number
  messages: ChatMessage[]
}

const DEMO_CONVERSATIONS: Conversation[] = [
  {
    customerId: "demo_user_1",
    customerName: "Demo Customer 1",
    customerEmail: "demo1@example.com",
    lastMessage: "请问这个商品什么时候发货？",
    lastMessageTime: "2026-07-14T08:00:00.000Z",
    unreadCount: 2,
    messages: [
      {
        id: "msg_1",
        content: "你好，我想问一下这个商品的物流情况",
        isFromAdmin: false,
        isRead: true,
        createdAt: "2026-07-14T07:00:00.000Z",
        user: { id: "demo_user_1", name: "Demo Customer 1", email: "demo1@example.com" },
      },
      {
        id: "msg_2",
        content: "您好，您的订单已发货，预计 3-5 天到达",
        isFromAdmin: true,
        isRead: true,
        createdAt: "2026-07-14T07:30:00.000Z",
        user: { id: "admin", name: "Admin", email: null },
      },
      {
        id: "msg_3",
        content: "请问这个商品什么时候发货？",
        isFromAdmin: false,
        isRead: false,
        createdAt: "2026-07-14T08:00:00.000Z",
        user: { id: "demo_user_1", name: "Demo Customer 1", email: "demo1@example.com" },
      },
    ],
  },
  {
    customerId: "demo_user_2",
    customerName: "Demo Customer 2",
    customerEmail: "demo2@example.com",
    lastMessage: "谢谢您的帮助",
    lastMessageTime: "2026-07-14T06:00:00.000Z",
    unreadCount: 0,
    messages: [
      {
        id: "msg_4",
        content: "我收到了，但尺码不对",
        isFromAdmin: false,
        isRead: true,
        createdAt: "2026-07-13T08:00:00.000Z",
        user: { id: "demo_user_2", name: "Demo Customer 2", email: "demo2@example.com" },
      },
      {
        id: "msg_5",
        content: "抱歉给您带来不便，我们可以提供换货服务",
        isFromAdmin: true,
        isRead: true,
        createdAt: "2026-07-13T09:00:00.000Z",
        user: { id: "admin", name: "Admin", email: null },
      },
      {
        id: "msg_6",
        content: "谢谢您的帮助",
        isFromAdmin: false,
        isRead: true,
        createdAt: "2026-07-14T06:00:00.000Z",
        user: { id: "demo_user_2", name: "Demo Customer 2", email: "demo2@example.com" },
      },
    ],
  },
]

function createDemoReplyMessage(content: string, seq: number): ChatMessage {
  return {
    id: `demo_msg_${seq}`,
    content,
    isFromAdmin: true,
    isRead: true,
    createdAt: new Date().toISOString(),
    user: { id: "admin", name: "Admin", email: null },
  }
}

/** 兼容后端可能返回的旧字段名（oderId/oderName）并标准化为 Conversation */
function normalizeConversation(raw: Record<string, unknown>): Conversation {
  return {
    customerId: String(raw.customerId ?? raw.oderId ?? raw.id ?? ""),
    customerName: String(raw.customerName ?? raw.oderName ?? "Customer"),
    customerEmail: raw.customerEmail
      ? String(raw.customerEmail)
      : raw.oderEmail
        ? String(raw.oderEmail)
        : null,
    lastMessage: String(raw.lastMessage ?? ""),
    lastMessageTime: String(raw.lastMessageTime ?? new Date().toISOString()),
    unreadCount: Number(raw.unreadCount ?? 0),
    messages: Array.isArray(raw.messages) ? (raw.messages as ChatMessage[]) : [],
  }
}

export default function ChatPage() {
  const t = useTranslations("admin.chatPage")
  const locale = useLocale()
  const isZh = locale === "zh"

  const [demoMode, setDemoMode] = useState(false)
  const [demoConversations, setDemoConversations] = useState<Conversation[]>(DEMO_CONVERSATIONS)
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null)
  const [searchKeyword, setSearchKeyword] = useState("")
  const [newMessage, setNewMessage] = useState("")
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const demoMsgSeqRef = useRef(0)

  const { query: { data: messagesData, isLoading: loading, refetch } } = useList({
    resource: "messages",
    pagination: { currentPage: 1, pageSize: 100 },
    queryOptions: {
      enabled: true,
      retry: false,
    },
  })

  const realConversations: Conversation[] = Array.isArray(messagesData?.data)
    ? (messagesData.data as Record<string, unknown>[]).map(normalizeConversation)
    : []

  const isDemoActive = demoMode && realConversations.length === 0
  const conversations = isDemoActive ? demoConversations : realConversations
  const selectedConversation =
    conversations.find((c) => c.customerId === selectedConversationId) || null

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" })
  }

  const handleEnableDemoMode = () => {
    setDemoMode(true)
    setSelectedConversationId(DEMO_CONVERSATIONS[0]?.customerId || null)
  }

  const handleSendMessage = async () => {
    const trimmed = newMessage.trim()
    if (!trimmed || !selectedConversation || sending) return

    setSending(true)
    try {
      if (isDemoActive) {
        demoMsgSeqRef.current += 1
        const demoMsg = createDemoReplyMessage(trimmed, demoMsgSeqRef.current)

        setDemoConversations((prev) =>
          prev.map((conv) =>
            conv.customerId === selectedConversation.customerId
              ? {
                  ...conv,
                  lastMessage: trimmed,
                  lastMessageTime: demoMsg.createdAt,
                  messages: [...conv.messages, demoMsg],
                }
              : conv
          )
        )
        setNewMessage("")
        toast.info(
          isZh
            ? "当前为本地演示模式，消息仅在本地预览，未发送给真实顾客"
            : "Demo mode: message is only previewed locally and not sent to a real customer"
        )
        scrollToBottom()
        return
      }

      const response = await fetch("/api/admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedConversation.customerId,
          content: trimmed,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      setNewMessage("")
      toast.success(isZh ? "消息已发送" : "Message sent")
      void refetch()
      scrollToBottom()
    } catch {
      toast.error(
        isZh
          ? "发送失败：后端人工客服回复接口暂未就绪"
          : "Failed to send: live agent reply API is unavailable"
      )
    } finally {
      setSending(false)
    }
  }

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    if (diff < 60000) return isZh ? "刚刚" : "Just now"
    if (diff < 3600000) return `${Math.floor(diff / 60000)}${isZh ? "分钟前" : "m ago"}`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}${isZh ? "小时前" : "h ago"}`
    return date.toLocaleDateString(isZh ? "zh-CN" : "en-US")
  }

  const filteredConversations = conversations.filter((conv) => {
    if (!searchKeyword) return true
    const keyword = searchKeyword.toLowerCase()
    return (
      conv.customerName.toLowerCase().includes(keyword) ||
      conv.customerEmail?.toLowerCase().includes(keyword) ||
      conv.lastMessage.toLowerCase().includes(keyword)
    )
  })

  return (
    <div className="space-y-4">
      {isDemoActive && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm"
        >
          <div className="flex items-center gap-2 text-foreground/90">
            <Info className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <span>
              {isZh
                ? "当前为本地演示模式：展示示例会话，发送的回复不会触达真实顾客。"
                : "Local demo mode: showing sample conversations. Replies will not be delivered to real customers."}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setDemoMode(false)
              setSelectedConversationId(null)
            }}
          >
            {isZh ? "退出演示模式" : "Exit Demo"}
          </Button>
        </div>
      )}

      <div className="flex h-[calc(100dvh-160px)] min-h-[480px] overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {/* 会话列表：桌面端固定左栏，移动端选中会话后收起 */}
        <div
          className={`w-full flex-col border-border bg-card md:flex md:w-80 md:shrink-0 md:border-r ${
            selectedConversation ? "hidden" : "flex"
          }`}
        >
          <div className="border-b p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <MessageSquare className="h-5 w-5" />
                {t("pageTitle")}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => refetch()}
                aria-label={isZh ? "刷新会话" : "Refresh conversations"}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
            <div className="relative">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("searchPlaceholder")}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                {t("loading")}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
                <MessageSquare className="h-10 w-10 opacity-30" />
                <p className="text-sm">{t("noMessages")}</p>
                {!isDemoActive && realConversations.length === 0 && (
                  <Button type="button" variant="outline" size="sm" onClick={handleEnableDemoMode}>
                    <FlaskConical className="mr-1.5 h-4 w-4" />
                    {isZh ? "加载演示会话" : "Load Demo Conversations"}
                  </Button>
                )}
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <button
                  type="button"
                  key={conv.customerId}
                  className={`block w-full cursor-pointer border-b p-4 text-left transition-colors hover:bg-muted/50 ${
                    selectedConversation?.customerId === conv.customerId ? "bg-muted" : ""
                  }`}
                  onClick={() => setSelectedConversationId(conv.customerId)}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">{conv.customerName}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {formatTime(conv.lastMessageTime)}
                        </span>
                      </div>
                      <p className="truncate text-sm text-muted-foreground">{conv.lastMessage}</p>
                    </div>
                    {conv.unreadCount > 0 && (
                      <Badge className="bg-destructive text-white dark:text-[#0c1022]">
                        {conv.unreadCount}
                      </Badge>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* 聊天区域：移动端未选中会话时隐藏，选中后全宽展示并提供返回按钮 */}
        <div
          className={`min-w-0 flex-1 flex-col bg-background md:flex ${
            selectedConversation ? "flex" : "hidden"
          }`}
        >
          {selectedConversation ? (
            <>
              <div className="border-b bg-card p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="shrink-0 md:hidden"
                      onClick={() => setSelectedConversationId(null)}
                      aria-label={isZh ? "返回会话列表" : "Back to conversations"}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-medium">{selectedConversation.customerName}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {selectedConversation.customerEmail}
                      </div>
                    </div>
                  </div>
                  {isDemoActive && (
                    <Badge variant="outline" className="border-warning/50 text-warning">
                      {isZh ? "演示会话" : "Demo"}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {selectedConversation.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.isFromAdmin ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg p-3 ${
                        msg.isFromAdmin
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-2">
                        {msg.isFromAdmin ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                        <span className="text-xs opacity-70">
                          {msg.isFromAdmin ? t("support") : selectedConversation.customerName}
                        </span>
                      </div>
                      <p className="text-sm">{msg.content}</p>
                      <div className="mt-1 text-right text-xs opacity-70">
                        {formatTime(msg.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <div className="border-t bg-card p-4">
                <div className="flex gap-2">
                  <Input
                    placeholder={t("messagePlaceholder")}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && void handleSendMessage()}
                    disabled={sending}
                  />
                  <Button
                    onClick={() => void handleSendMessage()}
                    disabled={sending || !newMessage.trim()}
                    aria-label={isZh ? "发送消息" : "Send message"}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-muted-foreground">
              <div className="text-center">
                <MessageSquare className="mx-auto mb-4 h-16 w-16 opacity-20" />
                <p>{t("selectConversation")}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
