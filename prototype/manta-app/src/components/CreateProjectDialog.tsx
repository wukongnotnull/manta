import { useEffect, useState } from "react";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";

interface CreateProjectDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, description: string, folderPath?: string) => void;
}

// "Create a project" dialog from local Claude 19.39161.4.
export function CreateProjectDialog({ open, onClose, onCreate }: CreateProjectDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [useFolder, setUseFolder] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      setUseFolder(false);
    }
  }, [open]);

  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";

  return (
    <Dialog open={open} onClose={onClose} ariaLabel="Create a project" maxWidth={520}>
      <div className="cds-dialog-header">
        <h3 className="cds-dialog-title">Create a project</h3>
        <button
          type="button"
          className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
          aria-label="Close"
          onClick={onClose}
        >
          <Icon name="x" size={15} />
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onCreate(name.trim(), description.trim(), useFolder ? `~/Workspace/${slug}` : undefined);
          onClose();
        }}
      >
        <div className="cds-dialog-body flex flex-col gap-3.5 text-[13.5px] text-ink-primary">
          <label className="flex flex-col gap-1.5">
            <span>What are you working on?</span>
            <input
              type="text"
              className="cds-input"
              placeholder="Name your project"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span>What are you trying to achieve?</span>
            <textarea
              className="cds-input py-2.5 leading-relaxed"
              style={{ height: 76 }}
              placeholder="Describe your project, goals, subject, etc..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm self-start -ml-2"
            aria-pressed={useFolder}
            onClick={() => setUseFolder((v) => !v)}
          >
            <Icon name="folder" size={15} />
            <span>{useFolder ? `~/Workspace/${slug}` : "Use a folder"}</span>
          </button>
        </div>
        <div className="cds-dialog-footer">
          <button type="button" className="cds-btn cds-btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="cds-btn cds-btn--strong" disabled={!name.trim()}>
            Create project
          </button>
        </div>
      </form>
    </Dialog>
  );
}
