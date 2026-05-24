import { Link } from 'react-router-dom'

function TrafficLightLogo() {
  return (
    <svg width="16" height="40" viewBox="0 0 16 40" fill="none">
      <rect x="2" y="0" width="12" height="40" rx="3" className="fill-foreground/10" />
      <circle cx="8" cy="8" r="4" fill="#dc2626" />
      <circle cx="8" cy="20" r="4" fill="#ca8a04" />
      <circle cx="8" cy="32" r="4" fill="#16a34a" />
    </svg>
  )
}

const techBadges = ['FastAPI', 'React 18', 'A* Search', 'WebSocket']

const footerLinks = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Algorithm', href: '#algorithm' },
  { label: 'Dashboard', to: '/dashboard' }
]

export default function Footer() {
  return (
    <footer className="border-t border-border py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-3 gap-12">
          {/* Logo + tagline */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <TrafficLightLogo />
              <span className="font-display font-bold text-lg">SmartFlow</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              AI-powered traffic signal optimization for smarter, safer cities.
            </p>
          </div>

          {/* Nav links */}
          <div>
            <h4 className="font-display font-bold text-sm mb-4">Navigation</h4>
            <ul className="space-y-2">
              {footerLinks.map((l) => (
                <li key={l.label}>
                  {l.to ? (
                    <Link to={l.to} className="text-sm text-muted-foreground hover:text-foreground transition-colors">{l.label}</Link>
                  ) : (
                    <a href={l.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">{l.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Tech badges */}
          <div>
            <h4 className="font-display font-bold text-sm mb-4">Built With</h4>
            <div className="flex flex-wrap gap-2">
              {techBadges.map((b) => (
                <span key={b} className="px-3 py-1 text-xs font-mono rounded-full border border-border bg-muted/50 text-muted-foreground">{b}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-border text-center">
          <p className="text-xs text-muted-foreground">© 2024 SmartFlow — AI Lab Project</p>
        </div>
      </div>
    </footer>
  )
}
