import type { MenuNode } from "../components/NestedMenu";
import type { ChatSession, CodeFolderGroup, NamedGroup, ProjectItem } from "../types";

export interface SessionMenuContext {
  sessions: ChatSession[];
  projects: ProjectItem[];
  codeFolders: CodeFolderGroup[];
  sections: NamedGroup[];
  groups: NamedGroup[];
  update: (id: string, patch: Partial<ChatSession>) => void;
  fork: (id: string) => void;
  requestRename: (id: string) => void;
  requestDelete: (id: string) => void;
  moveToNewSection: (id: string) => void;
  moveToNewGroup: (id: string) => void;
  addToNewProject: (id: string) => void;
  copyText: (text: string, message: string) => void;
  openSplitView: (id: string) => void;
  toast: (message: string) => void;
}

const SEP: MenuNode = { type: "separator" };

// Session "More options" menus as observed in local Claude 19.39161.4. The Code and
// Claude variants differ; editor apps under "Open in" are machine-specific and omitted.
export function buildSessionMenu(s: ChatSession, ctx: SessionMenuContext): MenuNode[] {
  const pin: MenuNode = {
    id: "pin",
    label: s.pinned ? "Unpin" : "Pin",
    shortcut: "P",
    onSelect: () => ctx.update(s.id, { pinned: !s.pinned }),
  };
  const unread: MenuNode = {
    id: "unread",
    label: s.unread ? "Mark as read" : "Mark as unread",
    shortcut: "U",
    onSelect: () => ctx.update(s.id, { unread: !s.unread }),
  };
  const rename: MenuNode = { id: "rename", label: "Rename", shortcut: "R", onSelect: () => ctx.requestRename(s.id) };
  const tail: MenuNode[] = [
    SEP,
    { id: "archive", label: "Archive", shortcut: "A", onSelect: () => ctx.update(s.id, { archived: true }) },
    { id: "delete", label: "Delete", shortcut: "⌫", danger: true, onSelect: () => ctx.requestDelete(s.id) },
  ];

  if (s.mode === "claude") {
    return [
      unread,
      SEP,
      pin,
      rename,
      {
        id: "add-to-project",
        label: "Add to project",
        searchPlaceholder: "Search or create a project",
        children: [
          { id: "new-project", label: "New project", onSelect: () => ctx.addToNewProject(s.id) },
          SEP,
          ...ctx.projects.map<MenuNode>((p) => ({
            id: `project-${p.id}`,
            label: p.name,
            checked: s.projectId === p.id ? true : undefined,
            onSelect: () => ctx.update(s.id, { projectId: p.id }),
          })),
        ],
      },
      {
        id: "move-to-group",
        label: "Move to group",
        children: [
          ...ctx.groups.map<MenuNode>((g) => ({
            id: `group-${g.id}`,
            label: g.name,
            checked: s.groupId === g.id ? true : undefined,
            onSelect: () => ctx.update(s.id, { groupId: g.id }),
          })),
          ...(ctx.groups.length ? [SEP] : []),
          { id: "new-group", label: "New group…", onSelect: () => ctx.moveToNewGroup(s.id) },
        ],
      },
      ...tail,
    ];
  }

  const folderName = (id?: string) => ctx.codeFolders.find((f) => f.id === id)?.name;
  const openIn = (target: string) => () => ctx.toast(`Open in ${target} is not part of this prototype`);
  return [
    {
      id: "open-in",
      label: "Open in",
      children: [
        { id: "split-view", label: "Split view", onSelect: () => ctx.openSplitView(s.id) },
        { id: "new-window", label: "New window", onSelect: openIn("New window") },
        SEP,
        { id: "finder", label: "Finder", onSelect: openIn("Finder") },
        { id: "terminal", label: "Terminal", onSelect: openIn("Terminal") },
      ],
    },
    SEP,
    pin,
    unread,
    rename,
    SEP,
    {
      id: "move-to-section",
      label: "Move to section",
      children: [
        ...ctx.sections.map<MenuNode>((sec) => ({
          id: `section-${sec.id}`,
          label: sec.name,
          checked: s.sectionId === sec.id ? true : undefined,
          onSelect: () => ctx.update(s.id, { sectionId: s.sectionId === sec.id ? undefined : sec.id }),
        })),
        ...(ctx.sections.length ? [SEP] : []),
        { id: "new-section", label: "New section", onSelect: () => ctx.moveToNewSection(s.id) },
      ],
    },
    SEP,
    { id: "fork", label: "Fork", shortcut: "F", onSelect: () => ctx.fork(s.id) },
    {
      id: "more",
      label: "More",
      children: [
        {
          id: "copy-id",
          label: "Copy session ID",
          onSelect: () => ctx.copyText(s.id, "Session ID copied"),
        },
        {
          id: "nest-under",
          label: "Nest under",
          searchPlaceholder: "Search sessions",
          children: ctx.sessions
            .filter((o) => o.mode === "code" && o.id !== s.id && !o.archived && o.parentSessionId !== s.id)
            .map<MenuNode>((o) => ({
              id: `nest-${o.id}`,
              label: o.title,
              hint: folderName(o.folderId),
              checked: s.parentSessionId === o.id ? true : undefined,
              onSelect: () =>
                ctx.update(s.id, {
                  parentSessionId: s.parentSessionId === o.id ? undefined : o.id,
                  folderId: o.folderId,
                  sectionId: o.sectionId,
                }),
            })),
        },
        SEP,
        {
          id: "keep-awake",
          label: "Keep awake for this session",
          checked: s.keepAwake ? true : undefined,
          onSelect: () => ctx.update(s.id, { keepAwake: !s.keepAwake }),
        },
      ],
    },
    ...tail,
  ];
}

export function buildProjectMenu(
  p: ProjectItem,
  actions: {
    togglePin: () => void;
    editDetails: () => void;
    archive: () => void;
    remove: () => void;
  }
): MenuNode[] {
  return [
    { id: "pin", label: p.pinned ? "Unpin" : "Pin", onSelect: actions.togglePin },
    { id: "edit", label: "Edit details", onSelect: actions.editDetails },
    SEP,
    { id: "archive", label: "Archive", onSelect: actions.archive },
    { id: "delete", label: "Delete", danger: true, onSelect: actions.remove },
  ];
}
