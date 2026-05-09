import { motion } from 'framer-motion'
import useStore from '../store/useStore'

function getLevel(score) {
  if (score >= 8.5) return { label: 'CRITICAL', color: '#ff0040', bg: 'rgba(255,0,64,0.1)' }
  if (score >= 6.5) return { label: 'HIGH', color: '#ff6600', bg: 'rgba(255,102,0,0.1)' }
  if (score >= 4.5) return { label: 'MEDIUM', color: '#ffaa00', bg: 'rgba(255,170,0,0.1)' }
  if (score >= 2.0) return { label: 'LOW', color: '#00ff88', bg: 'rgba(0,255,136,0.08)' }
  return { label: 'CLEAR', color: '#00aaff', bg: 'rgba(0,170,255,0.06)' }
}

export default function ThreatMeter() {
  const { latestThreatScore, incidentStats } = useStore()
  const score = latestThreatScore || 0
  const level = getLevel(score)
  const pct = Math.min(score / 10, 1)

  return (
    <div className="glass-panel rounded px-4 py-2.5 flex items-center gap-4 min-w-[220px]">
      {/* Score display */}
      <div className="flex flex-col items-center">
        <div className="text-[9px] text-slate-500 uppercase tracking-widest">Threat</div>
        <motion.div
          key={score}
          initial={{ scale: 1.3, opacity: 0.5 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-xl font-display font-black leading-none"
          style={{ color: level.color, textShadow: `0 0 10px ${level.color}66` }}
        >
          {score.toFixed(1)}
        </motion.div>
        <div className="text-[9px] font-bold tracking-widest mt-0.5"
          style={{ color: level.color }}>
          {level.label}
        </div>
      </div>

      {/* Bar */}
      <div className="flex-1 flex flex-col gap-1">
        <div className="relative h-2 rounded-full overflow-hidden bg-slate-800/60">
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ background: `linear-gradient(90deg, #00aaff, ${level.color})` }}
            animate={{ width: `${pct * 100}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>
        <div className="flex justify-between text-[8px] text-slate-600 font-mono">
          <span>0</span><span>5</span><span>10</span>
        </div>
      </div>

      {/* Stats */}
      <div className="flex flex-col gap-0.5 text-right">
        <div className="text-[9px] text-slate-500">
          <span className="text-red-400 font-mono">{incidentStats?.critical ?? 0}</span> crit
        </div>
        <div className="text-[9px] text-slate-500">
          <span className="text-orange-400 font-mono">{incidentStats?.escalated ?? 0}</span> esc
        </div>
      </div>
    </div>
  )
}
