import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Activity, ArrowDown, ArrowRight, AudioLines, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronLeft, ChevronRight, CircleCheck, ClipboardList, Clock3, History, LayoutDashboard, ListTodo, Mic, Pencil, Plus, Settings, Sparkles, Square, Target, Trash2, X } from 'lucide-react'
import { blankTask, categories, dateKey, extractTasks, fmt, monday, priorities, shift, sortTasks, taskDate, weekdays } from './domain'
import './style.css'

const pages = [
  ['Dashboard', LayoutDashboard], ['Asistente IA', Sparkles], ['Mis tareas', ListTodo],
  ['Calendario', CalendarDays], ['Historial', History], ['Estadísticas', ChartNoAxesColumnIncreasing], ['Configuración', Settings],
]
const empty = { tasks: [], history: [], name: '', locale: 'es-CL', cloud: false }
const storageKey = 'habla-y-organiza-v1'
function readData() {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(storageKey)) } }
  catch { return empty }
}

function App() {
  const [data, setData] = useState(readData)
  const [page, setPage] = useState('Dashboard')
  const [editor, setEditor] = useState(null)
  const [removal, setRemoval] = useState(null)
  const [notice, setNotice] = useState('')
  const current = useRef(data)
  const { tasks, history } = data
  const completed = tasks.filter((task) => task.completedAt)
  const today = new Date()
  const todayKey = dateKey(today)
  const week = Array.from({ length: 7 }, (_, index) => shift(monday(today), index))
  const counts = week.map((day) => completed.filter((task) => task.completedAt === dateKey(day)).length)
  const percent = tasks.length ? Math.round(100 * completed.length / tasks.length) : 0
  const upcoming = tasks.filter((task) => !task.completedAt && task.date && task.date >= todayKey).sort(sortTasks)
  const name = data.name || 'Mi espacio'

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  function update(transform) {
    const next = transform(current.current)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      current.current = next
      setData(next)
      return true
    } catch {
      setNotice('No se pudo guardar en este navegador.')
      return false
    }
  }

  function saveTasks(drafts, source) {
    const saved = drafts.map(({ question, ...task }) => ({
      ...task, title: task.title.trim(), id: task.id || crypto.randomUUID(), completedAt: task.completedAt || '',
    }))
    const ok = update((previous) => {
      const next = new Map(previous.tasks.map((task) => [task.id, task]))
      saved.forEach((task) => next.set(task.id, task))
      return {
        ...previous, tasks: [...next.values()],
        history: source ? [{ id: crypto.randomUUID(), at: new Date().toISOString(), source, titles: saved.map((task) => task.title) }, ...previous.history] : previous.history,
      }
    })
    if (ok) setNotice(saved.length === 1 ? 'Tarea guardada' : saved.length + ' tareas guardadas')
    return ok
  }

  function toggle(id) {
    update((previous) => ({ ...previous, tasks: previous.tasks.map((task) => task.id === id ? { ...task, completedAt: task.completedAt ? '' : dateKey() } : task) }))
  }

  function remove() {
    if (update((previous) => ({ ...previous, tasks: previous.tasks.filter((task) => task.id !== removal.id) }))) {
      setRemoval(null)
      setNotice('Tarea eliminada')
    }
  }

  return <div className="shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => setPage('Dashboard')}><span className="brand-icon"><AudioLines size={22} /></span><span>Habla y Organiza<small>ESPACIO PERSONAL</small></span></button>
      <nav aria-label="Navegación principal">
        <p className="nav-label">ESPACIO DE TRABAJO</p>
        {pages.slice(0, -1).map(([label, Icon]) => <button key={label} className={page === label ? 'nav active' : 'nav'} aria-current={page === label ? 'page' : undefined} onClick={() => setPage(label)}><Icon size={19} />{label}</button>)}
      </nav>
      <div className="sidebar-bottom">
        <button className={page === 'Configuración' ? 'nav active' : 'nav'} aria-current={page === 'Configuración' ? 'page' : undefined} onClick={() => setPage('Configuración')}><Settings size={19} />Configuración</button>
        <button className="profile" onClick={() => setPage('Configuración')}><span className="avatar">{name.slice(0, 1).toUpperCase()}</span><span>{name}<small>Perfil local</small></span><ChevronRight size={15} className="profile-arrow" /></button>
      </div>
    </aside>
    <main>
      <header className="topbar"><span className="breadcrumb"><span>Espacio personal</span><ChevronRight size={15} /><b>{page}</b></span><button className="button secondary compact" onClick={() => setEditor(blankTask())}><Plus size={17} /> Nueva tarea</button></header>
      <div className="content">
        {page === 'Dashboard' && <>
          <div className="page-heading"><div><h1>Dashboard</h1><p>Tu espacio para organizar el día.</p></div><span className="date-pill"><CalendarDays size={16} />{fmt(today, { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
          <section className="hero">
            <div className="hero-art" aria-hidden="true"><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="orbit orbit-three" /><span className="planet" /><Sparkles className="star star-one" size={23} /><Sparkles className="star star-two" size={14} /><i /><i /><i /></div>
            <div className="hero-copy"><span className="hero-label"><Sparkles size={14} /> ASISTENTE IA</span><h2>{data.name ? 'Hola, ' + data.name : 'Hola, organicemos tu día'}</h2><p>Habla o escribe tus pendientes y conviértelos en tareas.</p><button className="button primary" onClick={() => setPage('Asistente IA')}><Mic size={17} /> Abrir asistente <ArrowRight size={16} /></button></div>
          </section>
          <div className="metric-grid">
            <Metric icon={ClipboardList} tone="violet" label="Tareas pendientes" value={tasks.length - completed.length} detail="Por completar" />
            <Metric icon={CircleCheck} tone="green" label="Tareas completadas" value={completed.length} detail="Marcadas como hechas" />
            <Metric icon={Target} tone="blue" label="Cumplimiento" value={percent + '%'} detail="De todas tus tareas" />
          </div>
          <div className="dashboard-grid">
            <Weekly week={week} counts={counts} todayKey={todayKey} />
            <section className="panel upcoming"><div className="panel-heading"><div><h2>Próximos compromisos</h2><p>Tareas con fecha pendiente</p></div><span className="tile violet"><CalendarDays size={19} /></span></div>
              {upcoming.length ? <ul className="upcoming-list">{upcoming.slice(0, 4).map((task) => <li key={task.id}><button onClick={() => setEditor(task)}><span>{task.title}</span><small>{taskDate(task)}</small></button></li>)}</ul> : <div className="upcoming-empty"><div className="empty-icon"><CalendarDays size={24} /></div><strong>Sin compromisos próximos</strong><p>Las tareas con fecha aparecerán aquí.</p></div>}
              <button className="text-button upcoming-link" onClick={() => setPage('Calendario')}>Ver calendario <ArrowRight size={16} /></button>
            </section>
          </div>
        </>}
        {page === 'Asistente IA' && <Assistant locale={data.locale} cloud={data.cloud} saveTasks={saveTasks} openTasks={() => setPage('Mis tareas')} />}
        {page === 'Mis tareas' && <TaskList tasks={tasks} toggle={toggle} edit={setEditor} remove={setRemoval} create={() => setEditor(blankTask())} />}
        {page === 'Calendario' && <Calendar tasks={tasks} edit={setEditor} />}
        {page === 'Historial' && <><Heading title="Historial" description="Tareas guardadas desde el asistente." /><section className="panel history">{history.length ? history.map((event) => <article key={event.id}><span className="tile violet"><History size={19} /></span><div><small>{new Date(event.at).toLocaleString('es-CL')}</small><h3>{event.source}</h3><ul>{event.titles.map((title, index) => <li key={index}>{title}</li>)}</ul></div></article>) : <Empty icon={History} title="Todavía no hay actividad" description="Las tareas que guardes desde el asistente aparecerán aquí." />}</section></>}
        {page === 'Estadísticas' && <><Heading title="Estadísticas" description="Revisa el avance de tus tareas." /><div className="metric-grid"><Metric icon={CircleCheck} tone="green" label="Tareas completadas" value={completed.length} detail="En todo el periodo" /><Metric icon={Target} tone="blue" label="Cumplimiento" value={percent + '%'} detail="De todas tus tareas" /><Metric icon={Activity} tone="violet" label="Completadas esta semana" value={counts.reduce((total, count) => total + count, 0)} detail="Desde el lunes" /></div><Weekly week={week} counts={counts} todayKey={todayKey} /></>}
        {page === 'Configuración' && <Preferences data={data} save={(values) => { if (update((previous) => ({ ...previous, ...values }))) setNotice('Configuración guardada') }} />}
      </div>
    </main>
    {editor && <Modal title={editor.id ? 'Editar tarea' : 'Nueva tarea'} close={() => setEditor(null)}><form onSubmit={(event) => { event.preventDefault(); if (editor.title.trim() && saveTasks([editor])) setEditor(null) }}><TaskFields task={editor} change={setEditor} /><div className="actions"><button type="button" className="button secondary" onClick={() => setEditor(null)}>Cancelar</button><button className="button primary" disabled={!editor.title.trim()}>Guardar tarea</button></div></form></Modal>}
    {removal && <Modal title="Eliminar tarea" close={() => setRemoval(null)}><p>¿Quieres eliminar «{removal.title}»?</p><div className="actions"><button className="button secondary" onClick={() => setRemoval(null)}>Cancelar</button><button className="button danger" onClick={remove}>Eliminar</button></div></Modal>}
    <div className="toast-slot" role="status">{notice && <div className="toast">{notice}</div>}</div>
  </div>
}

function Heading({ title, description }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div></div>
}

function Metric({ icon: Icon, tone, label, value, detail }) {
  return <section className="panel metric"><span className={'tile ' + tone}><Icon size={19} /></span><div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div></section>
}

function Weekly({ week, counts, todayKey }) {
  const yMax = Math.max(1, Math.ceil(Math.max(...counts) / 4)) * 4
  return <section className="panel weekly">
    <div className="panel-heading"><div><h2>Progreso semanal</h2><p>Tareas completadas por día</p></div><span className="period">{fmt(week[0], { day: 'numeric', month: 'short' })} – {fmt(week[6], { day: 'numeric', month: 'short' })}</span></div>
    <div className="chart" role="img" aria-label={counts.map((count, index) => weekdays[index] + ' ' + count).join(', ')}>
      <div className="gridlines" aria-hidden="true">{[yMax, Math.round(yMax * .75), Math.round(yMax * .5), Math.round(yMax * .25), 0].map((value, index) => <span key={index}><label>{value}</label></span>)}</div>
      <div className="bars" aria-hidden="true">{week.map((day, index) => <div className={dateKey(day) === todayKey ? 'bar-column current' : 'bar-column'} key={dateKey(day)}><div title={counts[index] + ' tareas'} className="bar" style={{ height: counts[index] ? (100 * counts[index] / yMax) + '%' : '3px' }} /><span>{weekdays[index]}</span></div>)}</div>
    </div>
  </section>
}

function Empty({ icon: Icon, title, description, children }) {
  return <div className="empty"><div className="empty-icon"><Icon size={24} /></div><h3>{title}</h3><p>{description}</p>{children}</div>
}

function Modal({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} className="panel modal" onCancel={(event) => { event.preventDefault(); close() }} aria-labelledby="modal-title"><div className="panel-heading"><h2 id="modal-title">{title}</h2><button type="button" className="icon-button" aria-label="Cerrar" onClick={close}><X size={20} /></button></div>{children}</dialog>
}

function TaskFields({ task, change }) {
  const field = (name) => ({ value: task[name], onChange: (event) => change({ ...task, [name]: event.target.value, ...(name === 'date' ? { time: event.target.value ? task.time : '', question: event.target.value ? task.question : '' } : {}) }) })
  return <div className="fields">
    <label className="wide">Título<input required maxLength={300} {...field('title')} /></label>
    <label>Categoría<select {...field('category')}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>Prioridad<select {...field('priority')}>{priorities.map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>Fecha<input type="date" {...field('date')} /></label>
    <label>Hora<input type="time" disabled={!task.date} {...field('time')} /></label>
    {task.question && <div className="wide clarification"><p>{task.question}</p><button type="button" className="button secondary compact" onClick={() => change({ ...task, date: '', time: '', question: '' })}>Dejar sin fecha</button><button type="button" className="button secondary compact" disabled={!task.date} onClick={() => change({ ...task, question: '' })}>Confirmar fecha y hora</button></div>}
  </div>
}

function Assistant({ locale, cloud, saveTasks, openTasks }) {
  const [input, setInput] = useState('')
  const [interim, setInterim] = useState('')
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [speechMessage, setSpeechMessage] = useState('')
  const [drafts, setDrafts] = useState([])
  const [source, setSource] = useState('')
  const recorder = useRef(null)

  useEffect(() => () => {
    const active = recorder.current
    if (active) {
      active.onresult = active.onend = active.onerror = null
      active.abort()
    }
  }, [])

  function record() {
    if (recorder.current) {
      recorder.current.stop()
      return
    }
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Speech) { setSpeechMessage('Usa un navegador compatible con reconocimiento de voz, como Chrome o Edge, o escribe tus pendientes.'); return }
    const recognition = new Speech()
    recognition.lang = locale
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event) => {
      let final = ''
      let partial = ''
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index]
        if (result.isFinal) final += ' ' + result[0].transcript
        else partial += result[0].transcript
      }
      if (final.trim()) setInput((previous) => (previous.trim() + ' ' + final.trim()).trim().slice(0, 3000))
      setInterim(partial)
    }
    recognition.onerror = ({ error }) => {
      const messages = { 'not-allowed': 'Permite el acceso al micrófono en tu navegador.', 'audio-capture': 'No se encontró un micrófono disponible.', 'no-speech': 'No se detectó voz. Puedes volver a intentarlo.', network: 'El servicio de voz del navegador no está disponible.' }
      if (error !== 'aborted') setSpeechMessage(messages[error] || 'No se pudo reconocer la voz.')
    }
    recognition.onend = () => { recorder.current = null; setListening(false); setInterim('') }
    try {
      recognition.start()
      recorder.current = recognition
      setSpeechMessage('')
      setListening(true)
    } catch { setSpeechMessage('No se pudo iniciar el micrófono. Revisa los permisos del navegador.') }
  }

  async function process(event) {
    event.preventDefault()
    setBusy(true)
    setDrafts([])
    setMessage('')
    const text = input.trim()
    const result = await extractTasks(text, cloud)
    setDrafts(result.drafts.map((task) => ({ ...task, title: task.title.slice(0, 300), draftId: crypto.randomUUID() })))
    setSource(text)
    setMessage([result.notice, result.drafts.length ? '' : 'No encontramos pendientes claros. Prueba con una acción como «Enviar el informe mañana».'].filter(Boolean).join(' '))
    setBusy(false)
  }

  return <><Heading title="Asistente IA" description="Dicta o escribe tus pendientes y revisa las tareas detectadas." />
    <div className="assistant-grid"><section className="panel section-pad">
      <div className="panel-heading"><div><h2>¿Qué tienes pendiente?</h2><p>Agrega una o varias tareas a la vez.</p></div><span className="tile violet"><Sparkles size={19} /></span></div>
      <div className="voice"><button type="button" className={'mic ' + (listening ? 'recording' : '')} onClick={record} disabled={busy} aria-label={listening ? 'Detener grabación' : 'Grabar voz'}>{listening ? <Square size={24} /> : <Mic size={27} />}</button><strong>{listening ? 'Escuchando…' : 'Grabar voz'}</strong><span>{listening ? 'Pulsa de nuevo para detener' : 'Pulsa el micrófono para empezar'}</span></div>
      {speechMessage && <p className="feedback" role="status">{speechMessage}</p>}
      <form className="assistant-form" onSubmit={process}>
        <label htmlFor="assistant-input">Texto o transcripción</label>
        <textarea id="assistant-input" value={input} maxLength={3000} onChange={(event) => setInput(event.target.value)} placeholder="Ej. Enviar el informe mañana y comprar pan el viernes." disabled={busy} />
        {interim && <p className="interim" aria-live="polite">{interim}</p>}
        <button className="button primary" disabled={!input.trim() || busy || listening}><Sparkles size={17} /> {busy ? 'Procesando…' : 'Extraer tareas'}</button>
      </form>
    </section>
    <section className="panel section-pad preview"><div className="panel-heading"><div><h2>Vista previa</h2><p>Revisa los detalles antes de guardar.</p></div><span className="tile blue"><ListTodo size={19} /></span></div>
      {message && <p className="feedback" role="status">{message}</p>}
      {drafts.length ? <form onSubmit={(event) => {
        event.preventDefault()
        if (saveTasks(drafts.map(({ draftId, ...task }) => task), source)) { setDrafts([]); setInput(''); openTasks() }
      }}>
        {drafts.map((task) => <div className="draft" key={task.draftId}><div className="draft-toolbar"><span>Tarea</span><button type="button" className="icon-button" aria-label="Quitar tarea de la vista previa" onClick={() => setDrafts(drafts.filter((draft) => draft.draftId !== task.draftId))}><X size={17} /></button></div><TaskFields task={task} change={(updated) => setDrafts(drafts.map((draft) => draft.draftId === task.draftId ? updated : draft))} /></div>)}
        <button className="button primary" disabled={busy || drafts.some((task) => task.question || !task.title.trim())}><Check size={17} /> Guardar {drafts.length === 1 ? 'tarea' : 'tareas'}</button>
      </form> : <Empty icon={ListTodo} title="Aún no hay tareas para revisar" description="Las tareas detectadas aparecerán aquí." />}
    </section></div>
  </>
}

