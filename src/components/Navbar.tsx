import { Link2, Network, RotateCcw } from 'lucide-react';

interface NavbarProps {
  onOpenNetwork: () => void;
  onResetDemo: () => void;
  contactCount: number;
  isRunning: boolean;
}

export function Navbar({
  onOpenNetwork,
  onResetDemo,
  contactCount,
  isRunning,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E5E4] bg-[#FAFAF9]/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3730A3] text-white shadow-xs"
            aria-hidden="true"
          >
            <Link2 className="h-4.5 w-4.5" strokeWidth={2.25} />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-semibold tracking-tight text-[#111827]">
                Relay
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#EDE9FE] px-2.5 py-0.5 text-[11px] font-medium text-[#3730A3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3730A3]" />
                Demo Engine (Local Deterministic)
              </span>
            </div>
            <p className="text-xs text-[#6B7280]">
              Better connections. Meaningful introductions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenNetwork}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E7E5E4] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] shadow-2xs transition hover:border-[#D6D3D1] hover:bg-[#F5F5F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
          >
            <Network className="h-3.5 w-3.5 text-[#3730A3]" />
            <span>View My Network</span>
            <span className="rounded-md bg-[#F5F5F4] px-1.5 py-0.5 text-[11px] text-[#57534E]">
              {contactCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs font-medium text-[#4B5563] shadow-2xs transition hover:border-[#D6D3D1] hover:bg-[#F5F5F4] hover:text-[#111827] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Demo</span>
          </button>
        </div>
      </div>
    </header>
  );
}
