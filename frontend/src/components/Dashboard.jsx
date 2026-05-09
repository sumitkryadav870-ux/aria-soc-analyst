import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, XAxis } from 'recharts'
import { Shield, AlertTriangle, TrendingUp, Activity } from 'lucide-react'
import useStore from '../store/useStore'
import { incidentsAPI } from '../api/client'

const SEV_COLORS = {
  CRITICAL: '#ff0040',
  HIGH: '#ff6600',
  MEDIUM: '#ffaa00',
  LOW: '#00ff88',
}

function StatCard({ label, value, color, icon: Icon, sub }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-panel rounded p-3 relative overflow-hidden"
    >
      <div className="absolute inset-0 opacity-5"
        style={{ background: `radial-gradient(circle at top right, ${color}, transparent 70%)` }} />
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest">{label}</div>
          <div className="text-2xl font-display font-bold mt-0.5" style={{ color }}>
            {value ?? '—'}
          </div>
          {sub && <div className="text-[10px] text-slate-600 mt-0.5">{sub}</div>}
        </div>
        <Icon size={16} style={{ color }} className="opacity-60 mt-0.5" />
      </div>
    </motion.div>
  )
}

export default function Dashboard() {
  const { incidentStats, setIncidentStats, incidents } = useStore()

  useEffect(() => {
    const load = async () => {
      try {
        const res = await incidentsAPI.getStats()
        setIncidentStats(res.data)
      } catch {}
    }
    load()
    const t = setInterval(load, 10000)
    return () => clearInterval(t)
  }, [])

  const pieData = incidentStats
    ? [
        { name: 'Critical', value: incidentStats.critical, color: '#ff0040' },
        { name: 'High', value: incidentStats.high, color: '#ff6600' },
        { name: 'Medium', value: incidentStats.medium, color: '#ffaa00' },
        { name: 'Low', value: incidentStats.low, color: '#00ff88' },
      ].filter((d) => d.value > 0)
    : []

  // Build trend from recent in-memory incidents
  const trendData = incidents
    .slice(0, 10)
    .reverse()
    .map((inc, i) => ({ i, score: inc.threat_score || 0 }))

  return (
    <div className="flex flex-col gap-3 h-full overflow-y-auto scrollbar-thin">
      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-2">
        <StatCard
          label="Total Incidents"
          value={incidentStats?.total ?? 0}
          color="#00d4ff"
          icon={Activity}
          sub="all time"
        />
        <StatCard
          label="Critical"
          value={incidentStats?.critical ?? 0}
          color="#ff0040"
          icon={AlertTriangle}
          sub="immediate action"
        />
        <StatCard
          label="Escalated"
          value={incidentStats?.escalated ?? 0}
          color="#ff6600"
          icon={TrendingUp}
          sub="awaiting response"
        />
        <StatCard
          label="Threat Score"
          value={incidentStats?.avg_threat_score?.toFixed(1) ?? '0.0'}
          color="#ffaa00"
          icon={Shield}
          sub="avg score"
        />
      </div>

      {/* Status row */}
      <div className="flex gap-2">
        {[
          { label: 'OPEN', value: incidentStats?.open ?? 0, color: '#00aaff' },
          { label: 'RESOLVED', value: incidentStats?.resolved ?? 0, color: '#00ff88' },
        ].map((s) => (
          <div key={s.label}
            className="flex-1 glass-panel rounded p-2 flex items-center justify-between">
            <span className="text-[10px] text-slate-500">{s.label}</span>
            <span className="text-sm font-bold font-mono" style={{ color: s.color }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Severity pie chart */}
      {pieData.length > 0 && (
        <div className="glass-panel rounded p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">
            Severity Distribution
          </div>
          <div className="flex items-center gap-3">
            <ResponsiveContainer width={80} height={80}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={22} outerRadius={38}
                  dataKey="value" stroke="none">
                  {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-1">
              {pieData.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: d.color }} />
                    <span className="text-slate-400">{d.name}</span>
                  </div>
                  <span className="font-mono" style={{ color: d.color }}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Threat score trend */}
      {trendData.length > 1 && (
        <div className="glass-panel rounded p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">
            Threat Score Trend
          </div>
          <ResponsiveContainer width="100%" height={50}>
            <LineChart data={trendData}>
              <XAxis dataKey="i" hide />
              <Tooltip
                contentStyle={{ background: '#000d1a', border: '1px solid #00aaff33', fontSize: 10 }}
                labelFormatter={() => ''}
                formatter={(v) => [v.toFixed(1), 'Score']}
              />
              <Line
                type="monotone" dataKey="score"
                stroke="#ff6600" strokeWidth={1.5}
                dot={{ r: 2, fill: '#ff6600' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* System status */}
      <div className="glass-panel rounded p-3">
        <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">System Status</div>
        <div className="space-y-1.5">
          {[
            { label: 'ARIA Engine', status: 'OPERATIONAL', color: '#00ff88' },
            { label: 'Guardrails', status: 'ACTIVE', color: '#00ff88' },
            { label: 'Audit Logger', status: 'RECORDING', color: '#00ff88' },
            { label: 'Escalation', status: 'ARMED', color: '#00aaff' },
            { label: 'Memory Store', status: 'ONLINE', color: '#00ff88' },
          ].map((s) => (
            <div key={s.label} className="flex items-center justify-between text-[10px]">
              <span className="text-slate-400">{s.label}</span>
              <div className="flex items-center gap-1.5">
                <div className="w-1 h-1 rounded-full animate-pulse" style={{ background: s.color }} />
                <span style={{ color: s.color }}>{s.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
