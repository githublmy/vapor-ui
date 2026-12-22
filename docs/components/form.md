---
pageClass: has-phone-preview
---

# Form 表单

表单容器与表单项：`vp-form` 通过 `v-model` 收集整份表单数据，`vp-form-item` 负责字段路径、标签布局与错误展示。规则由表单项自行解析执行，支持必填、格式、范围、长度、正则与自定义校验函数。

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
  name: {
    rules: [{ required: true, errorMessage: '请输入姓名' }]
  },
  email: {
    rules: [
      { required: true, errorMessage: '请输入邮箱' },
      { format: 'email', errorMessage: '邮箱格式不正确' }
    ]
  }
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

路径数组写法（`['users', 0, 'name']`）可用于 `validateField`、`clearValidate`、`resetFields` 等方法的入参。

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

`label-width` 支持数字（按 px）与带单位的字符串（`"76px"` / `"30%"` / `"160rpx"`）。`description` 用于在标签下方补充说明，`show-arrow` 在左布局的行尾显示箭头：

```html
<vp-form-item label="简介" prop="bio" description="选填，最多 60 字">
  <vp-textarea v-model="formData.bio" />
</vp-form-item>

<vp-form-item label="所在城市" prop="city" show-arrow>
  ...
</vp-form-item>
```

## 校验规则

规则可以写在 `vp-form` 的 `rules` 上，也可以写在 `vp-form-item` 的 `rules` 上。表单项的规则会替换表单上同名字段的规则列表，但保留规则组里的 `label`。

### 规则组写法

```ts
const rules = {
  // 只写规则数组
  name: [{ required: true, errorMessage: '请输入姓名' }],

  // 规则组：可指定文案里的字段名与触发时机
  email: {
    label: '邮箱',
    validateTrigger: 'blur',
    rules: [
      { required: true, errorMessage: '{label}不能为空' },
      { format: 'email', errorMessage: '{label}格式不正确' }
    ]
  }
}
```

### 支持的规则

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `required` | `boolean` | 是否必填 |
| `format` | `string` | 格式 / 类型校验，见下表 |
| `arrayType` | `string` | 数组元素类型，取值同 `format` |
| `range` | `any[]` | 值必须命中数组中的某一项；值为数组时要求每个元素都命中 |
| `pattern` | `string \| RegExp` | 正则校验，仅对字符串值生效 |
| `minimum` / `maximum` | `number` | 数值范围 |
| `exclusiveMinimum` / `exclusiveMaximum` | `boolean` | 是否排除边界值 |
| `minLength` / `maxLength` | `number` | 字符串或数组长度范围 |
| `errorMessage` | `string` | 失败文案，支持 `{label}` `{minLength}` `{maxLength}` `{minimum}` `{maximum}` 占位符 |
| `message` | `string` | `errorMessage` 的别名 |
| `trigger` / `validateTrigger` | `'bind' \| 'blur' \| 'submit'` | 单条规则的触发时机 |
| `validateExpression` | `(value, allData, now) => boolean` | 自定义校验表达式，返回 `false` 表示校验失败 |
| `validateFunction` | `(rule, value, allData, callback) => any` | 返回 `false` / 字符串或调用 `callback('原因')` 表示失败；返回 Promise 时以 resolve 结果为准 |

`format` 可选值：

| 取值 | 说明 |
| --- | --- |
| `string` / `password` | 字符串 |
| `number` / `double` / `long` | 数字，兼容输入框常见的数字字符串 |
| `int` / `integer` | 整数 |
| `float` | 小数 |
| `boolean` / `bool` | 布尔值 |
| `array` | 数组 |
| `object` | 普通对象 |
| `email` | 邮箱 |
| `url` | URL |
| `idcard` | 身份证号 |
| `date` | 日期 |
| `timestamp` | 时间戳 |
| `url-https` | 必须为 `https://` 开头 |
| `url-scheme` | 包含 `://` |
| `url-web` | `http://` 或 `https://` 开头 |

### 自定义校验

```ts
const rules = {
  agree: {
    rules: [
      {
        // 开关类字段没有「空值」概念，用函数判断是否真的勾选
        validateFunction: (rule: any, value: any): boolean => value == true,
        errorMessage: '请先阅读并同意用户协议'
      }
    ]
  },
  confirmPassword: {
    rules: [
      {
        // 同步回调写法：callback('原因') 表示失败
        validateFunction: (rule: any, value: any, allData: any, callback: any) => {
          if (value != allData.password) {
            callback('两次输入的密码不一致')
            return false
          }
          return true
        }
      }
    ]
  },
  username: {
    rules: [
      {
        // 异步校验：返回 Promise，resolve false 表示失败（也可以 reject 一个原因）
        validateFunction: (rule: any, value: any): Promise<boolean> => {
          return new Promise<boolean>((resolve) => {
            setTimeout(() => resolve(value != 'admin'), 300)
          })
        },
        errorMessage: '该用户名已被占用'
      },
      {
        // 自定义校验表达式：同步返回 false 即失败，文案取 errorMessage
        // 入参为 (value, allData, now)，value 是字段当前值
        validateExpression: (value: any): boolean => !value.startsWith('vapor'),
        errorMessage: '用户名不能以 vapor 开头'
      }
    ]
  }
}
```

