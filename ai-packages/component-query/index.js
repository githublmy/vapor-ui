/**
 * componentQuery 技能的原子接口清单。
 * 说明：本目录只能写原生微信小程序代码（CommonJS），不能用 Vue / uvue。
 */
const listComponents = require('./apis/list-components.js')

// createSkill 的路径必须与 manifest.json 中 agent.skills[].path 完全一致
const skill = wx.modelContext.createSkill('ai-packages/component-query')

skill.registerAPI('listComponents', listComponents)
