export const categories = ['General', 'Trabajo', 'Personal', 'Estudios', 'Salud']
export const priorities = ['Baja', 'Media', 'Alta']
export const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const dayNames = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const months = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')

export const fold = (text) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
export const dateKey = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
export const fromKey = (key) => new Date(key + 'T12:00:00')
export function shift(date, days) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}
export const monday = (date) => shift(date, -((date.getDay() + 6) % 7))
export const fmt = (date, options) => new Intl.DateTimeFormat('es-CL', options).format(typeof date === 'string' ? fromKey(date) : date)
export const taskDate = (task) => task.date ? [fmt(task.date, { day: 'numeric', month: 'short' }), task.time].filter(Boolean).join(' · ') : 'Sin fecha'
export const blankTask = () => ({ title: '', date: '', time: '', category: 'General', priority: 'Media', question: '' })
export const sortTasks = (a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.time.localeCompare(b.time) || a.title.localeCompare(b.title)
const validDate = (year, month, day) => {
  const key = [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-')
  return dateKey(fromKey(key)) === key ? key : ''
}

export function extractSchedule(source, today = new Date()) {
  const line = fold(source)
  const dates = new Set()
  let ambiguous = false
  const add = (key) => key ? dates.add(key) : (ambiguous = true)
  let rest = line.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (_, y, m, d) => { add(validDate(y, m, d)); return ' ' })
  rest = rest.replace(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/g, (_, d, m, y) => {
    add(y?.length === 4 ? validDate(y, m, d) : '')
    return ' '
  })
  rest = rest.replace(new RegExp('\\b(\\d{1,2}) de (' + months.join('|') + ')(?: de[l]? (\\d{4}))?\\b', 'g'), (_, d, m, y) => {
    add(y ? validDate(y, months.indexOf(m) + 1, d) : '')
    return ' '
  })
  rest = rest.replace(/\b(?:pasado manana|hoy|manana|ayer|(?:dentro de|en) \d{1,3} dias?)\b/g, (match, at, input) => {
    if (match === 'manana' && /(?:(?:por|de|en) la|esta|la) $/.test(input.slice(0, at))) return match
    const offset = { hoy: 0, manana: 1, 'pasado manana': 2, ayer: -1 }[match] ?? Number(match.match(/\d+/)[0])
    add(dateKey(shift(today, offset)))
    return ' '
  })
  rest = rest.replace(new RegExp('\\b(?:(?:el|este) )?(?:(proximo) )?(' + dayNames.join('|') + ')(?: (proximo|pasado|que viene|de la otra semana))?\\b', 'g'), (_, next, day, qualifier) => {
    const delta = (dayNames.indexOf(day) - today.getDay() + 7) % 7
    if (qualifier === 'pasado') add(dateKey(shift(today, delta ? delta - 7 : -7)))
    else if (qualifier || next) add('')
    else add(delta ? dateKey(shift(today, delta)) : '')
    return ' '
  })
  if (/\b(?:fin de semana|semana que viene|esta semana|la proxima semana|el proximo mes|este mes|mes que viene|pronto|algun dia|el \d{1,2}\b|dentro de|a fin de mes|siguiente semana|en unas? semanas?|despues|mas tarde|esta tarde|esta noche|esta manana|por la (?:manana|tarde|noche)|(?:cada|todos los) |fecha por definir)\b/.test(rest)) ambiguous = true
  const times = [...line.matchAll(/\b(?:a las? )?(\d{1,2}):(\d{2})(?: ?([ap])\.? ?m\.?)?|\ba las? (\d{1,2})(?![\d:])(?: ?([ap])\.? ?m\.?| de la (manana|tarde|noche))?/g)]
  let time = ''
  if (times.length === 1) {
    const [, h, m = '00', suffix, short, shortSuffix, period] = times[0]
    let hour = Number(h || short)
    const meridiem = suffix || shortSuffix || (period && (period === 'manana' ? 'a' : 'p'))
    if (Number(m) > 59 || hour > 23 || (meridiem && (hour < 1 || hour > 12)) || (short && !meridiem && hour >= 1 && hour <= 12)) {
      ambiguous = true
    } else {
      if (meridiem) hour = (hour % 12) + (meridiem === 'p' ? 12 : 0)
      time = String(hour).padStart(2, '0') + ':' + m
    }
  }
  if (dates.size > 1 || times.length > 1 || (time && !dates.size)) ambiguous = true
  return {
    date: dates.size === 1 ? [...dates][0] : '',
    time: dates.size === 1 ? time : '',
    question: ambiguous ? '¿Qué fecha u hora exacta quieres usar? Elige una abajo o guarda sin fecha.' : '',
  }
}

const categoryRules = {
  Trabajo: /\b(cliente|reunion|equipo|informe|proyecto|correo|presentacion|presupuesto)\b/,
  Salud: /\b(medico|dentista|ejercicio|gimnasio|control|medicamento)\b/,
  Estudios: /\b(estudiar|examen|clase|universidad|colegio|prueba)\b/,
  Personal: /\b(comprar|supermercado|casa|familia|amigos|cumpleanos|ropa)\b/,
}
const action = 'enviar|llamar|comprar|preparar|revisar|entregar|estudiar|agendar|pagar|terminar|ir|hacer|leer|escribir|confirmar|reservar|buscar|pedir|hablar|recoger|llevar|organizar|limpiar|correr|renovar|encontrar|responder|actualizar|presentar|trabajar|programar|asistir|tengo que'
export function extractLocal(input, today = new Date()) {
  const separator = new RegExp('[;\\n]+|[.!?]+(?=\\s+[A-ZÁÉÍÓÚÑ]|$)|(?:,\\s*|\\s+y\\s+)(?=(?:(?:hoy|mañana|pasado mañana)\\s+)?(?:' + action + ')\\b)|,\\s+luego\\s+', 'iu')
  return input.split(separator).flatMap((source) => {
    source = source.trim().replace(/^[-•]\s*/, '')
    const line = fold(source)
    const isTask = new RegExp('\\b(?:' + action + '|reunion|cita|turno|clase|examen|llamada|pendiente)\\b').test(line) || /^(?:necesito|debo|quiero|recordar|recuerdame|anota)\s+\S/.test(line)
    if (!isTask || /^(?:no (?:tengo|necesito|debo|quiero|hay)|si |quizas |tal vez |puede que )/.test(line) || source.endsWith('?')) return []
    const title = source.replace(/^(?:recuérdame(?: que)?|recordar|anota(?: que)?|tengo que|necesito|debo|quiero)\s+/i, '').trim()
    if (!title) return []
    return [{
      title: title[0].toUpperCase() + title.slice(1),
      category: Object.keys(categoryRules).find((name) => categoryRules[name].test(line)) || 'General',
      priority: /\b(sin prisa|prioridad baja|no urgente)\b/.test(line) ? 'Baja' : /\b(urgente|prioridad alta|importante)\b/.test(line) ? 'Alta' : 'Media',
      ...extractSchedule(source, today),
    }]
  })
}

export async function extractTasks(text, useCloud) {
  const today = new Date()
  if (useCloud) {
    try {
      const response = await fetch('/api/extract', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }), signal: AbortSignal.timeout(14000),
      })
      if (!response.ok) throw new Error('Servicio no disponible')
      const { tasks } = await response.json()
      if (!Array.isArray(tasks)) throw new Error('Respuesta inválida')
      const drafts = tasks.map(({ title, source, category, priority }) => {
        if (typeof title !== 'string' || !title.trim() || typeof source !== 'string' || !source.trim() || !text.includes(source)) throw new Error('Tarea sin fragmento de origen')
        return {
          title: title.trim(), category: categories.includes(category) ? category : 'General',
          priority: priorities.includes(priority) ? priority : 'Media', ...extractSchedule(source, today),
        }
      })
      return { drafts, notice: '' }
    } catch {
      return { drafts: extractLocal(text, today), notice: 'La IA en línea no está disponible. Se usó la extracción local.' }
    }
  }
  return { drafts: extractLocal(text, today), notice: '' }
}
