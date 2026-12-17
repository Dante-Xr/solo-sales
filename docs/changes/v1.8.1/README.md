---
version: v1.8.1
status: in_progress
github_milestone: https://github.com/Dante-Xr/solo-sales/milestone/4
github_tracking_issue: https://github.com/Dante-Xr/solo-sales/issues/1
---

# v1.8.1 后台、RAG 与客服真实化

版本总追踪：GitHub Issue #1。该计划由原 v1.8.0 顺延。

[完成度审查与首期 MCP 依赖（2026-12-13）](readiness.md)

2026-12-14 正式启动，优先跑通一件 1688 商品从选品到隔离环境下单的流程。两项变更均待验收，代码版本仍为 1.8.0。

## 首批实施单元

| Issue | 增量规格 | 实施任务 | 状态 |
| --- | --- | --- | --- |
| [#10 1688 选品导入、草稿审核与首单验证](https://github.com/Dante-Xr/solo-sales/issues/10) | [spec](10-1688-product-import/spec.md) | [tasks](10-1688-product-import/tasks.md) | in_progress，预览已实现，保存与实测待完成 |
| [#9 商品数据真实化与公开查询边界](https://github.com/Dante-Xr/solo-sales/issues/9) | [spec](9-product-data-realization/spec.md) | [tasks](9-product-data-realization/tasks.md) | in_progress，查询隔离待完整验收 |

## 实施顺序与上线依赖

1. 同时启动 #10 真实货源核实、单品预览和 #9 T-001 公开查询隔离。同步申请或核对授权，未取得接口权限时先人工补录经许可的商品资料。
2. #9 T-001 通过后，使用 #10 草稿验证公开不可见，再由管理员审核上架。#9 继续实现搜索、价格、库存、缓存和购物车。
3. #9 T-001 至 005 与 #10 T-001 至 004 完成后，共用隔离数据验证下单与后台核单。保留各自的验收结果，自动取数单独记录。
4. 首单通过后完成 #1 其余范围。可提前准备 [v1.9.0](../v1.9.0/README.md) 的配置、支付测试环境和告警，正式营业仍须通过 [v2.0.0](../v2.0.0/README.md) 上线验收。MCP、自动采购和批量铺货不阻塞首单。

## 版本目标

让后台订单、商品展示、客服会话、知识库检索和仪表盘反映真实业务状态，清除可购买 mock/fallback 和随机业务指标。

## 范围

- 1688 单品来源登记、导入预览、草稿审核与隔离首单。仅在接口授权和实测均通过后开放自动取数。
- 后台订单展示真实支付、物流和订单状态。
- 客服会话、消息、反馈绑定 owner，知识库管理与公开检索分离。
- 前台商品搜索、首页和列表不展示可购买 mock。
- 移除 dashboard 随机或硬编码业务指标。

## 排除项

- 不把未验证的向量库或注入防护宣传为完整 RAG。
- 不扩大支付或发布范围。

## 依赖与门禁

依赖 v1.8.0 认证恢复完成后的身份边界。发布前应有真实数据证明、权限测试、i18n 回归检查，并将已采纳增量合并回 specs/current.md。
