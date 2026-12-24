import { ui } from "../i18n/locale";
import { useState } from "react";
import { Icon } from "./Icons";

interface MobileViewProps {
  onShowToast: (message: string) => void;
}

const STEPS = [
  { get title() { return ui("下载 Manta 手机端"); }, get body() { return ui("iOS / Android 客户端，与桌面端配对后同步工作区状态。"); } },
  { get title() { return ui("扫描配对码"); }, get body() { return ui("手机端扫描右侧二维码，或输入配对链接，5 分钟内有效。"); } },
  { get title() { return ui("离开工位也能审批"); }, get body() { return ui("权限批准、提问回答、审查通知实时推送到手机。"); } },
];

function QrPlaceholder() {
  // decorative deterministic grid, not a real pairing QR
  const cells: boolean[] = [];
  let seed = 42;
  for (let i = 0; i < 21 * 21; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    cells.push(seed % 3 !== 0);
  }
  return (
    <svg viewBox="0 0 21 21" className="w-full h-full" aria-hidden="true">
      {cells.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={i % 21}
            y={Math.floor(i / 21)}
            width="1"
            height="1"
            fill="currentColor"
          />
        ) : null
      )}
    </svg>
  );
}

export function MobileView({ onShowToast }: MobileViewProps) {
  const [platform, setPlatform] = useState<"ios" | "android">("ios");

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-8">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="font-prose text-[26px] font-medium text-ink-primary mt-0 mb-5">
          {ui("Manta 手机端")}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-6 mb-10">
          <div className="flex flex-col gap-5">
            {STEPS.map((step, i) => (
              <div key={step.title} className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-surface-2 border border-border-token flex items-center justify-center text-[12.5px] font-medium text-ink-secondary shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <div>
                  <div className="text-[14px] font-medium text-ink-primary">{step.title}</div>
                  <div className="text-[12.5px] text-ink-secondary mt-0.5 leading-relaxed">
                    {step.body}
                  </div>
                </div>
              </div>
            ))}

            <div className="cds-segmented self-start mt-2" role="radiogroup" aria-label={ui("平台")}>
              {(
                [
                  { id: "ios", label: "iOS" },
                  { id: "android", label: "Android" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={platform === opt.id}
                  className={`cds-segmented__btn ${platform === opt.id ? "active" : ""}`}
                  onClick={() => setPlatform(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="cds-btn cds-btn--primary self-start"
              onClick={() => onShowToast(ui("原型中不生成真实配对码"))}
            >
              <Icon name="device-mobile" size={15} />
              {ui("生成配对码")}
            </button>
          </div>

          <div className="rounded-xl border border-border-token bg-surface-0 p-5 flex flex-col items-center gap-3 self-start">
            <div className="w-[180px] h-[180px] text-ink-primary opacity-80">
              <QrPlaceholder />
            </div>
            <span className="text-[11.5px] text-ink-muted text-center">
              {ui("示意配对码 · 真实配对在原型外进行")}
            </span>
          </div>
        </div>

        <h2 className="font-prose text-[17px] font-medium text-ink-primary mb-3">{ui("已配对设备")}</h2>
        <div className="rounded-xl border border-dashed border-border-token px-6 py-10 text-center">
          <Icon name="device-mobile" size={22} className="text-ink-muted mx-auto mb-2" />
          <div className="text-[13px] text-ink-secondary">{ui("还没有已配对的设备")}</div>
          <div className="text-[12px] text-ink-muted mt-1">
            {ui("配对成功后，设备会显示在这里，可以远程批准权限与回答问题")}
          </div>
        </div>
      </div>
    </div>
  );
}
