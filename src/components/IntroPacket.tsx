import {
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { EvaluatedPath, IntroPacketContent } from '../types/relay';

interface IntroPacketProps {
  packet: IntroPacketContent;
  selectedPath: EvaluatedPath;
  isApproved: boolean;
  onChangePacket: (updated: IntroPacketContent) => void;
  onApprove: () => void;
  onResetApproval: () => void;
}

type FieldKey = keyof IntroPacketContent;

interface PacketFieldConfig {
  key: FieldKey;
  title: string;
  subtitle: string;
  rows: number;
}

const PACKET_FIELDS: PacketFieldConfig[] = [
  {
    key: 'askToConnector',
    title: '1. Ask to Connector',
    subtitle: 'Short, respectful, low-pressure message requesting an introduction.',
    rows: 6,
  },
  {
    key: 'forwardableIntro',
    title: '2. Forwardable Introduction',
    subtitle: 'Concise blurb the connector can forward directly with zero rewriting.',
    rows: 8,
  },
  {
    key: 'conversationStarter',
    title: '3. Conversation Starter',
    subtitle: 'Natural opening line for an in-person event or first meeting.',
    rows: 3,
  },
];

export function IntroPacket({
  packet,
  selectedPath,
  isApproved,
  onChangePacket,
  onApprove,
  onResetApproval,
}: IntroPacketProps) {
  const [copiedField, setCopiedField] = useState<FieldKey | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const handleCopy = async (key: FieldKey, text: string) => {
    setCopyError(null);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!ok) {
          throw new Error('Copy command failed');
        }
      }
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setCopyError(
        'Clipboard access was blocked by the browser. You can still select and copy the text directly.',
      );
    }
  };

  const handleEdit = (key: FieldKey, newValue: string) => {
    onChangePacket({
      ...packet,
      [key]: newValue,
    });
    if (isApproved) {
      onResetApproval();
    }
  };

  return (
    <section
      aria-labelledby="intro-packet-heading"
      className="rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E5E4] pb-4">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#3730A3]">
            <FileCheck2 className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="intro-packet-heading"
                className="text-base font-semibold text-[#111827]"
              >
                Introduction Packet
              </h2>
              {isApproved ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approved for use
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-[#E7E5E4] bg-[#FAFAF9] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                  Draft — Human Review Required
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Tailored for{' '}
              <strong className="font-medium text-[#111827]">
                {selectedPath.path.primaryConnector.name}
              </strong>{' '}
              →{' '}
              <strong className="font-medium text-[#111827]">
                {selectedPath.path.targetNode.name}
              </strong>
              . Editing any field resets approval automatically.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isApproved ? (
            <button
              type="button"
              onClick={onResetApproval}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-white px-3.5 py-2 text-xs font-medium text-[#4B5563] transition hover:bg-[#F5F5F4] hover:text-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Approval</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onApprove}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Approve Packet</span>
            </button>
          )}
        </div>
      </div>

      {isApproved && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <span className="font-semibold">Approved for use: </span>
            Your introduction packet draft is approved and ready for you to copy and
            send manually. Approval applies only to your prepared draft—it is not
            confirmation that {selectedPath.path.primaryConnector.name} or{' '}
            {selectedPath.path.targetNode.name} has consented.
          </div>
        </div>
      )}

      {copyError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900"
        >
          {copyError}
        </div>
      )}

      <div className="mt-5 space-y-5">
        {PACKET_FIELDS.map((field) => {
          const isCopied = copiedField === field.key;
          return (
            <div
              key={field.key}
              className="rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label
                    htmlFor={`packet-${field.key}`}
                    className="block text-sm font-semibold text-[#111827]"
                  >
                    {field.title}
                  </label>
                  <p className="text-xs text-[#6B7280]">{field.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(field.key, packet[field.key])}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3] ${
                    isCopied
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-[#E7E5E4] bg-white text-[#111827] hover:bg-[#F5F5F4]'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#3730A3]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <textarea
                id={`packet-${field.key}`}
                rows={field.rows}
                value={packet[field.key]}
                onChange={(e) => handleEdit(field.key, e.target.value)}
                className="w-full resize-y rounded-lg border border-[#E7E5E4] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#111827] transition focus:border-[#3730A3] focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
              />
            </div>
          );
        })}
      </div>

      {/* Human control guarantee */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDD6FE] bg-[#EDE9FE]/45 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[#3730A3]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            Relay prepares introductions; you remain in control. Messages are never sent
            automatically.
          </span>
        </div>
        {!isApproved && (
          <button
            type="button"
            onClick={onApprove}
            className="text-xs font-semibold text-[#3730A3] underline-offset-2 hover:underline"
          >
            Mark packet approved →
          </button>
        )}
      </div>
    </section>
  );
}
