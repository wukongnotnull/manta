import { useState } from "react";
import type { ScheduledTaskItem } from "../types";
import { Icon } from "./Icons";
import { SelectControl } from "./SettingsControls";

interface ScheduledTaskFormProps {
  folders: string[];
  onCancel: () => void;
  onCreate: (task: Omit<ScheduledTaskItem, "id">) => void;
}

const FREQUENCIES = ["Hourly", "Daily", "Weekdays", "Weekly"] as const;
const PERMISSIONS = ["Manual", "Accept edits", "Auto"] as const;
const MODELS = ["Default", "Claude Opus 4.5", "Claude Sonnet 4.5", "GPT-5.2"] as const;

const formatTime = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

// "New local scheduled task" page from local Claude 19.39161.4 (Code mode).
export function ScheduledTaskForm({ folders, onCancel, onCreate }: ScheduledTaskFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [folder, setFolder] = useState("Select folder");
  const [permissions, setPermissions] = useState<(typeof PERMISSIONS)[number]>("Manual");
  const [model, setModel] = useState<(typeof MODELS)[number]>("Default");
  const [frequency, setFrequency] = useState<(typeof FREQUENCIES)[number]>("Daily");
  const [time, setTime] = useState("09:00");

  const canCreate = Boolean(name.trim() && description.trim());
  const required = (
    <span aria-hidden="true" className="text-danger">
      {" "}
      *
    </span>
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-10 py-8">
      <form
        className="max-w-[680px] mx-auto flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canCreate) return;
          onCreate({
            title: name.trim(),
            description: description.trim(),
            schedule:
              frequency === "Hourly" ? "Hourly" : `${frequency === "Weekly" ? "Every week" : frequency} at ${formatTime(time)}`,
            icon: "clock",
            enabled: true,
          });
        }}
      >
        <div className="flex items-center gap-2.5 rounded-xl border border-border-token px-4 py-3 text-[13.5px] text-ink-primary">
          <Icon name="info" size={15} className="text-ink-secondary shrink-0" />
          <span>Local scheduled tasks only run while your computer is awake and online.</span>
        </div>

        <label className="flex flex-col gap-2 text-[13.5px] text-ink-primary">
          <span>Name{required}</span>
          <input
            type="text"
            className="cds-input"
            required
            placeholder="daily-code-review"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-2 text-[13.5px] text-ink-primary">
          <span>Description{required}</span>
          <input
            type="text"
            className="cds-input"
            required
            placeholder="Review yesterday's commits and flag anything concerning"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        <div className="flex flex-col gap-2 text-[13.5px] text-ink-primary">
          <label htmlFor="task-instructions">Instructions</label>
          <textarea
            id="task-instructions"
            className="cds-input resize-none py-2.5 leading-relaxed"
            style={{ height: 120 }}
            placeholder="Look at the commits from the last 24 hours. Summarize what changed, call out any risky patterns or missing tests, and note anything worth following up on."
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <SelectControl
              ariaLabel="Folder"
              value={folder}
              options={["Select folder", ...folders]}
              onChange={setFolder}
            />
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-ink-muted">
                <input type="checkbox" disabled />
                Worktree
              </label>
              <SelectControl
                ariaLabel="Permissions"
                value={permissions}
                options={PERMISSIONS}
                onChange={setPermissions}
              />
              <SelectControl ariaLabel="Model" value={model} options={MODELS} onChange={setModel} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 text-[13.5px] text-ink-primary">
          <span>Schedule</span>
          <div className="flex items-center gap-2">
            <SelectControl
              ariaLabel="Frequency"
              filled
              value={frequency}
              options={FREQUENCIES}
              onChange={setFrequency}
            />
            {frequency !== "Hourly" && (
              <input
                type="time"
                className="cds-input tabular-nums"
                style={{ width: 132, height: 30 }}
                aria-label="Time"
                value={time}
                onChange={(e) => setTime(e.target.value || "09:00")}
              />
            )}
            <span className="text-[12.5px] text-ink-secondary">
              {`GMT${new Date().getTimezoneOffset() <= 0 ? "+" : "-"}${Math.abs(new Date().getTimezoneOffset() / 60)}`}
            </span>
          </div>
          <p className="text-[12.5px] text-ink-secondary m-0">
            Scheduled tasks use a randomized delay of several minutes for server performance.
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" className="cds-btn cds-btn--secondary cds-btn--sm" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="cds-btn cds-btn--strong cds-btn--sm" disabled={!canCreate}>
            Create
          </button>
        </div>
      </form>
    </div>
  );
}
