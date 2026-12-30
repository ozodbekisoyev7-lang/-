import { useState } from 'react';
import { Download, Trash2, Users } from 'lucide-react';
import { STAFF_ROSTER } from '../data/initialData';
import type { TranslationDict } from '../i18n/translations';
import type { LogCategory, LogEntry } from '../types/pharma';

interface LogAndStaffViewProps {
  t: TranslationDict;
  logs: LogEntry[];
  onClearLogs: () => void;
}

const CAT_COLOR: Record<LogCategory, string> = {
  inbound: 'text-[#0B3D2E]',
  outbound: 'text-[#1B5E7A]',
  robot: 'text-[#435A51]',
  transport: 'text-[#8F600B]',
  alert: 'text-[#A62323]',
  system: 'text-[#5E736A]',
};

export function LogAndStaffView({
  t,
  logs,
  onClearLogs,
}: LogAndStaffViewProps) {
  const [catFilter, setCatFilter] = useState<LogCategory | 'all'>('all');

  const visible = logs.filter((l) =>
    catFilter === 'all' ? true : l.category === catFilter,
  );

  const exportCsv = () => {
    const header = 'Time,Category,Message\n';
    const body = visible
      .map(
        (l) =>
          `"${l.clockTime}","${l.category}","${l.message.replace(/"/g, '""')}"`,
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'medflow-log.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
            {t.log.title}
          </h1>
          <p className="text-[13.5px] text-[#435A51]">{t.log.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="h-9 px-3.5 rounded-lg bg-white border border-[#C9D6CE] text-[12.5px] font-semibold text-[#10211B] hover:bg-[#EAF2EE] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#0B3D2E]" />
            {t.log.exportCsv}
          </button>
          <button
            type="button"
            onClick={onClearLogs}
            className="h-9 px-3.5 rounded-lg bg-white border border-[#E3B2B2] text-[12.5px] font-semibold text-[#A62323] hover:bg-[#FCECEC] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.log.clearLog}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 items-start">
        {/* Timestamped Activity Log */}
        <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 border-b border-[#E2EAE4] bg-[#F8FBF9] flex flex-wrap items-center gap-1">
            {(['all', 'inbound', 'outbound', 'robot', 'transport', 'alert', 'system'] as const).map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`px-2.5 py-1.5 rounded-md text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    catFilter === c
                      ? 'bg-[#0B3D2E] text-[#FAF6EB]'
                      : 'text-[#435A51] hover:bg-[#E6EFE9] hover:text-[#10211B]'
                  }`}
                >
                  {c === 'all' ? t.log.all : t.log.categories[c]}
                </button>
              ),
            )}
          </div>

          <div className="max-h-[540px] overflow-y-auto custom-scroll divide-y divide-[#E6EDE8]">
            {visible.length === 0 ? (
              <p className="py-12 text-center text-[13.5px] text-[#5E736A]">
                {t.log.empty}
              </p>
            ) : (
              visible.map((entry) => (
                <div
                  key={entry.id}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3 text-[12.5px] hover:bg-[#F4F8F5] transition-colors"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                    <span className="font-mono text-[11.5px] text-[#5E736A] tabular-nums shrink-0 pt-0.5">
                      {entry.clockTime}
                    </span>
                    <span
                      className={`font-bold text-[11.5px] sm:w-24 shrink-0 pt-0.5 ${CAT_COLOR[entry.category]}`}
                    >
                      {t.log.categories[entry.category]}
                    </span>
                  </div>
                  <span className="text-[#10211B] flex-1 leading-snug">
                    {entry.message}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Observer Staff Roster (10 Staff) */}
        <section className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs">
          <div className="girih-header-bg px-4 py-3.5 text-white">
            <h2 className="text-[14px] font-bold text-[#FAF6EB] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#E4BE67]" />
              {t.log.staffTitle}
            </h2>
            <p className="text-[12px] text-[#C7DDD4] mt-0.5">
              {t.log.staffSubtitle}
            </p>
          </div>
          <div className="h-[2px] girih-band-strip" aria-hidden="true" />
          <div className="px-4 py-2.5 bg-[#F8FBF9] border-b border-[#E2EAE4]">
            <p className="text-[11.5px] font-semibold text-[#0B3D2E]">
              {t.log.roleSummary}
            </p>
          </div>

          <ul className="divide-y divide-[#E6EDE8] text-[12.5px] px-4 py-1">
            {STAFF_ROSTER.map((person) => (
              <li key={person.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-[#10211B] truncate">
                    {person.name}
                  </p>
                  <p className="text-[11.5px] text-[#5E736A] truncate">
                    {t.log.roles[person.roleKey]} · {person.zone}
                  </p>
                </div>
                <span className="font-mono text-[11px] font-medium text-[#435A51] tabular-nums whitespace-nowrap shrink-0">
                  {person.shift}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
