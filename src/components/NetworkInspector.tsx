import {
  Clock,
  MapPin,
  Network,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SEED_CONTACTS, SEED_EDGES, USER_NODE, USER_NODE_ID } from '../data/seedNetwork';
import type { ContactNode, RelationshipEdge } from '../types/relay';

interface NetworkInspectorProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NetworkInspector({ isOpen, onClose }: NetworkInspectorProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const contactById = useMemo(() => {
    const map = new Map<string, ContactNode>();
    map.set(USER_NODE_ID, USER_NODE);
    for (const c of SEED_CONTACTS) {
      map.set(c.id, c);
    }
    return map;
  }, []);

  const edgesByContact = useMemo(() => {
    const map = new Map<string, Array<{ peer: ContactNode; edge: RelationshipEdge }>>();
    for (const c of SEED_CONTACTS) {
      map.set(c.id, []);
    }
    for (const edge of SEED_EDGES) {
      const fromNode = contactById.get(edge.from);
      const toNode = contactById.get(edge.to);
      if (!fromNode || !toNode) continue;

      if (edge.from !== USER_NODE_ID && map.has(edge.from)) {
        map.get(edge.from)!.push({ peer: toNode, edge });
      }
      if (edge.to !== USER_NODE_ID && map.has(edge.to)) {
        map.get(edge.to)!.push({ peer: fromNode, edge });
      }
    }
    return map;
  }, [contactById]);

  const filteredContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEED_CONTACTS;
    return SEED_CONTACTS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.organization.toLowerCase().includes(q) ||
        c.domains.some((d) => d.toLowerCase().includes(q)),
    );
  }, [query]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="network-inspector-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-[#E7E5E4] bg-[#FAFAF9] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E7E5E4] bg-white px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#3730A3]">
              <Network className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="network-inspector-title"
                className="text-base font-semibold text-[#111827]"
              >
                My Seeded Relationship Network
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                {SEED_CONTACTS.length} contacts and {SEED_EDGES.length} relationship
                edges shared directly with the Intro Agent engine.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close network inspector"
            className="rounded-lg border border-[#E7E5E4] bg-white p-1.5 text-[#6B7280] transition hover:bg-[#F5F5F4] hover:text-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-[#E7E5E4] bg-white px-6 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter contacts by name, role, organization, or domain..."
              className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] py-2 pr-3 pl-9 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {filteredContacts.length === 0 ? (
            <div className="rounded-xl border border-[#E7E5E4] bg-white p-8 text-center text-xs text-[#6B7280]">
              No seeded contacts match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredContacts.map((contact) => {
              const connections = edgesByContact.get(contact.id) || [];
              return (
                <div
                  key={contact.id}
                  className="rounded-xl border border-[#E7E5E4] bg-white p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#111827]">
                        {contact.name}
                      </h3>
                      <p className="text-xs text-[#4B5563]">
                        {contact.role} ·{' '}
                        <span className="font-medium text-[#111827]">
                          {contact.organization}
                        </span>
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#6B7280]">
                      <MapPin className="h-3 w-3" />
                      {contact.location}
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#4B5563]">
                    {contact.bio}
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {contact.domains.map((domain) => (
                      <span
                        key={domain}
                        className="rounded-md border border-[#E7E5E4] bg-[#FAFAF9] px-2 py-0.5 text-[11px] text-[#57534E]"
                      >
                        {domain}
                      </span>
                    ))}
                  </div>

                  {connections.length > 0 && (
                    <div className="mt-3.5 space-y-2 border-t border-[#E7E5E4] pt-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        Known Relationships ({connections.length})
                      </div>
                      {connections.map(({ peer, edge }) => (
                        <div
                          key={`${contact.id}-${edge.id}`}
                          className="rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-[#111827]">
                              {peer.isUser ? 'You (Maya Lin)' : peer.name}{' '}
                              <span className="font-normal text-[#6B7280]">
                                — {edge.relationshipType}
                              </span>
                            </span>

                            {edge.verifiedRelationship ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                <ShieldCheck className="h-3 w-3" />
                                Verified (Strength {edge.strengthScore}/100)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                <ShieldAlert className="h-3 w-3" />
                                Unverified (Social follow only)
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-[11px] text-[#4B5563]">
                            {edge.sharedContextSummary}
                          </p>

                          <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[#6B7280]">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Recency: {edge.recencyLabel}
                            </span>
                            <span>·</span>
                            <span>
                              Connector Effort:{' '}
                              {edge.effortEstimate <= 30
                                ? 'Low'
                                : edge.effortEstimate <= 65
                                  ? 'Moderate'
                                  : 'High'}{' '}
                              ({edge.effortEstimate}/100)
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
