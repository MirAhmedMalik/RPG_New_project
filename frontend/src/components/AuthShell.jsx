import { Link } from 'react-router-dom'
import ParticleBackdrop from './ParticleBackdrop'

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-sv-bg">
      <div
        className="pointer-events-none absolute -left-32 top-0 h-[420px] w-[420px] rounded-full opacity-40 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(124,111,247,0.35) 0%, transparent 70%)',
        }}
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-0 h-[480px] w-[480px] rounded-full opacity-35 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(0,212,170,0.22) 0%, transparent 70%)',
        }}
      />
      <ParticleBackdrop />

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
        <Link
          to="/"
          className="font-display mb-10 text-center text-2xl font-semibold tracking-tight text-sv-text no-underline"
        >
          Study<span className="text-sv-primary">Verse</span>
        </Link>

        <div
          className="rounded-2xl border border-white/10 p-8 shadow-[0_0_40px_rgba(124,111,247,0.12)] backdrop-blur-md"
          style={{
            background: 'linear-gradient(145deg, rgba(18,18,26,0.92) 0%, rgba(26,26,38,0.75) 100%)',
          }}
        >
          <h1 className="font-display text-center text-xl font-semibold text-sv-text">{title}</h1>
          {subtitle ? (
            <p className="mt-2 text-center text-sm text-sv-text-dim">{subtitle}</p>
          ) : null}
          <div className="mt-8">{children}</div>
        </div>

        {footer ? <div className="mt-8 text-center text-sm text-sv-text-dim">{footer}</div> : null}
      </div>
    </div>
  )
}
