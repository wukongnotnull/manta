export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
export const url = (path = '') => base + path.replace(/^\/+/, '')
export const repo = 'https://github.com/wukongnotnull/manta'
export const edition = import.meta.env.PUBLIC_EDITION || '开发预览'
export const revision = import.meta.env.PUBLIC_REVISION || 'main'
export const stable = /^v\d+\.\d+\.\d+$/.test(edition)
