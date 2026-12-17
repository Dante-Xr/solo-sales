---
issue: 9
version: v1.8.1
status: in_progress
---

# #9 商品数据真实化任务

对应 [spec](spec.md) 和 [GitHub Issue #9](https://github.com/Dante-Xr/solo-sales/issues/9)。2026-12-14 完成拆分，基础实现已开始，完整验收尚未完成。版本启动状态与具体实现状态分别记录。

与 [#10](../10-1688-product-import/tasks.md) 并行。T-001 优先验证草稿隔离。T-006 可先独立回归，再复用 #10 已审核商品补充联合验收。无需等待 1688 接口授权。

## 实施步骤

- [ ] T-001 公开商品查询与后台受权读取分离，固定上架条件，限制公开返回字段并隔离缓存。补充匿名、普通用户和后台角色的列表/详情回归。先核对本机 Next.js 指南。验收 AC-01。
- [ ] T-002 将搜索页接入服务端商品查询，统一查询参数、关键词、分类、预算、库存、价格排序与稳定分页。核对汇率来源、有效性和 Decimal 舍入规则，补充参数与边界测试。依赖 T-001，验收 AC-02、05。
- [ ] T-003 移除首页和列表 FALLBACK_PRODUCTS，搜索移除 MOCK_PRODUCTS，分别实现空态、失败提示和重试，保留分类切换。依赖 T-001、002，验收 AC-03、07。
- [ ] T-004 修复详情和商品卡库存文案，禁止缺货加购，隐藏无依据的原价、折扣和销量。统一币种不可用状态，保持基础币种金额可辨识。依赖 T-001、002，验收 AC-04、05。
- [ ] T-005 上下架、价格与库存变更后核对缓存失效，补充过期详情及购物车处理。验证下单服务仍使用数据库价格、发布条件和并发库存校验。依赖 T-001 至 004，验收 AC-06。
- [ ] T-006 使用独立 PostgreSQL/Redis 和可控商品样本完成 AC-01 至 07。运行相关单元/API测试、lint、type-check、build、密钥与文档检查，记录浏览器部署标识、提交、执行命令与失败项。验证后回写 current.md，再进入版本级发布门禁。依赖 T-001 至 005。

## 验证证据

| 任务 | 状态 | 实施位置及应补证据 |
| --- | --- | --- |
| T-001 | in_progress | src/server/services/product-service.ts、src/server/repositories/product-repository.ts、src/app/api/products、src/lib/refine-data-provider.ts，公开/后台授权与缓存回归 |
| T-002 | pending | src/app/[locale]/search/page.tsx、商品查询服务、src/lib/currency/CurrencyService.ts，筛选分页及汇率边界结果 |
| T-003 | pending | src/app/[locale]/page.tsx、src/app/[locale]/products/page.tsx、搜索页面，中英文空态及故障截图 |
| T-004 | pending | src/app/[locale]/product/[id]/page.tsx、src/components/storefront、商品转换服务，零库存及原价销量展示结果 |
| T-005 | pending | 商品写入服务、缓存、购物车、src/server/services/order-service.ts，下架缓存及结账拒绝记录 |
| T-006 | pending | AC 矩阵逐项结果、质量命令退出码、隔离资源标识，当前规格回写差异 |

前置审查在 v1.8.0 基线通过 8 套件、44 项测试，详见 [readiness](../readiness.md)。该结果仅证明已有覆盖，不证明本变更完成。本轮只验证规划文档及 GitHub 关联。

## 本地基础开发证据

公开 listProducts 固定 isPublished=true，详情按 ID 与上架条件联合读取。publicProductSelect 显式限定展示字段。管理查询使用 /api/admin/products 和 products.view，Refine 读接口已切换。列表缓存包含 public/admin 范围，避免旧列表缓存命中。

商品写入新增清理 storefront 缓存。相关 9 套件 54 项测试通过，覆盖草稿 ID、下架筛选、缓存范围、后台未登录和无权限行为。T-001 的隔离浏览器验收及后续任务仍待完成，不标为已验收。

## 风险与阻塞

公开查询与后台数据源共用，T-001 未通过时不切换前台。汇率缺更新时间或来源证据时先展示不可用状态，不能用固定汇率通过验收。浏览器验收需要隔离资源，缺失时明确记录，继续可独立完成的实现和测试。

## 完成条件

T-001 至 006 均有实现和验收证据，AC-01 至 07 通过。Issue #9 完成不代表整个 v1.8.1 发布，订单、客服、知识库和仪表盘仍受版本追踪 #1 管理。

## 本轮质量检查

生产构建 npm run build、相关 ESLint、npm run docs:check、技能 validate-docs 和 git diff --check 均通过。构建包含 TypeScript 校验，生成 79 个静态页面。新增代码仍为未提交状态，未执行真实商品导入、真实付款或生产部署。
