import * as mockApi from './mock.js'
import * as realApi from './client.js'

const useMock = import.meta.env.VITE_USE_MOCK === 'true'

const impl = useMock ? mockApi : realApi

export const start = impl.start
export const chat = impl.chat
export const retry = impl.retry
export const getState = impl.getState
export const getStats = impl.getStats

export { ApiError } from './types.js'