function TaskList({ tasks, toggle, edit, remove, create }) {
  const [category, setCategory] = useState('')
  const [priority, setPriority] = useState('')
  const [direction, setDirection] = useState('asc')
  const filtered = tasks.filter((task) => (!category || task.category === category) && (!priority || task.priority === priority))
    .sort((a, b) => Number(!a.date) - Number(!b.date) || (direction === 'asc' ? sortTasks(a, b) : sortTasks(b, a)))
  return <><Heading title="Mis tareas" description="Consulta, organiza y completa tus pendientes." /><section className="panel">
    <div className="filters"><label>Categoría<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Todas</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label>Prioridad<select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="">Todas</option>{priorities.map((item) => <option key={item}>{item}</option>)}</select></label><button className="button secondary" onClick={() => setDirection(direction === 'asc' ? 'desc' : 'asc')}><ArrowDown size={16} className={direction === 'desc' ? 'flipped' : ''} />{direction === 'asc' ? 'Fecha más próxima' : 'Fecha más lejana'}</button></div>
    {filtered.length ? <ul className="task-list">{filtered.map((task) => <li key={task.id}><button className={'task-check ' + (task.completedAt ? 'checked' : '')} type="button" aria-pressed={Boolean(task.completedAt)} aria-label={'Completar ' + task.title} onClick={() => toggle(task.id)}>{task.completedAt && <Check size={16} />}</button><div className="task-info"><strong className={task.completedAt ? 'done' : ''}>{task.title}</strong><small><Clock3 size={14} />{taskDate(task)}</small></div><span className="tag">{task.category}</span><span className={'tag priority-' + task.priority.toLowerCase()}>{task.priority}</span><button className="icon-button" aria-label={'Editar ' + task.title} onClick={() => edit(task)}><Pencil size={17} /></button><button className="icon-button" aria-label={'Eliminar ' + task.title} onClick={() => remove(task)}><Trash2 size={17} /></button></li>)}</ul> : <Empty icon={ClipboardList} title={tasks.length ? 'Sin tareas con esos filtros' : 'Aún no tienes tareas'} description={tasks.length ? 'Cambia la categoría o la prioridad.' : 'Crea una tarea para empezar a organizar tus pendientes.'}>{!tasks.length && <button className="button primary" onClick={create}><Plus size={17} /> Crear tarea</button>}</Empty>}
  </section></>
}

