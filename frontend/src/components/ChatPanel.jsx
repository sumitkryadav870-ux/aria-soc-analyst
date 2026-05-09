import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Bot, User, AlertTriangle, Shield, ChevronDown } from 'lucide-react'
import useStore from '../store/useStore'
import { chatAPI } from '../api/client'

const SEV_BADGE = {
  CRITICAL: 'badge-critical',
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
  INFO: 'badge-info',
}

function ThreatBadge({ score, severity }) {
  if (!severity || severity === 'INFO' || score < 1) return null
  return (
    <span className={SEV_BADGE[severity] || 'badge-info'}>
      {severity} {score.toFixed(1)}
    </span>
  )
}

function MessageBubble({ msg }) {
  const isUser = msg.role === 'user'
  const [showJson, setShowJson] = useState(false)

  const cleanContent = msg.content?.replace(/```json[\s\S]*?```/g, '').trim()

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 msg-in ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      <div className={`flex-shrink-0 w-7 h-7 rounded flex items-center justify-center mt-1
        ${isUser ? 'bg-blue-900/40 border border-blue-500/30' : 'bg-cyan-900/40 border border-cyan-500/30'}`}>
        {isUser
          ? <User size={14} className="text-blue-400" />
          : <Bot size={14} className="text-cyan-400" />}
      </div>

      {/* Bubble */}
      <div className={`flex flex-col gap-1 max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`px-3 py-2.5 rounded text-xs leading-relaxed whitespace-pre-wrap break-words
          ${isUser
            ? 'bg-blue-950/60 border border-blue-500/20 text-blue-100'
            : 'bg-slate-900/80 border border-cyan-500/10 text-slate-200'
          }`}
          style={{ fontFamily: 'JetBrains Mono, monospace' }}
        >
          {cleanContent}
        </div>

        <div className="flex items-center gap-2">
          {msg.threat_data && (
            <ThreatBadge score={msg.threat_data.threat_score} severity={msg.threat_data.severity} />
          )}
          {msg.threat_data?.mitre_tactics?.length > 0 && (
            <button
              onClick={() => setShowJson(!showJson)}
              className="text-[10px] text-cyan-600 hover:text-cyan-400 flex items-center gap-1"
            >
              MITRE <ChevronDown size={10} className={showJson ? 'rotate-180' : ''} />
            </button>
          )}
          <span className="text-[10px] text-slate-600">
            {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : ''}
          </span>
        </div>

        <AnimatePresence>
          {showJson && msg.threat_data && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full p-2 rounded bg-black/60 border border-cyan-900/50 text-[10px] text-cyan-300 overflow-auto max-h-32"
            >
              <div className="font-bold text-cyan-500 mb-1">MITRE ATT&CK</div>
              {msg.threat_data.mitre_tactics?.map((t, i) => (
                <div key={i} className="text-yellow-400">• {t}</div>
              ))}
              {msg.threat_data.mitre_techniques?.map((t, i) => (
                <div key={i} className="text-cyan-300 pl-2">{t}</div>
              ))}
              {msg.threat_data.immediate_actions?.length > 0 && (
                <>
                  <div className="font-bold text-red-400 mt-1">ACTIONS</div>
                  {msg.threat_data.immediate_actions.map((a, i) => (
                    <div key={i} className="text-red-300">→ {a}</div>
                  ))}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 items-start">
      <div className="w-7 h-7 rounded bg-cyan-900/40 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
        <Bot size={14} className="text-cyan-400" />
      </div>
      <div className="px-3 py-3 rounded bg-slate-900/80 border border-cyan-500/10 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 dot-1" />
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 dot-2" />
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 dot-3" />
        <span className="text-[10px] text-cyan-600 ml-1">ARIA analyzing...</span>
      </div>
    </div>
  )
}

export default function ChatPanel() {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const {
    messages, addMessage, sessionId, setSessionId,
    setTyping, isTyping, addIncident, addEscalation,
    setLatestThreatScore, llmConfigured,
  } = useStore()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text, timestamp: new Date().toISOString() }
    addMessage(userMsg)
    setInput('')
    setLoading(true)
    setTyping(true)

    try {
      const res = await chatAPI.send(text, sessionId)
      const data = res.data

      if (!sessionId) setSessionId(data.session_id)

      const assistantMsg = {
        role: 'assistant',
        content: data.message,
        timestamp: new Date().toISOString(),
        threat_data: data.threat_data,
      }
      addMessage(assistantMsg)

      if (data.threat_data?.threat_score > 0) {
        setLatestThreatScore(data.threat_data.threat_score)
      }

      if (data.incident_created && data.threat_data) {
        addIncident({
          id: data.incident_id,
          title: `${data.threat_data.threat_type?.replace(/_/g, ' ').toUpperCase()}`,
          severity: data.threat_data.severity,
          threat_score: data.threat_data.threat_score,
          status: data.escalation?.escalated ? 'ESCALATED' : 'OPEN',
          created_at: new Date().toISOString(),
          escalated: data.escalation?.escalated || false,
          mitre_tactics: data.threat_data.mitre_tactics || [],
        })
      }

      if (data.escalation?.escalated) {
        addEscalation({ ...data.escalation, incident_id: data.incident_id })
      }
    } catch (err) {
      const errMsg = err.response?.data?.detail || err.message || 'Connection error'
      addMessage({
        role: 'assistant',
        content: `[ERROR] ${errMsg}`,
        timestamp: new Date().toISOString(),
      })
    } finally {
      setLoading(false)
      setTyping(false)
      inputRef.current?.focus()
    }
  }

  const quickPrompts = [
    'Analyze: SSH brute force from 192.168.1.105 — 847 failed logins in 5 min',
    'Suspicious PowerShell: Invoke-Expression with base64 encoded payload detected',
    'Lateral movement: Admin credentials used across 12 hosts in 3 minutes',
    'Ransomware IOC: 3e8d7a...sha256 hash found on endpoint DESKTOP-4X2',
  ]

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-900/30">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Bot size={18} className="text-cyan-400" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          </div>
          <div>
            <div className="text-xs font-display font-bold text-cyan-400 tracking-widest">ARIA</div>
            <div className="text-[10px] text-slate-500">Autonomous Response & Intelligence Analyst</div>
          </div>
        </div>
        <div className={`flex items-center gap-1.5 text-[10px] px-2 py-1 rounded
          ${llmConfigured ? 'text-green-400 bg-green-900/20 border border-green-900/40' : 'text-yellow-400 bg-yellow-900/20 border border-yellow-900/40'}`}>
          <Shield size={10} />
          {llmConfigured ? 'LLM ONLINE' : 'CONFIG NEEDED'}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-4 py-8">
            <div className="text-center">
              <div className="text-cyan-400/60 font-display text-sm mb-1">ARIA READY</div>
              <div className="text-[11px] text-slate-500">Submit a security event for analysis</div>
            </div>
            <div className="w-full space-y-2">
              {quickPrompts.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setInput(p)}
                  className="w-full text-left text-[10px] text-slate-400 hover:text-cyan-300
                    bg-slate-900/40 hover:bg-cyan-900/20 border border-slate-800/60 hover:border-cyan-900/40
                    rounded px-3 py-2 transition-all duration-150 leading-relaxed"
                >
                  <AlertTriangle size={9} className="inline mr-1.5 text-yellow-500" />
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {messages.map((msg, i) => (
            <MessageBubble key={i} msg={msg} />
          ))}
        </AnimatePresence>

        {isTyping && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-cyan-900/30">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
            }}
            placeholder="Describe security event or ask ARIA..."
            rows={2}
            className="flex-1 bg-slate-900/60 border border-cyan-900/30 rounded text-[11px] text-slate-200
              placeholder-slate-600 px-3 py-2 resize-none focus:outline-none focus:border-cyan-700/50
              focus:bg-slate-900/80 transition-all"
            style={{ fontFamily: 'JetBrains Mono, monospace' }}
            disabled={loading}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="px-3 flex-shrink-0 rounded bg-cyan-900/30 border border-cyan-700/40
              text-cyan-400 hover:bg-cyan-800/40 hover:border-cyan-500/60 hover:text-cyan-300
              disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150
              flex items-center justify-center"
          >
            <Send size={14} className={loading ? 'animate-pulse' : ''} />
          </button>
        </div>
        <div className="flex justify-between mt-1.5 text-[9px] text-slate-600">
          <span>ENTER to send · SHIFT+ENTER for newline</span>
          <span>{input.length}/5000</span>
        </div>
      </div>
    </div>
  )
}
