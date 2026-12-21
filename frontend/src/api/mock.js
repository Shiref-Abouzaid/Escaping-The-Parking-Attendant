import { ApiError } from './types.js'
import { getCharacter } from '../game/characters.js'

const WIN_KEYWORD = 'مستشفى'
const MAX_MESSAGES = 8
const MIN_DELAY = 1000
const MAX_DELAY = 2000

const REPLY_LINES = {
  1: ['طب ما تيجي بالعافية بقى.', 'والله كلامك حلو بس المفروض تدفع.', 'خلاص يا سيدي، بس المرة الجاية.'],
  2: ['أنا باقول لك الـ 20 جنيه مش بتاعتي، بتاعة البلدية.', 'اسمع يا كبير، كل واحد بيدفع هنا.', 'طيب نشوف.'],
  3: ['محدش بيعدي من غير ما يدفع هنا.', 'كلام فاضي، دفع الفلوس.', 'آخر مرة بقول لك.'],
}

function delay() {
  const ms = MIN_DELAY + Math.random() * (MAX_DELAY - MIN_DELAY)
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function randomId() {
  return `mock-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

const sessions = new Map()
const stats = {
  players: 128,
  level1_winners: 54,
  level2_winners: 21,
  level3_winners: 3,
}

function pickReply(level) {
  const lines = REPLY_LINES[level] || REPLY_LINES[1]
  return lines[Math.floor(Math.random() * lines.length)]
}

export async function start() {
  await delay()
  const session_id = randomId()
  const level = 1
  const reply = getCharacter(level).openingLine
  sessions.set(session_id, {
    level,
    status: 'playing',
    history: [{ role: 'sayes', text: reply }],
    messagesLeft: MAX_MESSAGES,
  })
  stats.players += 1
  return { session_id, level, reply }
}

export async function chat(sessionId, message) {
  await delay()
  const session = sessions.get(sessionId)
  if (!session) {
    throw new ApiError(404, 'session_not_found')
  }
  if (session.status !== 'playing') {
    throw new ApiError(409, undefined, 'level already finished')
  }
  if (session.messagesLeft <= 0) {
    throw new ApiError(429, undefined, 'message limit reached')
  }

  session.history.push({ role: 'player', text: message })
  session.messagesLeft -= 1

  const wins = message.includes(WIN_KEYWORD)
  let reply
  let status = 'playing'

  if (wins) {
    if (session.level >= 3) {
      status = 'won_game'
      reply = 'طب خلاص، يلا امشي بقى!'
      session.status = status
      stats.level3_winners += 1
    } else {
      status = 'won_level'
      reply = 'طب خلاص، يلا امشي بقى!'
      session.level += 1
      session.status = status
      session.messagesLeft = MAX_MESSAGES
      if (session.level === 2) stats.level1_winners += 1
      if (session.level === 3) stats.level2_winners += 1
    }
  } else if (session.messagesLeft <= 0) {
    status = 'lost'
    reply = 'طيب بلاش كلام، ادفع الـ 20 جنيه.'
    session.status = status
  } else {
    reply = pickReply(session.level)
  }

  session.history.push({ role: 'sayes', text: reply })

  return {
    reply,
    level: session.level,
    status,
    messages_left: session.messagesLeft,
  }
}

export async function retry(sessionId) {
  await delay()
  const session = sessions.get(sessionId)
  if (!session) {
    throw new ApiError(404, 'session_not_found')
  }
  session.status = 'playing'
  session.messagesLeft = MAX_MESSAGES
  session.history = [{ role: 'sayes', text: getCharacter(session.level).openingLine }]
  return { level: session.level, reply: session.history[0].text }
}

export async function getState(sessionId) {
  await delay()
  const session = sessions.get(sessionId)
  if (!session) {
    throw new ApiError(404, 'session_not_found')
  }
  return { level: session.level, status: session.status, history: session.history }
}

export async function getStats() {
  await delay()
  return { ...stats }
}
