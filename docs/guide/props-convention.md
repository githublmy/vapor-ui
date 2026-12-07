# 属性传值约定

## 数值型属性要用 `:` 绑定

Vue 的静态属性传的是字符串，`hover-stay-time="100"` 传进去的是 `"100"`，与声明为 `number` 的属性类型不符，会触发 `Invalid prop: type check failed` 警告：

```html
<!-- 正确 -->
<vp-input :label-width="64" :maxlength="20"></vp-input>

<!-- 错误：字符串入参 -->
<vp-input label-width="64" maxlength="20"></vp-input>
```

`vp-input` 的 `labelWidth` 已兼容数字字符串（内部统一转成数字），其余数值属性（`hoverStayTime` / `maxlength` / `indentWidth` / `rowHeight` / `defaultExpandLevel` 等）仍需用 `:` 绑定。

## 布尔属性用简写

布尔属性为 `true` 时只写属性名，不要写 `="true"` 或 `:xxx="true"`：

```html
<!-- 推荐 -->
<vp-input v-model="value" clearable />
<vp-cell title="昵称" is-link hover @click="edit" />

<!-- 不推荐 -->
<vp-input v-model="value" clearable="true" />
<vp-cell title="昵称" :is-link="true" hover @click="edit" />
```

需要显式传 `false` 时（属性默认值为 `true`）仍用 `:` 绑定：

```html
<vp-tag :plain="false">实心标签</vp-tag>
```

## 默认值不用显式传

组件属性都有默认值，默认值不需要重复写，例如 `vp-button` 的 `type` 默认 `primary`、`size` 默认 `medium`、`variant` 默认 `solid`，`vp-card` 的 `border` 默认开启：

```html
<!-- 推荐 -->
<vp-button>保存</vp-button>
<vp-card title="标题">内容</vp-card>

<!-- 不推荐 -->
<vp-button type="primary" size="medium" variant="solid">保存</vp-button>
<vp-card title="标题" border>内容</vp-card>
```

组件文档里的「类型 / 尺寸 / 变体」对照示例会逐个列出可选值，属于演示需要；正常页面无需照搬。

## 枚举值有代码提示

`type` / `size` / `variant` / `direction` / `selectableType` 这类固定取值的属性已声明为字面量联合类型，在 HBuilderX 中输入属性值时会提示可选值：

```html
<!-- 输入 size=" 后会提示 mini / small / medium / large -->
<vp-input v-model="value" size="small" />

<!-- 输入 type=" 后会提示 text / number / digit / idcard / tel / email / url / search / nickname -->
<vp-input v-model="value" type="number" />
```

如果输入时没有提示，可尝试重新编译项目或重启 HBuilderX，让 IDE 重新读取组件类型。

## 尺寸类属性与单位

支持带单位的写法，数字按像素处理、带单位的字符串原样透传给 CSS：

```html
<!-- 四种写法都可用 -->
<vp-input label="用户名" :label-width="64" />    <!-- 64px -->
<vp-input label="用户名" label-width="64px" />    <!-- 64px -->
<vp-input label="用户名" label-width="30%" />      <!-- 百分比 -->
<vp-input label="用户名" label-width="300rpx" />   <!-- rpx -->
```

单位支持取决于平台 CSS 实现。App 端实测：`px` / `%` / `rpx` 均生效（`300rpx` 在 360px 逻辑宽度的设备上等于 144px，符合「750rpx = 屏幕宽度」）；`em` / `rem` 等相对单位在 App 端未验证。百分比宽度相对容器可用宽度计算。
