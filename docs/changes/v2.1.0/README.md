---
version: v2.1.0
status: draft
github_milestone: pending
github_tracking_issue: pending
---

# v2.1.0 站内客服 MCP 查询

## 版本目标

交付 SoloSales 侧的六个只读 MCP 工具、查询授权、审计及站内交互。在隔离预览环境用契约测试客户端验证本仓流程。`v2.1.0` 为规划号，具体编号按发布顺序复核。

## 范围

- 六个只读 MCP 工具、站内聊天交互、窗口查询授权、工具调用审计。
- [变更规格](pending-mcp-storefront-support/spec.md)、[实施任务与单仓验收](pending-mcp-storefront-support/tasks.md#solosales-验收矩阵)。

## 排除项

CustomerService 改造与真实跨仓联调另行处理。人工审核、转人工、工作台、退款或取消订单、实时物流轨迹、多店正式开通、外部渠道连接器和生产上线按后续范围规划。

## 候选功能与依赖

本变更依赖 SoloSales 的鉴权、商品、库存、订单及隔离预览资源。客服接口依赖通过本仓维护的契约与测试客户端验证，开发、预览和单仓验收均可先行。

## 版本级验收

通过任务文档中的 `SS-E2E-01` 至 `SS-E2E-08`，保留 SoloSales 部署标识、运行结果与回滚点。真实双端验收继续使用独立矩阵。

## 发布门禁

核对真实 Issue，完成 SoloSales 文档、测试和构建检查。正式发布前依据实现证据回写 `docs/specs/current.md`，同步 manifest、版本与 tag。
