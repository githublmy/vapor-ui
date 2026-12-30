---
description: vapor-ui 表单校验规则统一遵循 async-validator 规范（禁止回退 DB Schema / uni-forms 写法）
---

# 表单校验规范（async-validator）

在开发、维护或演示 `vp-form` / `vp-form-item`、表单校验工具（`uni_modules/vapor-ui/utils/form.ts`）、演示页、文档及测试用例时，必须严格遵循 `async-validator` 校验格式：

## 1. 规则结构

- 规则表类型为 `Record<string, FormRule | FormRule[]>`，字段路径直接映射规则数组（或单条规则对象），**严禁**再套一层 `{ rules: [...] }` 规则组包装。

```ts
const rules = {
	name: [
		{ required: true, whitespace: true, message: '请输入姓名', trigger: ['change', 'blur'] },
		{ min: 2, max: 12, message: '姓名长度需在 {min} 到 {max} 个字符之间' }
	],
	age: [
		{ type: 'integer', min: 1, max: 120, message: '年龄需在 {min} 到 {max} 之间' }
	]
}
```

## 2. 规则字段约束

- **仅允许使用以下 `async-validator` 规则字段**：
  - 基础与类型：`required`、`whitespace`、`type`、`enum`、`pattern`、`transform`
  - 范围与长度：`min`、`max`、`len`（数值类型或 `number` 值按数值比较；字符串/数组按长度比较）
  - 提示与触发：`message`（字符串或函数，占位符仅用 `{label}` / `{min}` / `{max}` / `{len}`）、`trigger`（`'change' | 'blur' | 'submit'` 或数组如 `['change', 'blur']`）
  - 自定义校验：`validator(rule, value, callback, source)`、`asyncValidator(rule, value, callback, source)`
  - 嵌套与集合：`defaultField`、`fields`
- **严禁使用或重新引入已废弃的 DB Schema / `uni-forms` 字段与命名**：
  - 禁用规则字段：`format`、`errorMessage`（规则内）、`validateTrigger`（规则内）、`validateFunction`、`validateExpression`、`minimum`、`maximum`、`exclusiveMinimum`、`exclusiveMaximum`、`minLength`、`maxLength`、`arrayType`、`range`、`FormRuleGroup`。
  - 禁用触发时机名：`'bind'`（统一使用 `'change'`）。
  - 禁用旧占位符：`{minimum}`、`{maximum}`、`{minLength}`、`{maxLength}`。

## 3. 错误项与控件联动契约

- 校验失败项 `FormIssue` 结构固定为 `{ field, message, fieldValue, path }`。
- 表单组件 `validateTrigger` 属性与规则 `trigger` 均支持单值或数组；默认未配置时仅在提交校验（`submit`）触发。
- 表单控件接入 `VAPOR_FORM_FIELD_KEY` 时，`change` 校验由 `vp-form-item` 监听 `v-model` 自动完成；失焦或选定落点统一通过 `nextTick(() => formField.onFieldBlur())` 无参通知，禁止控件带参回写覆盖整表模型。
