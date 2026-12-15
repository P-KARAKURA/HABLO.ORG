// Recording the learner's voice on the phone (speaking tests, interview practice, exam).
import { useEffect, useRef, useState } from 'react'

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return null
  return MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
}

export function useRecorder(seconds) {
  const [status, setStatus] = useState('idle') // idle | recording | recorded | error
  const [left, setLeft] = useState(seconds)
  const [audioUrl, setAudioUrl] = useState(null)
  const [blob, setBlob] = useState(null)
  const [error, setError] = useState(null)
  const recorder = useRef(null)
  const timer = useRef(null)

  const stop = () => {
    clearInterval(timer.current)
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }

  const start = async () => {
    const mimeType = pickMimeType()
    if (mimeType === null || !navigator.mediaDevices?.getUserMedia) {
      setError('This phone or browser cannot record audio. Try Chrome on Android.')
      setStatus('error')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Low bitrate keeps the file small (about 135 KB for 45 seconds) for slow internet.
      const rec = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 24000 })
      const chunks = []
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const recording = new Blob(chunks, { type: rec.mimeType })
        setBlob(recording)
        setAudioUrl((old) => {
          if (old) URL.revokeObjectURL(old)
          return URL.createObjectURL(recording)
        })
        setStatus('recorded')
      }
      recorder.current = rec
      rec.start()
      setLeft(seconds)
      setStatus('recording')
      const startedAt = Date.now()
      timer.current = setInterval(() => {
        const remaining = seconds - Math.floor((Date.now() - startedAt) / 1000)
        setLeft(Math.max(0, remaining))
        if (remaining <= 0) stop()
      }, 250)
    } catch {
      setError('HABLO needs the microphone. Allow microphone access and try again.')
      setStatus('error')
    }
  }

  useEffect(() => () => clearInterval(timer.current), [])

  return { status, left, audioUrl, blob, error, start, stop }
}
