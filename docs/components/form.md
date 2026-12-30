---
pageClass: has-phone-preview
---

# Form 表单

表单容器与表单项：`vp-form` 通过 `v-model` 收集整份表单数据，`vp-form-item` 负责字段路径、标签布局与错误展示。校验规则遵循 `async-validator` 规范，支持必填、空白、类型、范围、长度、枚举、正则、值转换、嵌套字段与自定义校验函数。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="form" title="Form 表单" />

## 基础用法

`v-model` 绑定整份表单数据，`vp-form-item` 的 `prop` 对应数据里的字段路径。控件自身照常使用 `v-model` 绑定到同一个字段：

```html
<vp-form ref="formRef" v-model="formData" :rules="rules" label-width="76" border>
  <vp-form-item label="姓名" prop="name" required>
    <vp-input v-model="formData.name" placeholder="请输入姓名" />
  </vp-form-item>

  <vp-form-item label="邮箱" prop="email" required>
    <vp-input v-model="formData.email" placeholder="请输入邮箱" />
  </vp-form-item>
</vp-form>

<vp-button type="primary" @click="submit">提交</vp-button>
```

```ts
const formRef = ref<any>(null)

const formData = ref({
  name: '',
  email: ''
})

const rules = {
  name: [
    {
      required: true,
      message: '请输入姓名',
      trigger: ['change', 'blur']
    }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: ['change', 'blur'] }
  ]
}

function submit() {
  formRef.value?.validate((errors, data) => {
    if (errors == null) {
      // 校验通过，data 为本次提交的字段数据
    }
  })
}
```

> `required` 属性只负责在标签前显示红色 `*`，字段是否必填由 `rules` 里的 `required` 决定，两者需要一起配置。

## 字段路径

`prop` 与 `rules` 的键支持三种写法，内部会归一化成同一路径：

```html
<vp-form-item prop="nickname" label="昵称" />
<vp-form-item prop="profile.nickname" label="昵称" />
<vp-form-item prop="users[0].name" label="成员姓名" />
```

路径数组写法（`['users', 0, 'name']`）可用于 `validateField`、`clearValidate`、`resetFields` 等方法的入参。注意纯字符串数组（如 `['profile', 'nickname']`）会被解析为多个字段名；引用纯字符串嵌套路径请直接传 `'profile.nickname'` 或 `[['profile', 'nickname']]`。

## 标签布局

`label-position` 控制标签位置，`label-width` 控制左标签宽度，`label-align` 控制标签文字对齐；表单项上的同名属性优先级更高：

```html
<!-- 标签在左，统一 76px 宽 -->
<vp-form v-model="formData" label-width="76" border>
  ...
</vp-form>

<!-- 标签在上 -->
<vp-form v-model="formData" label-position="top">
  ...
</vp-form>
```

`label-width` 支持数字（按 px）与带单位的字符串（`"76px"` / `"30%"` / `"160rpx"`）；在 `vp-form-item` 上传入 `"auto"` 可取消外层表单的固定宽度，恢复自适应。`description` 用于在标签下方补充说明，`show-arrow` 在左布局的行尾显示箭头：

```html
<vp-form-item label="简介" prop="bio" description="选填，最多 60 字">
  <vp-textarea v-model="formData.bio" />
</vp-form-item>

<vp-form-item label="所在城市" prop="city" show-arrow>
  ...
</vp-form-item>
```

## 校验规则

规则可以写在 `vp-form` 的 `rules` 上，也可以写在 `vp-form-item` 的 `rules` 上。表单项上的 `rules` 会覆盖表单上同名字段的规则列表。

### 规则写法

校验规则完全遵循 `async-validator` 规范：`rules` 的键为字段路径，值为规则数组（也可直接写单条规则对象）：

```ts
const rules = {
  name: [
    {
      required: true,
      whitespace: true,
      message: '请输入姓名',
      // 支持单个触发时机或数组组合
      trigger: ['change', 'blur']
    },
    { min: 2, max: 12, message: '姓名长度需在 {min} 到 {max} 个字符之间' }
  ],
  email: [
    { required: true, message: '{label}不能为空', trigger: 'blur' },
    { type: 'email', message: '{label}格式不正确', trigger: ['change', 'blur'] }
  ]
}
```

