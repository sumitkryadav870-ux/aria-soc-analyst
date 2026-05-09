import { motion, AnimatePresence } from 'framer-motion'
import { AlertOctagon, X, Users, Clock, ChevronRight } from 'lucide-react'
import useStore from '../store/useStore'

const LEVEL_LABELS = { 2: 'MEDIUM', 3: 'HIGH', 4: 'CRITICAL' }
const LEVEL_COLORS = { 2: '#ffaa00', 3: '#ff6600', 4: '#ff0040' }

function EscalationCard({ alert }) {
  const { dismissEscalation } = useStore()
  const levelColor = LEVEL_COLORS[alert.level] || '#ff0040'
  const levelLabel = LEVEL_LABELS[alert.level] || 'CRITICAL'

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ type: 'spring', damping: 20 }}
      className="rounded border overflow-hidden"
      style={{
        background: `rgba(${alert.level >= 4 ? '255,0,64' : '255,102,0'},0.08)`,
        borderColor: levelColor + '60',
        boxShadow: `0 0 20px ${levelColor}22, 0 0 40px ${levelColor}11`,
      }}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-3 py-2"
        style={{ background: levelColor + '18', borderBottom: `1px solid ${levelColor}30` }}>
        <div className="flex items-center gap-2">
          <AlertOctagon size={14} style={{ color: levelColor }} className="animate-pulse" />
          <span className="text-[11px] font-display font-bold tracking-widest" style={{ color: levelColor }}>
            ESCALATION LEVEL {alert.level} — {levelLabel}
          </span>
        </div>
        <button
          onClick={() => dismissEscalation(alert.id)}
          className="text-slate-500 hover:text-slate-300 transition-colors ml-3"
        >
          <X size={12} />
        </button>
      </div>

      {/* Body */}
      <div className="px-3 py-2.5 space-y-2">
        {alert.reason && (
          <div className="text-[10px] text-slate-300 leading-relaxed">{alert.reason}</div>
        )}

        {alert.teams_notified?.length > 0 && (
          <div>
            <div className="flex items-center gap-1 text-[9px] text-slate-500 mb-1">
              <Users size={9} /> NOTIFIED TEAMS
            </div>
            <div className="flex flex-wrap gap-1">
              {alert.teams_notified.map((t, i) => (
                <span key={i} className="text-[9px] px-2 py-0.5 rounded-sm"
                  style={{ background: levelColor + '15', border: `1px solid ${levelColor}40`, color: levelColor }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {alert.sla_minutes && (
          <div className="flex items-center gap-1.5 text-[10px]" style={{ color: levelColor }}>
            <Clock size={10} />
            <span>SLA: Respond within <strong>{alert.sla_minutes} minutes</strong></span>
          </div>
        )}

        {alert.recommended_actions?.length > 0 && (
          <div>
            <div className="text-[9px] text-slate-500 mb-1 uppercase tracking-wider">Immediate Actions</div>
            <div className="space-y-0.5">
              {alert.recommended_actions.slice(0, 3).map((a, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[10px] text-slate-300">
                  <ChevronRight size={9} style={{ color: levelColor }} className="flex-shrink-0 mt-0.5" />
                  {a}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default function EscalationAlert() {
  const { escalationAlerts } = useStore()

  return (
    <div
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4"
      style={{ pointerEvents: escalationAlerts.length ? 'auto' : 'none' }}
    >
      <AnimatePresence>
        {escalationAlerts.map((alert) => (
          <EscalationCard key={alert.id} alert={alert} />
        ))}
      </AnimatePresence>
    </div>
  )
}
