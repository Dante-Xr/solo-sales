# v1.8.1 完成度审查与首期 MCP 依赖

2026-12-13 按 [Issue #1](https://github.com/Dante-Xr/solo-sales/issues/1) 指向的[版本范围](README.md)审查 SoloSales `main`，基线为 `v1.8.0`（`7fe4b5d`）。四组目标均有部分实现，尚无一组满足全部验收条件。以下行号对应该基线，路径相对仓库根目录。

首期依赖判断参考本地草案 `docs/architecture/mcp-design.md` 和 `docs/changes/v2.1.0/pending-mcp-storefront-support/tasks.md`。草案未提交，矩阵编号用于定位计划中的验收用例。以下优先级为审查建议。

## 版本范围与缺口

| 范围 | 已有证据 | 缺口与验收办法 |
| --- | --- | --- |
| 商品搜索、首页、列表 | `src/server/services/product-service.ts:381,407` 已筛选上架商品。下单在 `src/server/repositories/order-repository.ts:48` 查询已发布商品，在 `src/server/services/order-service.ts:116–140` 校验库存并按库内价格计价。 | `src/app/[locale]/search/page.tsx:171–180` 将静态商品接入加购。首页 `page.tsx:107,128,140` 出错返回样例，`src/components/storefront/EnhancedProductShowcase.tsx:95` 可加购。列表 `src/app/[locale]/products/page.tsx:95,126` 失败也展示样例。分别模拟无结果和查询失败，三处应显示空态或重试，购物车不得新增样例。未证明样例可成功结账。 |
| 商品展示 | `src/app/[locale]/product/[id]/page.tsx:281,374` 已向库存徽标传入库存。 | 同页 314、415 行仍固定显示有货。`src/server/services/product-service.ts:361–364` 用现价乘 1.4 生成原价，以订单行数显示销量。缺真实依据时隐藏原价和销量，零库存时核对桌面与移动端文案。 |
| 后台订单 | `src/app/api/admin/orders/route.ts:14–33` 检查权限并查库。`src/app/[locale]/admin/orders/page.tsx:180–193` 展示状态和单号。 | 列表未关联支付记录，页面缺支付结果。`prisma/schema.prisma:91–102,145` 区分订单与支付状态。页面 98–99 行更新单号时固定提交 SHIPPED。验收支付失败、退款、未发货、已送达后更正单号，核对支付结果与状态，避免更正单号导致状态回退。 |
| 会话、消息与反馈 | `src/app/api/chat/route.ts:39–49,88–104` 拒绝已绑定其他用户的会话。`src/app/api/chat/feedback/route.ts:64,95,109–120` 在反馈和清空历史前核验归属。 | 无主会话直接按客户端 ID 绑定。聊天路由只初始化上下文并调用客服，未见将本轮问答写入 `src/lib/rag/ConversationManager.ts:139–171` 的路径。验证跨账号、匿名转登录、并发认领、换号后恢复及反馈删除。长期原文存储按后续 CustomerService 分工处理。 |
| 后台客服 | `src/app/[locale]/admin/chat/page.tsx:134–178` 请求 messages 资源。`src/lib/refine-data-provider.ts:20–31` 映射至 `/api/admin/messages`，当前未找到对应路由。 | 空数据会展示样例会话，发送仅更新组件状态。移除样例，区分空列表与加载失败，发送未接通时禁用并说明。正式人工工作台另期交付。 |
| 知识库 | `src/app/api/knowledge/route.ts:65,154`、`knowledge/[id]/route.ts:50,99,170` 和 `knowledge/categories/route.ts:35,56,83` 检查管理权限。`src/app/api/ai/knowledge/search/route.ts:25–44` 校验服务令牌并只查 PUBLISHED。 | 管理与客服检索已有分离。补充无令牌、错误令牌、无管理权限、草稿及归档不可检索的集成证据。该入口是服务端检索，未证明匿名访问或完整向量检索。 |
| 仪表盘 | `src/app/api/admin/dashboard/route.ts:99–145` 从数据库获取订单并汇总金额。 | 同文件 79、81 行随机生成转化率和访客数，153 行订单变化率固定为 180.1。按同一时间段和支付口径复算，缺数据展示暂无数据，固定输入重复查询应一致。 |

## 首期 MCP 实施顺序

| 接入前需要满足的条件 | 代码依据与验收 |
| --- | --- |
| 1. 三个商品工具共用公开商品查询，SS-E2E-02 | `src/app/api/products/route.ts:17–24` 透传筛选，`src/server/services/product-service.ts:194–196,289–295` 列表可选发布条件，详情仅检查存在。后台也复用该地址。公开查询固定上架条件，保留后台受权读取下架商品的能力。核对搜索、详情、库存对下架商品一致不可见。 |
| 2. 校验价格和库存输出，SS-E2E-02 | `src/lib/currency/CurrencyService.ts:154` 缺汇率时回退为 1，商品转换返回 stock。服务端用同一有效汇率筛选和展示，缺失时明确失败，顾客同意后才改用 USD。库存只返回有货及是否满足指定数量，测试零库存、刚好够、差一件，检查响应无总量。 |
| 3. 三个私人订单工具仅限本人，SS-E2E-03、04 | `src/server/services/order-service.ts:49–70` 已有本人列表和详情权限，但详情允许管理员例外。`src/server/repositories/order-repository.ts:13–46` 列表无五笔上限，详情含用户资料。`src/server/services/chat-context-service.ts:43–49` 有单号即推断已发货。新增顾客专用查询，按可信用户过滤，游标每页最多五笔，限定返回字段。管理员以顾客身份也不能读他人订单。已送达且有单号不能降为已发货，无轨迹时明确说明。 |
| 4. 上线私人查询与历史恢复前验证窗口授权，SS-E2E-03 至 06 | `src/app/api/chat/__tests__/route.test.ts:137` 明确允许认领无主会话。复用该路径前改为服务端一次性关联并原子绑定，拒绝无证明和重复认领。私人查询另验店铺、登录会话、窗口、受众与持有证明，关窗或登出即撤销，失联 60 秒失效，换号丢弃迟到结果。 |

六工具契约和隔离测试客户端可先行。前台样例清理影响网站与工具结果的一致性，不妨碍独立读服务开发。仪表盘、人工工作台及知识检索扩展不阻塞六个查询工具。协议发现、审计和隔离预览仍按 MCP 草案 SS-E2E-01、07、08 验收，不计入 v1.8.1 完成度。

## 验证范围

本次执行 `npm test -- --runInBand --silent --runTestsByPath`，8 个套件共 44 项通过。路由测试位于 `src/app/api/` 下 chat、chat/feedback、knowledge、admin/orders、admin/dashboard 的 `__tests__/route.test.ts`。服务测试位于 `src/server/services/__tests__/` 下的 product-service、order-service、ai-customer-service 三个测试文件。

现有测试覆盖部分身份校验、商品查询、订单计价和库存并发。以上缺口来自静态代码审查。本轮未执行真实数据库对账、浏览器中英文回归或 MCP 端到端验收，版本状态保留 planned。