### 支持的规则

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `required` | `boolean` | 是否必填 |
| `whitespace` | `boolean` | 仅包含空格的字符串视为校验失败 |
| `type` | `string` | 类型 / 格式校验，见下表 |
| `min` / `max` | `number` | `type` 为数值类型或值为 `number` 时校验数值上下限；为字符串或数组时校验最小 / 最大长度 |
| `len` | `number` | 数值类型校验精确数值；字符串或数组校验精确长度 |
| `enum` | `any[]` | 枚举可选值列表（支持原始值或 `{ value }` 对象项）；值为数组时要求每个元素都命中 |
| `pattern` | `RegExp \| string` | 正则校验，仅对字符串值生效 |
| `transform` | `(value) => any` | 校验前的值转换函数，仅用于本次校验，不修改原表单模型 |
| `message` | `string \| ((label?) => string)` | 失败文案（支持字符串或函数），支持 `{label}` `{min}` `{max}` `{len}` 占位符 |
| `trigger` | `'change' \| 'blur' \| 'submit' \| Array` | 单条规则的触发时机，支持单个或数组如 `['change', 'blur']` |
| `validator` | `(rule, value, callback, source) => any` | 自定义校验函数：返回 `false` / 字符串、返回 Promise 或调用 `callback('原因')` / `callback(new Error('原因'))` 表示失败 |
| `asyncValidator` | `(rule, value, callback, source) => any` | 异步校验函数，用法与 `validator` 一致 |
| `defaultField` | `FormRule \| FormRule[]` | 校验数组每个元素或对象每个属性值时的子规则 |
| `fields` | `Record<string, FormRule \| FormRule[]>` | 嵌套对象或数组按子键校验的规则映射 |

`type` 可选值：

| 取值 | 说明 |
| --- | --- |
| `string` / `password` | 字符串 |
| `number` / `double` / `long` | 数字，兼容输入框常见的数字字符串 |
| `integer` / `int` | 整数 |
| `float` | 有限数值（含小数与整数） |
| `boolean` / `bool` | 布尔值 |
| `method` | 函数（`typeof value === 'function'`） |
| `regexp` | `RegExp` 实例或可编译为合法正则的字符串 |
| `array` | 数组 |
| `object` | 普通对象 |
| `enum` | 枚举值（需配合 `enum` 属性） |
| `date` | 日期 |
| `url` | URL |
| `email` | 邮箱 |
| `hex` | 十六进制颜色字符串（如 `#fff` / `#2563eb`） |
| `any` | 任意非 `null` / `undefined` 值 |
| `file` | 文件对象（含字符串类型 `url` 字段） |
| `idcard` | 18 位中国居民身份证号（含日期与校验位校验） |
| `timestamp` | 时间戳 |
| `url-https` | 必须为合法的 `https://` URL |
| `url-scheme` | 包含 `://` |
| `url-web` | 必须为合法的 `http://` 或 `https://` URL |

### 自定义校验

`validator` / `asyncValidator` 签名为 `(rule, value, callback, source)`，支持同步返回、回调与 Promise 三种写法：

```ts
const rules = {
  agree: [
    {
      // 同步返回 boolean：开关类字段没有「空值」概念，直接判断是否勾选
      validator: (_rule: any, value: any): boolean => value == true,
      message: '请先阅读并同意用户协议'
    }
  ],
  confirmPassword: [
    {
      // 回调写法：通过第 4 参 source 跨字段比较，callback('原因') 表示失败
      validator: (_rule: any, value: any, callback: any, source: any) => {
        if (value != source.password) {
          callback('两次输入的密码不一致')
          return
        }
        callback()
      }
    }
  ],
  username: [
    {
      // 异步校验：返回 Promise，resolve false 或错误字符串表示失败（也可 reject）
      asyncValidator: (_rule: any, value: any): Promise<boolean> => {
        return new Promise<boolean>((resolve) => {
          setTimeout(() => resolve(value != 'admin'), 300)
        })
      },
      message: '该用户名已被占用'
    },
    {
      // 同步校验：返回 false 即失败，文案取 message
      validator: (_rule: any, value: any): boolean => !value.startsWith('vapor'),
      message: '用户名不能以 vapor 开头'
    }
  ]
}
```

## 触发时机

可在单条规则的 `trigger` 或表单 / 表单项的 `validate-trigger` 中配置触发时机（支持单个值或数组如 `['change', 'blur']`），表单默认 `submit`：

- `change`：`v-model` 绑定的数据变化时校验；
- `blur`：控件失焦或选定时校验；
- `submit`：只有调用 `validate` / `validateField` / `submit` 时才校验。

