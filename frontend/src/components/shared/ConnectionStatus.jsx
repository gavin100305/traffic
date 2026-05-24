import { cn } from '@/lib/utils'
import { Wifi, WifiOff, Loader2 } from 'lucide-react'

export default function ConnectionStatus({ status, className }) {
  const isOpen = status === 'open'
  const isConnecting = status === 'connecting'

  return (
    <div
      id="connection-status"
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono',
        'border transition-colors duration-300',
        isOpen && 'border-[#16a34a]/30 text-[#16a34a] bg-[#16a34a]/5',
        isConnecting && 'border-[#ca8a04]/30 text-[#ca8a04] bg-[#ca8a04]/5',
        !isOpen && !isConnecting && 'border-[#dc2626]/30 text-[#dc2626] bg-[#dc2626]/5',
        className
      )}
    >
      {isOpen ? (
        <Wifi size={12} />
      ) : isConnecting ? (
        <Loader2 size={12} className="animate-spin" />
      ) : (
        <WifiOff size={12} />
      )}
      <span>
        {isOpen ? 'Connected' : isConnecting ? 'Connecting…' : 'Disconnected'}
      </span>
      {isOpen && (
        <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a] animate-pulse" />
      )}
    </div>
  )
}
