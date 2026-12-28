/**
 * vp-share-sheet 分享面板纯逻辑
 *
 * 抽离一维/二维选项数组归一化、常用分享渠道内置图标与品牌底色预设解析、
 * 可点击态判定及索引定位，确保零重复与便于回归验证。
 */

import type {
	ResolvedShareSheetVisual,
	ShareSheetOption,
	ShareSheetOptionsInput,
	ShareSheetPresetIcon
} from './types'

type PresetStyle = {
	iconName : string
	iconColor : string
	bgColor : string
}

/**
 * 常用分享渠道预设（均映射至 vp-icon 内置字形表）：
 *   - 第三方社交平台保留识别品牌色（wechat / moments / qq / weibo）；
 *   - 系统工具动作（link / poster / qrcode / download / more）退居静默中性抬升表面，
 *     避免彩虹色块抢占视觉焦点，同时深浅色自动自适应。
 */
export const SHARE_SHEET_PRESETS : Record<ShareSheetPresetIcon, PresetStyle> = {
	wechat: {
		iconName: 'wechat-fill',
		iconColor: '#ffffff',
		bgColor: '#07c160'
	},
	moments: {
		iconName: 'compass-fill',
		iconColor: '#ffffff',
		bgColor: '#10b981'
	},
	qq: {
		iconName: 'QQ',
		iconColor: '#ffffff',
		bgColor: '#12b7f5'
	},
	weibo: {
		iconName: 'weibo',
		iconColor: '#ffffff',
		bgColor: '#e6162d'
	},
	link: {
		iconName: 'link',
		iconColor: '',
		bgColor: ''
	},
	poster: {
		iconName: 'file-image',
		iconColor: '',
		bgColor: ''
	},
	qrcode: {
		iconName: 'qrcode',
		iconColor: '',
		bgColor: ''
	},
	download: {
		iconName: 'download',
		iconColor: '',
		bgColor: ''
	},
	more: {
		iconName: 'ellipsis',
		iconColor: '',
		bgColor: ''
	}
}

/**
 * 归一化一维 / 二维选项列表为二维分组行数组：
 *   - 空值或空数组返回 []；
 *   - 元素为数组时按多行分组过滤空行；
 *   - 元素为对象时包装为单行二维数组。
 */
export function normalizeShareSheetRows(options : ShareSheetOptionsInput | null | undefined) : ShareSheetOption[][] {
	if (!Array.isArray(options) || options.length == 0) {
		return []
	}
	const isMultiRow = Array.isArray(options[0])
	if (isMultiRow) {
		const rows : ShareSheetOption[][] = []
		for (let i = 0; i < options.length; i++) {
			const row = options[i]
			if (Array.isArray(row) && row.length > 0) {
				const validRow = row.filter((item) => item != null && typeof item == 'object')
				if (validRow.length > 0) {
					rows.push(validRow)
				}
			}
		}
		return rows
	}
	const singleRow = (options as ShareSheetOption[]).filter((item) => item != null && typeof item == 'object')
	return singleRow.length > 0 ? [singleRow] : []
}

/**
 * 解析单个分享渠道的图标与圆形底块样式
 */
export function resolveShareSheetVisual(option : ShareSheetOption) : ResolvedShareSheetVisual {
	const image = typeof option.image == 'string' ? option.image.trim() : ''
	const rawIcon = typeof option.icon == 'string' ? option.icon.trim() : ''
	const customColor = typeof option.iconColor == 'string' ? option.iconColor.trim() : ''
	const customBg = typeof option.bgColor == 'string' ? option.bgColor.trim() : ''

	if (image != '') {
		return {
			image,
			iconName: '',
			iconColor: customColor,
			bgColor: customBg,
			isPreset: false
		}
	}

	if (rawIcon != '' && Object.prototype.hasOwnProperty.call(SHARE_SHEET_PRESETS, rawIcon)) {
		const preset = SHARE_SHEET_PRESETS[rawIcon as ShareSheetPresetIcon]
		return {
			image: '',
			iconName: preset.iconName,
			iconColor: customColor != '' ? customColor : preset.iconColor,
			bgColor: customBg != '' ? customBg : preset.bgColor,
			isPreset: true
		}
	}

	return {
		image: '',
		iconName: rawIcon != '' ? rawIcon : 'share',
		iconColor: customColor,
		bgColor: customBg,
		isPreset: false
	}
}

/** 判断渠道项是否可点击 */
export function isShareSheetOptionClickable(option : ShareSheetOption | null | undefined) : boolean {
	return option != null && option.disabled !== true
}

/** 判断分组行内是否存在带副说明的渠道项（为横向滚动容器提供确定高度，避免微信小程序 enhanced scroll-view 高度塌陷） */
export function hasShareSheetRowDescription(row : ShareSheetOption[]) : boolean {
	for (let i = 0; i < row.length; i++) {
		const desc = row[i].description
		if (desc != null && desc.trim() != '') {
			return true
		}
	}
	return false
}

/** 计算多行场景下的全局线性序号 */
export function computeShareSheetFlatIndex(rows : ShareSheetOption[][], rowIndex : number, colIndex : number) : number {
	let offset = 0
	for (let r = 0; r < rowIndex && r < rows.length; r++) {
		offset += rows[r].length
	}
	return offset + colIndex
}