```html
<vp-form v-model="formData" :rules="rules" :validate-trigger="['change', 'blur']">
  ...
</vp-form>
```

内置表单控件（`vp-input`、`vp-textarea`、`vp-number-box`、`vp-code-input`、`vp-select`、`vp-picker`、`vp-datetime-picker`、`vp-calendar`、`vp-cascader`、`vp-slider`、`vp-rate`、`vp-segmented`）放在表单项内会自动在失焦或选定时通知表单项触发 `blur` 校验；开关、单选、多选、上传等控件的值变化由表单项监听绑定数据完成 `change` 校验。自定义控件可注入表单项上下文后手动通知：

```ts
import { VAPOR_FORM_FIELD_KEY } from '@/uni_modules/vapor-ui/utils'

const formItem = inject(VAPOR_FORM_FIELD_KEY, null)

function onCustomInput(value: string) {
  formItem?.onFieldChange(value) // 触发 change 校验
}

function onCustomBlur(value: string) {
  formItem?.onFieldBlur(value) // 触发 blur 校验
}
```

## 错误提示

`error-type` 控制错误展示方式，可传单一字符串或数组同时启用多种（数组包含 `none` 时优先关闭所有提示；传入空数组或非法值时回退为 `message`）：

- `message`（默认）：在控件下方显示红色错误文字；
- `border-bottom`：把表单项底部的边框线染成红色（未开启 `border` 分隔线时单独画一条红线）；
- `toast`：弹出提示消息（第一条错误）；页面已挂载 `<vp-toast />` 时优先以纯文字 `vp-toast` 展示，未挂载时自动回退到 `uni.showToast`；
- `none`：不显示任何错误提示。

```html
<!-- 字符串：单一方式 -->
<vp-form v-model="formData" :rules="rules" error-type="message">
  ...
</vp-form>

<!-- 数组：红字 + toast 同时触发 -->
<vp-form v-model="formData" :rules="rules" :error-type="['message', 'toast']">
  ...
</vp-form>
```

`vp-form-item` 的 `errorMessage` 可手动覆盖错误文案，传 `false` 时不显示错误文字。

## 表单方法

通过 `ref` 调用：

```html
<vp-form ref="formRef" v-model="formData" :rules="rules">
  ...
</vp-form>
```

| 方法 | 说明 |
| --- | --- |
| `validate(keepItem?, callback?)` | 校验整张表单。不传回调时返回 Promise：通过时 resolve 表单数据，失败时 reject 错误数组 |
| `validateField(names?, callback?)` | 校验指定字段，`names` 为字段路径或字段路径数组；不传 `names` 时校验全部已注册字段 |
| `clearValidate(names?)` | 清除指定字段的校验状态，不传时清除全部 |
| `resetFields(names?)` / `reset(names?)` | 将指定字段恢复为表单挂载时的初始值并清除校验状态 |
| `setRules(rules)` | 动态合并规则；传 `null` 清除运行时规则并恢复 `rules` 属性 |
| `setValue(prop, value)` | 设置字段值，字段已注册时同时触发该字段的强制校验 |
| `submit(keepItem?, callback?)` | 校验整表并派发 `submit` 事件 |

`keepItem` 用于保留没有对应表单项、但需要一起提交的字段：

```ts
formRef.value?.validate(['id', 'createdAt'], (errors, data) => {
  // data 中包含已注册字段 + id + createdAt
})
```

## vp-form 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `object` | `null` | 表单数据 |
| `rules` | `Record<string, FormRule \| FormRule[]>` | `{}` | 校验规则表，键为字段路径，值为规则数组 |
| `errorType` | `string \| string[]` | `'message'` | 错误展示方式：`message`（红字）/ `border-bottom`（红下划线）/ `toast`（提示消息）/ `none`（不提示）；数组可同时启用多种 |
| `validateTrigger` | `FormTrigger \| FormTrigger[]` | `'submit'` | 默认校验触发时机（`change` / `blur` / `submit` 或数组） |
| `labelPosition` | `'left' \| 'top'` | `'left'` | 标签位置 |
| `labelWidth` | `number \| string` | `''` | 左布局标签宽度 |
| `labelAlign` | `'left' \| 'center' \| 'right'` | `'left'` | 标签文字对齐 |
| `border` | `boolean` | `false` | 是否显示字段分隔线（末项自动隐藏） |
| `customClass` | `string` | `''` | 根节点样式类 |

