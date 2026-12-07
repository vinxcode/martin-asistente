'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AudioLines, Captions, ChevronRight, LogOut, MessageSquareText, Mic, MicOff, Send, Settings2, Square, X, LockKeyhole } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

type State = 'idle' | 'listening' | 'thinking' | 'speaking'
type Entry = { role: 'user' | 'assistant'; text: string }

export function MartinApp({ name, profile, mockAvailable, initialEntries, initialConversationId }: { name: string; profile: string | null; mockAvailable: boolean; initialEntries: Entry[]; initialConversationId: string | null }) {
  const router = useRouter()
  const [state, setState] = useState<State>('idle')
  const [settings, setSettings] = useState(false)
  const [showText, setShowText] = useState(false)
  const [subtitles, setSubtitles] = useState(true)
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [entries, setEntries] = useState<Entry[]>(initialEntries)
  const conversationId = useRef<string | null>(initialConversationId)
  const [language, setLanguage] = useState('es')
  const stream = useRef<MediaStream | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const context = useRef<AudioContext | null>(null)
  const frame = useRef<number>(0)
  const active = useRef(false)
  const mutedRef = useRef(false)
  const speakingRef = useRef(false)
  const stateRef = useRef<State>('idle')
  const chunks = useRef<Blob[]>([])
  const heard = useRef(false)
  const lastSpeech = useRef(0)
  const [permission, setPermission] = useState('Sin solicitar')
  const status = { idle: 'Listo para escuchar', listening: 'Escuchando', thinking: 'Un momento', speaking: 'Martin está hablando' }[state]
  function changeState(value: State) { stateRef.current = value; setState(value) }
  function cleanup() {
    active.current = false; cancelAnimationFrame(frame.current); window.speechSynthesis?.cancel(); speakingRef.current = false
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop()
    stream.current?.getTracks().forEach(track => track.stop()); stream.current = null
    if (context.current && context.current.state !== 'closed') void context.current.close()
    context.current = null; recorder.current = null; changeState('idle')
  }
  useEffect(() => () => { active.current = false; cancelAnimationFrame(frame.current); stream.current?.getTracks().forEach(t => t.stop()); if (context.current && context.current.state !== 'closed') void context.current.close(); window.speechSynthesis?.cancel() }, [])
  async function sendAudio(blob: Blob) {
    if (!active.current || !blob.size) return
    changeState('thinking')
    try {
      const form = new FormData(); form.append('audio', blob, 'turn.webm'); if (conversationId.current) form.append('conversation_id', conversationId.current)
      const res = await fetch('/api/voice/turn', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo enviar el audio')
      conversationId.current = data.conversation_id
      if (!active.current) return
      setEntries(prev => [...prev, { role: 'user', text: data.transcript }, { role: 'assistant', text: data.reply_text }])
      speak(data.reply_text)
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo conectar.'); cleanup() }
  }
  function speak(message: string) {
    if (!active.current) return
    if (!('speechSynthesis' in window)) { changeState('listening'); return }
    const utterance = new SpeechSynthesisUtterance(message); utterance.lang = language === 'es' ? 'es-ES' : 'en-US'; utterance.rate = .95
    speakingRef.current = true; changeState('speaking')
    utterance.onend = () => { speakingRef.current = false; if (active.current) changeState('listening') }
    utterance.onerror = () => { speakingRef.current = false; if (active.current) changeState('listening') }
    window.speechSynthesis.speak(utterance)
  }
  async function start() {
    setError('')
    if (!mockAvailable) { setError('Hermes aún no está conectado. La voz no está disponible.'); return }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setError('Tu navegador no admite la grabación de audio.'); return }
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); stream.current = media; setPermission('Permitido'); active.current = true
      const audioContext = new AudioContext(); context.current = audioContext
      const analyser = audioContext.createAnalyser(); analyser.fftSize = 2048; audioContext.createMediaStreamSource(media).connect(analyser)
      const samples = new Uint8Array(analyser.fftSize)
      const rec = new MediaRecorder(media); recorder.current = rec
      rec.ondataavailable = e => { if (e.data.size) chunks.current.push(e.data) }
      rec.onstop = () => { const blob = new Blob(chunks.current, { type: rec.mimeType || 'audio/webm' }); chunks.current = []; if (active.current) void sendAudio(blob) }
      changeState('listening')
      function monitor() {
        if (!active.current) return
        analyser.getByteTimeDomainData(samples)
        let sum = 0; for (const v of samples) sum += ((v - 128) / 128) ** 2
        const voice = Math.sqrt(sum / samples.length) > .035 && !mutedRef.current
        if (voice && stateRef.current !== 'thinking') {
          if (speakingRef.current) { window.speechSynthesis.cancel(); speakingRef.current = false; changeState('listening') }
          lastSpeech.current = Date.now(); heard.current = true
          if (rec.state === 'inactive') { chunks.current = []; rec.start() }
        }
        if (rec.state === 'recording' && heard.current && Date.now() - lastSpeech.current > 1400) { heard.current = false; rec.stop() }
        frame.current = requestAnimationFrame(monitor)
      }
      monitor()
    } catch { setPermission('No disponible o denegado'); setError('No pudimos acceder al micrófono. Revisa los permisos de tu navegador.'); cleanup() }
  }
  async function sendText(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const message = text.trim(); if (!message || state === 'thinking') return
    setText(''); setError(''); setEntries(prev => [...prev, { role: 'user', text: message }]); changeState('thinking')
    try { const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: message, ...(conversationId.current ? { conversation_id: conversationId.current } : {}) }) }); const data = await res.json(); if (!res.ok) throw new Error(data.error); conversationId.current = data.conversation_id; setEntries(prev => [...prev, { role: 'assistant', text: data.reply_text }]) } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo enviar el mensaje.') } finally { changeState(active.current ? 'listening' : 'idle') }
  }
  async function signOut() { cleanup(); await authClient.signOut(); router.push('/sign-in'); router.refresh() }
  return <main className="flex min-h-dvh flex-col px-5 sm:px-10">
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-border py-5"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full border border-primary/50 font-serif text-xl text-primary">M</span><span className="text-sm font-semibold tracking-[.22em]">MARTIN <span className="font-normal text-muted-foreground">LIVE</span></span></div><div className="flex items-center gap-3 sm:gap-6"><span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex"><span className="size-1.5 rounded-full bg-accent"/>{mockAvailable ? 'Modo de prueba' : 'Sin conexión'}</span><span className="text-sm text-foreground">{name}</span><button onClick={() => setSettings(true)} aria-label="Abrir ajustes" className="flex size-11 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"><Settings2 size={18}/></button></div></header>
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col lg:flex-row lg:items-stretch">
      <section className="flex min-h-[560px] flex-1 flex-col items-center justify-center py-12 text-center lg:min-h-[680px] lg:pr-10"><p className="text-xs font-semibold tracking-[.24em] text-accent">TU ASISTENTE PERSONAL</p><h1 className="mt-4 font-serif text-5xl leading-none sm:text-6xl">{profile === 'default' ? 'A su servicio, SEÑOR.' : profile === 'esposa' ? 'A su servicio, Jefa Madi.' : `Hola, ${name}.`}</h1><p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">{profile ? 'Estoy aquí para lo que necesites.' : 'Tu espacio para conversar con tranquilidad.'}</p>
        <div aria-hidden="true" className={`orbit mt-20 flex size-40 items-center justify-center rounded-full border border-primary/30 bg-secondary ${state === 'listening' || state === 'speaking' ? 'orbit-listening' : ''}`}><div className="flex size-28 items-center justify-center rounded-full border border-primary/30 bg-background"><AudioLines size={43} strokeWidth={1} className="text-primary"/></div></div>
        <p aria-live="polite" className="mt-16 flex items-center gap-2 text-sm text-primary"><span className="size-1.5 rounded-full bg-primary"/>{status}</p><p className="mt-2 text-xs text-muted-foreground">{state === 'idle' ? 'Cuando quieras, podemos empezar.' : state === 'listening' ? 'Habla con naturalidad. Te estoy escuchando.' : state === 'thinking' ? 'Procesando tu turno de prueba.' : 'Puedes interrumpir hablando.'}</p>
        {error && <p role="alert" className="mt-4 max-w-sm text-sm text-destructive">{error}</p>}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{state === 'idle' ? <button onClick={start} className="flex min-h-12 items-center gap-3 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground hover:opacity-90"><Mic size={18}/> Hablar con Martin</button> : <><button onClick={() => { const next = !muted; mutedRef.current = next; setMuted(next); stream.current?.getAudioTracks().forEach(t => { t.enabled = !next }) }} aria-label={muted ? 'Activar micrófono' : 'Silenciar micrófono'} className="flex size-12 items-center justify-center rounded-full border border-border text-foreground">{muted ? <MicOff size={19}/> : <Mic size={19}/>}</button><button onClick={cleanup} className="flex min-h-12 items-center gap-2 rounded-full border border-border px-6 text-sm text-foreground"><Square size={15}/> Terminar</button></>}<button onClick={() => setShowText(!showText)} aria-label="Escribir un mensaje" className="flex size-12 items-center justify-center rounded-full border border-border text-foreground"><MessageSquareText size={19}/></button></div>
        <button onClick={() => setSubtitles(!subtitles)} className="mt-5 flex min-h-11 items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><Captions size={16}/> Subtítulos {subtitles ? 'activados' : 'desactivados'}</button>
      </section>
      <aside className="flex w-full flex-col border-t border-border py-8 lg:w-80 lg:border-t-0 lg:border-l lg:pl-8"><div className="flex items-center justify-between"><div><p className="text-xs tracking-[.18em] text-accent">TU ESPACIO</p><h2 className="mt-2 font-serif text-3xl">Conversación</h2></div><MessageSquareText size={18} className="text-muted-foreground"/></div><div className="mt-8 flex min-h-40 flex-1 flex-col gap-5" aria-live="polite">{entries.length === 0 ? <div className="flex flex-1 flex-col justify-center"><p className="font-serif text-2xl text-foreground">Todo comienza aquí.</p><p className="mt-2 text-sm leading-6 text-muted-foreground">Tu conversación aparecerá en este espacio.</p></div> : subtitles ? entries.map((entry, index) => <div key={index} className="flex flex-col gap-1"><span className="text-xs tracking-wider text-accent">{entry.role === 'user' ? 'TÚ' : 'MARTIN'}</span><p className="text-sm leading-6 text-foreground">{entry.text}</p></div>) : <p className="text-sm text-muted-foreground">Los subtítulos están desactivados.</p>}</div>
        {showText && <form onSubmit={sendText} className="mt-6 flex gap-2"><label className="sr-only" htmlFor="message">Tu mensaje</label><input id="message" value={text} onChange={e => setText(e.target.value)} maxLength={4000} placeholder="Escribe un mensaje..." className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm"/><button type="submit" disabled={!text.trim() || state === 'thinking'} aria-label="Enviar mensaje" className="flex size-11 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Send size={17}/></button></form>}
        <div className="mt-8 border-t border-border pt-5"><p className="flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole size={14}/> Tu conversación es privada</p><p className="mt-3 text-xs leading-5 text-muted-foreground">{mockAvailable ? 'Modo de prueba: Hermes no está conectado. Los turnos de prueba se guardan en tu cuenta.' : 'Hermes aún no está conectado.'}</p>{!profile && <p className="mt-3 text-xs leading-5 text-accent">Tu perfil privado aún no ha sido asignado por el administrador.</p>}</div>
      </aside>
    </div><footer className="mx-auto flex w-full max-w-6xl justify-between border-t border-border py-5 text-xs text-muted-foreground"><span>Un momento para ti.</span><span>CON CALMA, MARTIN</span></footer>
    {settings && <div className="fixed inset-0 z-20 flex justify-end bg-background/80" onClick={() => setSettings(false)}><section role="dialog" aria-modal="true" aria-labelledby="settings-title" className="flex h-full w-full max-w-sm flex-col border-l border-border bg-card p-7" onClick={e => e.stopPropagation()}><div className="flex items-center justify-between"><div><p className="text-xs tracking-[.2em] text-accent">TU ESPACIO</p><h2 id="settings-title" className="mt-2 font-serif text-4xl">Ajustes</h2></div><button onClick={() => setSettings(false)} aria-label="Cerrar ajustes" className="flex size-11 items-center justify-center rounded-full border border-border"><X size={18}/></button></div><div className="mt-10 flex flex-col"><div className="flex items-center justify-between border-b border-border py-5"><span className="text-sm text-muted-foreground">Perfil</span><span className="text-sm">{name}</span></div><label className="flex items-center justify-between border-b border-border py-5 text-sm"><span className="text-muted-foreground">Idioma de voz de prueba</span><select value={language} onChange={e => setLanguage(e.target.value)} className="bg-card text-foreground"><option value="es">Español</option><option value="en">English</option></select></label><button onClick={() => setSubtitles(!subtitles)} className="flex min-h-16 items-center justify-between border-b border-border text-sm"><span className="text-muted-foreground">Subtítulos</span><span>{subtitles ? 'Activados' : 'Desactivados'} <ChevronRight size={15} className="inline"/></span></button><div className="flex items-center justify-between border-b border-border py-5 text-sm"><span className="text-muted-foreground">Micrófono</span><span>{permission}</span></div></div><button onClick={signOut} className="mt-auto flex min-h-12 items-center gap-3 text-sm text-foreground"><LogOut size={17}/> Cerrar sesión</button></section></div>}
  </main>
}
