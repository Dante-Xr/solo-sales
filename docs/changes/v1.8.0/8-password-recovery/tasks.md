---
issue: 8
status: completed
---

# #8 任务

- [x] 建立管理员与 Better Auth 单一身份迁移、邮箱约束和恢复审计模型。
- [x] 实施密码策略、OTP、限流、会话撤销、普通与管理员 API。
- [x] 实施 SMTP TLS、加密持久化队列、消费者、重试、死信、运行历史和健康降级。
- [x] 实施管理员激活、代重置、CLI 灾难恢复、双验证码改邮箱与安全审计页。
- [x] 实施普通/管理员登录与重置 UI、国际化与路由保护。
- [x] 实施 Vercel 受保护的 Scheduled Route Handler、数据库租约、`worker.view` / `worker.manage` 和后台任务调度页签。
- [x] 应用认证恢复与 worker Prisma 迁移，并完成 Jest、TypeScript 和生产构建验证。
- [x] 在隔离环境完成独立数据库、真实 Redis/SMTP 的普通、管理员、代重置、双验证码邮箱变更和 CLI 恢复验收。
- [x] 在 Vercel 生产环境确认外部定时器触发、启用 worker、验证普通用户与管理员 OTP 及故障恢复；完成质量门禁、更新发布证据并创建 v1.8.0 tag 和 GitHub Release。

## 收口验证记录（2026-12-10）

- ESLint 和 Jest 忽略本地 `.netlify` 构建产物。测试环境保留 Undici 所需 `MessagePort`，移除导致 React Scheduler 悬挂的 Node `MessageChannel`。OCR 单元测试使用可控 Worker，服务在识别失败时通过 `finally` 释放 Worker。
- `npm test -- --runInBand --silent` 自然退出，116 套件通过、431 项通过、1 项跳过。`npm run lint` 退出码 0，保留 3 条现有警告。类型检查、密钥审计、文档检查和生产构建通过。
- 初始检查发现 Vercel 配置的 Redis 地址经公共 DNS 查询返回名称不存在，本地直连返回 `ENOTFOUND`；后续已创建替换实例并验证，见生产收信与调度补充记录。
- 初始数据库检查发现 worker 心跳过期；受保护端点人工触发返回 `SUCCEEDED`、`processed=0`、`delivered=0`。当时该结果只证明人工请求可达，后续外部调度与收件证据见补充记录。
- 初始发布待项包括 Redis、真实收件与外部调度；这些项目已有后续证据。隔离环境完整验收和故障恢复仍待完成，tag 与 GitHub Release 暂不创建。
- 新增健康检查回归，Redis 失败时总体状态为 `degraded`，数据库故障仍为 `unhealthy`。定向测试先失败后修复通过，2 项通过。
- 本地 SMTP TLS 连接检查返回 `ESOCKET`（`CONN`）；该本地探针未发信。生产 SMTP 后续通过两封真实收件完成验证，见补充记录。
- Redis 替换实例 `solo-sales` 位于 AWS Singapore，使用 Free Tier，REST 地址为 `https://inviting-alpaca-251480.upstash.io`。Vercel 环境配置与本地环境文件已更新，token 不进入文档或 Git。真实 PING、短期键读写与 Lua 测试通过，测试键已清理。
- 新配置部署时暴露 npm `Invalid Version`，锁文件中的 `jspdf/node_modules/dompurify` 为缺版本残缺条目。修复后安装预检通过，修复提交 `22994d9` 已推送 main，Vercel 触发部署 `dpl_4uyYVgv4sxtUrxdj8cXDXKdoT3Dg`。
- Redis 替换及锁文件修复部署已达到 `READY`。生产域名 `/api/health` 当时总体 `healthy`，数据库、Redis、worker 均为 `ok`，Redis 探针延迟 112 ms；后续收信和定时触发证据见补充记录。

## 生产收信与调度补充记录（2026-12-10）

- 用户提供普通顾客与管理员两个测试邮箱的收件截图，分别确认两类密码重置 OTP 已到达；截图中的验证码未抄录或加入仓库文档。
- 普通顾客测试账号此前不存在，按用户要求直接写入生产数据库，角色为 `user`，邮箱保持未验证；Better Auth 密码哈希已保存，未创建会话，也未发送注册验证邮件。
- 两个生产密码重置请求均返回 `202`，对应 `AUTH_EMAIL_DISPATCH` 任务均为 `COMPLETED`；结合收件截图，确认 SMTP 接受且收件箱收到邮件。
- 用户提供的 cron-job.org 设置截图显示任务已启用、每分钟运行并保存响应历史。生产数据库后续出现 `SCHEDULED` 运行记录：`09:19:15Z`、`09:20:15Z`、`09:21:05Z`；worker 健康状态为 `ok`。`SKIPPED` 记录来自 worker 自身 5 分钟执行间隔门控。
- 最新线上健康检查总体 `healthy`，数据库、Redis 和认证邮件 worker 均为 `ok`。
- 隔离数据库、Redis、SMTP 下的委派重置、CLI 恢复、邮箱变更双验证码及完整故障恢复流程尚未完成；不得将完整 #8 验收或发布门禁标记为完成。

