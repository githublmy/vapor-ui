/** 警告提示语义类型（兼容 error 自动归一化为 danger） */
export type AlertType = 'info' | 'primary' | 'success' | 'warning' | 'danger' | 'error'

/** 归一化后的标准语义类型 */
export type NormalizedAlertType = 'info' | 'primary' | 'success' | 'warning' | 'danger'

/** 外观变体：柔和浅底 / 实心强调 / 描边卡片 */
export type AlertVariant = 'soft' | 'solid' | 'outline'