function Calendar({ tasks, edit }) {
  const [anchor, setAnchor] = useState(() => new Date())
  const [view, setView] = useState('month')
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0)
  const startDay = view === 'month' ? monday(start) : monday(anchor)
  const dates = Array.from({ length: view === 'month' ? Math.ceil((end.getDate() + (start.getDay() + 6) % 7) / 7) * 7 : 7 }, (_, index) => shift(startDay, index))
  const title = view === 'month' ? fmt(anchor, { month: 'long', year: 'numeric' }) : fmt(startDay, { day: 'numeric', month: 'short' }) + ' – ' + fmt(dates[6], { day: 'numeric', month: 'short', year: 'numeric' })
  function move(direction) {
    setAnchor((date) => view === 'month' ? new Date(date.getFullYear(), date.getMonth() + direction, 1) : shift(date, 7 * direction))
  }
  return <><Heading title="Calendario" description="Consulta tus compromisos por semana o por mes." /><section className="panel calendar">
    <div className="calendar-toolbar"><div><button className="icon-button" aria-label="Periodo anterior" onClick={() => move(-1)}><ChevronLeft size={20} /></button><button className="icon-button" aria-label="Periodo siguiente" onClick={() => move(1)}><ChevronRight size={20} /></button><button className="button secondary compact" onClick={() => setAnchor(new Date())}>Hoy</button><h2>{title}</h2></div><div className="segmented"><button className={view === 'week' ? 'chosen' : ''} aria-pressed={view === 'week'} onClick={() => setView('week')}>Semana</button><button className={view === 'month' ? 'chosen' : ''} aria-pressed={view === 'month'} onClick={() => setView('month')}>Mes</button></div></div>
    <div className={'calendar-grid ' + view}>{weekdays.map((day) => <div className="day-label" key={day}>{day}</div>)}{dates.map((day) => {
      const key = dateKey(day)
      return <div key={key} className={'calendar-day ' + (view === 'month' && day.getMonth() !== anchor.getMonth() ? 'outside' : '')}><span className={key === dateKey() ? 'today' : ''} aria-label={fmt(day, { day: 'numeric', month: 'long' })}>{day.getDate()}</span>{tasks.filter((task) => task.date === key).sort(sortTasks).map((task) => <button className={'calendar-event ' + (task.completedAt ? 'done' : '')} key={task.id} onClick={() => edit(task)} title={task.title}>{task.time && <small>{task.time} </small>}{task.title}</button>)}</div>
    })}</div>
  </section></>
}

function Preferences({ data, save }) {
  const [name, setName] = useState(data.name)
  const [locale, setLocale] = useState(data.locale)
  const [cloud, setCloud] = useState(data.cloud)
  return <><Heading title="Configuración" description="Personaliza tu espacio y tu asistente." /><form className="panel preferences section-pad" onSubmit={(event) => { event.preventDefault(); save({ name: name.trim(), locale, cloud }) }}>
    <h2>Preferencias</h2>
    <label>Tu nombre<input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} placeholder="Escribe tu nombre" /></label>
    <label>Idioma de reconocimiento<select value={locale} onChange={(event) => setLocale(event.target.value)}><option value="es-CL">Español (Chile)</option><option value="es-MX">Español (México)</option><option value="es-ES">Español (España)</option><option value="es-AR">Español (Argentina)</option><option value="es-CO">Español (Colombia)</option></select></label>
    <label className="check-label"><input type="checkbox" checked={cloud} onChange={(event) => setCloud(event.target.checked)} /><span>Usar IA en línea<small>Envía el texto a OpenAI cuando la integración del servidor está configurada.</small></span></label>
    <button className="button primary"><Check size={17} /> Guardar preferencias</button>
  </form></>
}

createRoot(document.getElementById('root')).render(<App />)

