import { useTranslations } from "@/i18n";

export default function AuthVisualPanel() {
  const t = useTranslations("auth");

  return (
    <aside className="relative isolate h-[40svh] max-h-[360px] min-h-[280px] overflow-hidden bg-[#e7c9ff] sm:h-[39svh] sm:max-h-[360px] sm:min-h-[280px] lg:order-last lg:h-dvh lg:max-h-none lg:min-h-0 lg:flex-none lg:basis-[59.5%]">
      <img
        className="absolute inset-0 size-full object-cover object-[center_30%] lg:object-center"
        src="/images/auth/approved-mountain-artwork.jpg"
        alt=""
        aria-hidden="true"
      />
      <div
        aria-hidden="true"
        className="absolute end-[4%] top-[4%] z-10 hidden w-[min(360px,92%)] flex-col gap-2.5 text-white lg:flex"
      >
        <div className="grid grid-cols-[126px_1fr] gap-2.5">
          <div className="flex h-[92px] flex-col justify-between rounded-2xl border border-white/25 bg-violet-950/35 p-3 shadow-lg shadow-violet-950/10 backdrop-blur-md">
            <span className="text-[11px] leading-none font-medium">
              {t("preview.habitProgress")}
            </span>
            <div className="flex items-center justify-center">
              <div
                className="grid size-12 place-items-center rounded-full p-[3px]"
                style={{
                  background:
                    "conic-gradient(#e9d5ff 0deg 288deg, rgba(255,255,255,.25) 288deg 360deg)",
                }}
              >
                <span className="grid size-full place-items-center rounded-full bg-[#604184]/90 text-[11px] font-semibold">
                  80%
                </span>
              </div>
            </div>
          </div>
          <div className="flex h-[92px] flex-col justify-between rounded-2xl border border-white/25 bg-violet-950/35 p-3 shadow-lg shadow-violet-950/10 backdrop-blur-md">
            <span className="text-[11px] leading-none font-medium">
              {t("preview.thisWeek")}
            </span>
            <div className="grid grid-cols-7 gap-1">
              {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                <div
                  key={`${day}-${index}`}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="text-[8px] leading-none text-white/75">
                    {day}
                  </span>
                  <span
                    className={`grid size-[13px] place-items-center rounded-[4px] ${
                      index < 4
                        ? "bg-fuchsia-300 text-violet-950"
                        : "bg-white/15 text-transparent"
                    }`}
                  >
                    {index < 4 ? (
                      <span className="text-[9px] leading-none">✓</span>
                    ) : (
                      "."
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-white/25 bg-violet-950/35 p-3 shadow-lg shadow-violet-950/10 backdrop-blur-md">
          <span className="mb-2 block text-[11px] leading-none font-medium">
            {t("preview.todaysActivities")}
          </span>
          <div className="space-y-2">
            {[t("preview.readThirtyMinutes"), t("preview.workout")].map(
              (activity, index) => (
                <div
                  key={activity}
                  className="flex items-center gap-2 text-[10px] leading-none text-white/90"
                >
                  <span className="grid size-3.5 shrink-0 place-items-center rounded-full border border-fuchsia-200/80 bg-fuchsia-300/25">
                    <span className="text-[8px] text-white">✓</span>
                  </span>
                  <span className="min-w-0 flex-1 truncate">{activity}</span>
                  <span className="h-1 w-12 shrink-0 overflow-hidden rounded-full bg-white/20">
                    <span
                      className={`block h-full rounded-full bg-fuchsia-200 ${
                        index === 0 ? "w-3/4" : "w-2/3"
                      }`}
                    />
                  </span>
                </div>
              ),
            )}
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute end-[4%] top-[4%] z-10 flex w-[146px] flex-col gap-2 rounded-2xl border border-white/25 bg-violet-950/35 p-3 text-white shadow-lg shadow-violet-950/10 backdrop-blur-md lg:hidden"
      >
        <span className="text-[11px] leading-none font-medium">
          {t("preview.thisWeek")}
        </span>
        <div className="grid grid-cols-7 gap-1">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <div
              key={`${day}-${index}`}
              className="flex flex-col items-center gap-1"
            >
              <span className="text-[8px] leading-none text-white/75">
                {day}
              </span>
              <span
                className={`grid size-[13px] place-items-center rounded-[4px] ${
                  index < 4
                    ? "bg-fuchsia-300 text-violet-950"
                    : "bg-white/15 text-transparent"
                }`}
              >
                {index < 4 ? (
                  <span className="text-[9px] leading-none">✓</span>
                ) : (
                  "."
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
