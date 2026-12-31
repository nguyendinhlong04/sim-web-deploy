/** Employment type and Japanese level of a job. */
export function JobTags({ type, level }: { type: string; level: string }) {
  return (
    <div className="flex flex-wrap gap-2 text-[13px] font-semibold">
      <span className="rounded-[7px] bg-accent/[.08] px-2.5 py-1 text-accent">
        {type}
      </span>
      <span className="rounded-[7px] bg-[#EEF1F6] px-2.5 py-1 text-[#3F4754]">
        {level}
      </span>
    </div>
  );
}