## 隔离验收补充记录（2026-12-11）

- 使用本机独立 PostgreSQL 16 和 Redis 7 容器验收，未连接生产数据库或 Redis。当前 Prisma schema 可由 `prisma db push` 建立；空库执行 `prisma migrate deploy` 在 `20260717120000_account_recovery_audit` 失败，因为仓库迁移链未包含创建既有 `user` 基表的基线迁移。该失败发生在临时数据库。
- 使用隔离数据库、真实 Redis 7（经本机 Upstash REST 兼容桥）、模拟 SMTP 和当前 Better Auth 实现，覆盖普通与管理员密码重置、密码更新、会话撤销、委派重置、CLI 恢复与 token 重放拒绝、邮箱变更双验证码、限流、SMTP 失败重试、Redis 故障、worker 失败、十五分钟死信和审计脱敏；11 项断言通过。邮箱变更按规格模拟 SMTP。
- 隔离执行发现普通与管理员重置写入的 Better Auth 内部 verification `identifier` 与令牌 ID 不一致，导致真实 Better Auth 将有效 OTP 判为无效。已修复两个服务，并增加回归测试：`src/server/services/__tests__/password-recovery-service.test.ts`、`src/server/services/__tests__/admin-password-recovery-service.test.ts`。
- 在受限与提权的本机进程中，外部 SMTP 均在 TLS 握手前断开；本轮没有向测试邮箱发送邮件。隔离环境中的真实 SMTP 收件仍未验收，不能勾选完整隔离验收任务，也不能创建 `v1.8.0` tag / GitHub Release。
- 修复后的质量门禁：Jest 117 套件通过、432 项通过、1 项跳过；类型检查和 Next.js 生产构建通过；lint 退出码 0，保留 3 条既有 warning；密钥审计和文档校验通过。

## 真实 SMTP 重试记录（2026-12-11）

- 在隔离 PostgreSQL 16 和真实 SMTP 465 下，普通用户与管理员恢复服务都生成并投递 OTP；通过本地加密任务载荷取得 OTP 后，两类确认服务均成功完成密码重置。该次测试没有连接生产数据库或 Redis。
- 本机默认 DNS 对 `smtp.163.com` 返回 `ENOTFOUND`；隔离测试通过临时进程级 DNS 映射及正常 TLS 主机名验证完成。没有更改系统 DNS 或项目 SMTP 配置。用户于 2026-12-11 提供截图确认两类测试邮件分别在 09:51 到达普通顾客和管理员收件箱；验证码未写入文档。
- 后续真实 SMTP 隔离验收通过委派重置的两步 OTP 投递及双验证码邮箱变更的批量投递；OTP 从本地加密任务载荷取得并成功消费。隔离 CLI 恢复成功，重复使用 token 被拒绝。新增四封邮件已由 SMTP 接受，具体收件箱可见性待确认。
- 生产 `/api/health` 当前为 HTTP 200 `healthy`，数据库、Redis、认证邮件 worker 均为 `ok`。
- 只读检查生产记录，`2026-12-11T01:51:05Z`、`01:52:06Z`、`01:53:04Z` 均出现 `SCHEDULED` 触发；`SKIPPED` 符合 worker 自身 5 分钟间隔门控，心跳正常、连续失败数为 0。
- 以 v1.7.9 schema 为基线并登记四条历史迁移后，三条 v1.8 迁移全部应用成功，迁移状态为 up to date。全新空库仍缺少创建既有 `user` 表的初始迁移；此为空库引导限制，已验证的 v1.7.9 升级路径通过。
- 普通/管理员重置、委派及双验证码邮箱变更邮件均由用户确认到达。支持的 v1.7.9 升级路径、生产定时触发、健康检查及最终质量门禁均有证据。

## 最终发布记录（2026-12-11）

- 两个测试邮箱确认收到全部验收邮件；OTP 未写入仓库。
- Jest 117 套件通过、432 项通过、1 项跳过；TypeScript、Next.js 生产构建、密钥审计和文档校验通过。Lint 0 错误、3 条 warning。
- 生产健康检查 `healthy`，外部调度每分钟产生 `SCHEDULED` 记录；v1.7.9 schema 基线到 v1.8.0 的迁移演练通过。
- Git tag `v1.8.0` 和 GitHub Release 已创建。
