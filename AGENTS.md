<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->


## 业务表单布局规则

- 全项目所有业务表单，包括前台与后台、弹窗和移动端表单，其表单内容与可见表单容器的内边缘在上、右、下、左四个方向的间距均不得小于 2 CSS px。
- 内容包括文字、图标、输入控件、按钮及校验提示。表单嵌套于卡片、弹窗或面板中时，以实际包围该内容的最近可见边界计算。
- 新增或修改业务表单时，应在常用桌面和移动端视口检查该间距，交互状态和错误提示展示时也须满足。

## 业务权限命名

修改已有业务数据的权限统一使用 resource.edit，例如 products.edit。不新增 resource.update 作为重复权限。接口、权限种子、角色配置和权限检查须采用同一命名，已有 update 记录通过迁移合并到 edit 并保留角色授权。