## vp-form 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `v-model` | 表单数据变化 | `value: object` |
| `validate` | 校验结果变化（整表/`validateField` 校验返回错误数组，单字段 `change`/`blur` 校验返回单个错误项，通过时为 `null`） | `result: FormIssue \| FormIssue[] \| null` |
| `submit` | 调用 `submit` 方法完成校验 | `{ detail: { value, errors } }` |

## vp-form-item 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `prop` | `string` | `''` | 字段路径，参与校验时必填 |
| `rules` | `FormRule \| FormRule[] \| null` | `null` | 当前字段的规则，覆盖表单上同名字段的规则列表 |
| `required` | `boolean` | `false` | 是否显示红色必填标记 |
| `label` | `string` | `''` | 标签文字 |
| `description` | `string` | `''` | 标签下方的说明文字 |
| `showArrow` | `boolean` | `false` | 左布局行尾是否显示箭头 |
| `border` | `boolean \| null` | `null` | 是否显示底部分隔线；未传时跟随外层 `vp-form` 的 `border` 配置且末项自动隐藏，显式传入可覆盖 |
| `labelWidth` | `number \| string` | `''` | 当前项标签宽度，支持数字 / `px` / `rpx` / `%`；传 `'auto'` 可覆盖外层固定宽度恢复自适应；不设置时跟随表单 |
| `labelAlign` | `'left' \| 'center' \| 'right' \| ''` | `''` | 当前项标签对齐，不设置时跟随表单 |
| `labelPosition` | `'left' \| 'top' \| ''` | `''` | 当前项标签位置，不设置时跟随表单 |
| `validateTrigger` | `FormTrigger \| FormTrigger[] \| ''` | `''` | 当前字段触发时机（`change` / `blur` / `submit` 或数组），不设置时跟随表单 |
| `errorMessage` | `string \| boolean` | `''` | 手动覆盖错误文案（非空时同步联动 `border-bottom` 错误下划线），传 `false` 表示隐藏错误 |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customLabelClass` | `string` | `''` | 标签文字样式类 |
| `customDescriptionClass` | `string` | `''` | 说明文字样式类 |
| `customRequiredClass` | `string` | `''` | 必填标记样式类 |
| `customContentClass` | `string` | `''` | 控件区域样式类 |
| `customErrorMessageClass` | `string` | `''` | 错误文字样式类 |
| `customErrorClass` | `string` | `''` | `border-bottom` 错误下划线样式类（作用于表单项根节点） |

## vp-form-item 方法

通过 `ref` 调用：

| 方法 | 说明 |
| --- | --- |
| `validate(trigger?, force?, notify?)` | 校验当前表单项；`force` 为 `true` 时忽略规则触发时机配置并强制执行全部规则 |
| `clearValidate()` | 清除当前表单项的校验状态和错误信息 |
| `setRules(rules)` | 动态设置当前表单项规则；传 `null` 恢复使用 `rules` 属性 |
| `setValue(value)` | 更新表单模型中当前字段的值（不重复触发 `change` 监听） |
| `onFieldChange(value?, force?)` | 通知表单项值变化并按 `change` 触发校验 |
| `onFieldBlur(value?)` | 通知表单项失焦并按 `blur` 触发校验 |

## vp-form-item 插槽

| 插槽 | 说明 |
| --- | --- |
| `default` | 表单控件内容 |
| `label` | 自定义标签，使用后不再渲染 `label` 属性与必填标记 |

## 说明

- 控件需要在表单项内通过 `v-model` 绑定到表单数据的同一字段，表单项才能读到最新值；只传 `prop` 而不绑定 `v-model` 时无法自动同步控件显示值。
- `change` 触发由表单项监听数据变化完成，不依赖具体控件；`blur` 触发需要控件主动通知，内置输入与选择类控件已自动处理。
- 校验失败项 `FormIssue` 结构为 `{ field, message, fieldValue, path }`；表单组件类型（`FormInstance`、`FormItemInstance`、`FormRule`、`FormRules`、`FormIssue`、`FormTriggerOption`）及 `VAPOR_FORM_FIELD_KEY` 均可直接从 `@/uni_modules/vapor-ui/utils` 导入。
- 错误文案里的 `{label}` 取表单项的 `label`，没有标签时退回字段路径。
- 蒸汽模式仅支持 class 选择器，表单项之间的间距由组件内部 class / margin 控制，未依赖 `gap`（`gap` 在蒸汽模式 5.33+ 支持）。
