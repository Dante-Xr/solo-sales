/**
 * 修改时间：2026-12-15 14:30:00 +08:00
 * 修改内容：新增后台客服会话列表查询与管理员回复接口，消除 /api/admin/messages 404 并支撑真实会话落库。
 * 修改模型：Gemini
 */

import { NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { createdResponse, handleApiError, successResponse } from "@/server/contracts/api"
import { badRequest, notFound } from "@/server/contracts/errors"
import { requireAdminPermission } from "@/server/services/admin-service"

interface ConversationRecord {
  customerId: string
  customerName: string
  customerEmail: string | null
  lastMessage: string
  lastMessageTime: string
  unreadCount: number
  messages: Array<{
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
  }>
}

/**
 * GET /api/admin/messages
 * 按客户维度聚合客服消息为会话列表
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdminPermission(request, "chat.view")

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1)
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(searchParams.get("pageSize") || "50", 10) || 50))

    const rows = await prisma.message.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    const grouped = new Map<string, ConversationRecord>()
    for (const row of rows) {
      const existing = grouped.get(row.userId)
      const createdAtIso = row.createdAt.toISOString()
      const messageItem = {
        id: row.id,
        content: row.content,
        isFromAdmin: row.isFromAdmin,
        isRead: row.isRead,
        createdAt: createdAtIso,
        user: {
          id: row.user.id,
          name: row.user.name,
          email: row.user.email,
        },
      }

      if (!existing) {
        grouped.set(row.userId, {
          customerId: row.userId,
          customerName: row.user.name || row.user.email || "Customer",
          customerEmail: row.user.email,
          lastMessage: row.content,
          lastMessageTime: createdAtIso,
          unreadCount: !row.isFromAdmin && !row.isRead ? 1 : 0,
          messages: [messageItem],
        })
      } else {
        existing.messages.push(messageItem)
        existing.lastMessage = row.content
        existing.lastMessageTime = createdAtIso
        if (!row.isFromAdmin && !row.isRead) {
          existing.unreadCount += 1
        }
      }
    }

    const conversations = Array.from(grouped.values()).sort(
      (a, b) => new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime()
    )
    const total = conversations.length
    const start = (page - 1) * pageSize
    const list = conversations.slice(start, start + pageSize)

    return successResponse({
      list,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
      },
    })
  } catch (error: unknown) {
    return handleApiError(error)
  }
}

/**
 * POST /api/admin/messages
 * 管理员向指定客户发送客服回复消息
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdminPermission(request, "chat.view")

    const body = (await request.json().catch(() => null)) as {
      customerId?: unknown
      content?: unknown
    } | null
    const customerId = typeof body?.customerId === "string" ? body.customerId.trim() : ""
    const content = typeof body?.content === "string" ? body.content.trim() : ""

    if (!customerId) {
      throw badRequest("缺少客户 ID")
    }
    if (!content) {
      throw badRequest("回复内容不能为空")
    }

    const customer = await prisma.user.findUnique({
      where: { id: customerId },
      select: { id: true, name: true, email: true },
    })
    if (!customer) {
      throw notFound("客户")
    }

    const [created] = await prisma.$transaction([
      prisma.message.create({
        data: {
          userId: customer.id,
          content,
          isFromAdmin: true,
          isRead: true,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.message.updateMany({
        where: {
          userId: customer.id,
          isFromAdmin: false,
          isRead: false,
        },
        data: {
          isRead: true,
        },
      }),
    ])

    return createdResponse({
      id: created.id,
      content: created.content,
      isFromAdmin: created.isFromAdmin,
      isRead: created.isRead,
      createdAt: created.createdAt.toISOString(),
      user: created.user,
    })
  } catch (error: unknown) {
    return handleApiError(error)
  }
}