## 触发时机

`validate-trigger` 控制字段在什么时候校验，默认 `submit`：

- `bind`：`v-model` 绑定的数据变化时校验；
- `blur`：控件失焦时校验；
- `submit`：只有调用 `validate` / `validateField` / `submit` 时才校验。

```html
<vp-form v-model="formData" :rules="rules" validate-trigger="blur">
  ...
</vp-form>
```

`vp-input` / `vp-textarea` 放在表单项内会自动在失焦时通知表单项；其他控件（开关、单选、多选等）没有失焦概念，值变化时由表单项监听数据变化完成 `bind` 校验。自定义控件可注入表单项上下文后手动通知：

```ts
import { VAPOR_FORM_FIELD_KEY } from '@/uni_modules/vapor-ui/utils/form'

const formItem = inject(VAPOR_FORM_FIELD_KEY, null)

function onCustomInput(value: string) {
  formItem?.onFieldChange(value) // 触发 bind 校验
}

function onCustomBlur(value: string) {
  formItem?.onFieldBlur(value) // 触发 blur 校验
}
```

## 错误提示

`error-type` 控制错误展示方式，可传单一字符串或数组同时启用多种：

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
| `validateField(names?, callback?)` | 校验指定字段，`names` 为字段路径或字段路径数组 |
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
| `rules` | `object` | `{}` | 校验规则表，键为字段路径 |
| `errorType` | `string \| string[]` | `'message'` | 错误展示方式：`message`（红字）/ `border-bottom`（红下划线）/ `toast`（提示消息）/ `none`（不提示）；数组可同时启用多种 |
| `validateTrigger` | `'bind' \| 'blur' \| 'submit'` | `'submit'` | 默认校验触发时机 |
| `labelPosition` | `'left' \| 'top'` | `'left'` | 标签位置 |
| `labelWidth` | `number \| string` | `''` | 左布局标签宽度 |
| `labelAlign` | `'left' \| 'center' \| 'right'` | `'left'` | 标签文字对齐 |
| `border` | `boolean` | `false` | 是否显示字段分隔线（末项自动隐藏） |
| `customClass` | `string` | `''` | 根节点样式类 |

## vp-form 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `v-model` | 表单数据变化 | `value: object` |
| `validate` | 校验结果变化 | `result: 错误数组 \| null` |
| `submit` | 调用 `submit` 方法完成校验 | `{ detail: { value, errors } }` |

## vp-form-item 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `prop` | `string` | `''` | 字段路径，参与校验时必填 |
| `rules` | `array` | `null` | 当前字段的规则，覆盖表单上同名字段的规则列表 |
| `required` | `boolean` | `false` | 是否显示红色必填标记 |
| `label` | `string` | `''` | 标签文字 |
| `description` | `string` | `''` | 标签下方的说明文字 |
| `showArrow` | `boolean` | `false` | 左布局行尾是否显示箭头 |
| `border` | `boolean \| null` | `null` | 是否显示底部分隔线；未传时跟随外层 `vp-form` 的 `border` 配置且末项自动隐藏，显式传入可覆盖 |
| `labelWidth` | `number \| string` | `''` | 当前项标签宽度，不设置时跟随表单 |
| `labelAlign` | `'left' \| 'center' \| 'right' \| ''` | `''` | 当前项标签对齐，不设置时跟随表单 |
| `labelPosition` | `'left' \| 'top' \| ''` | `''` | 当前项标签位置，不设置时跟随表单 |
| `validateTrigger` | `'bind' \| 'blur' \| 'submit' \| ''` | `''` | 当前字段触发时机，不设置时跟随表单 |
| `errorMessage` | `string \| boolean` | `''` | 手动覆盖错误文案，`false` 表示不显示 |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customLabelClass` | `string` | `''` | 标签文字样式类 |
| `customDescriptionClass` | `string` | `''` | 说明文字样式类 |
| `customRequiredClass` | `string` | `''` | 必填标记样式类 |
| `customContentClass` | `string` | `''` | 控件区域样式类 |
| `customErrorMessageClass` | `string` | `''` | 错误文字样式类 |
| `customErrorClass` | `string` | `''` | `border-bottom` 错误下划线样式类（作用于表单项根节点） |

## vp-form-item 插槽

| 插槽 | 说明 |
| --- | --- |
| `default` | 表单控件内容 |
| `label` | 自定义标签，使用后不再渲染 `label` 属性与必填标记 |

## 说明

- 控件需要在表单项内通过 `v-model` 绑定到表单数据的同一字段，表单项才能读到最新值；只传 `prop` 而不绑定 `v-model` 时无法自动同步控件显示值。
- `bind` 触发由表单项监听数据变化完成，不依赖具体控件；`blur` 触发需要控件主动通知，内置的 `vp-input` / `vp-textarea` 已自动处理。
- 错误文案里的 `{label}` 取表单项的 `label`，没有标签时退回字段路径。
- 蒸汽模式仅支持 class 选择器，表单项之间的间距由组件内部 class / margin 控制，未依赖 `gap`（`gap` 在蒸汽模式 5.33+ 支持）。
