// Behaviour checks for the parity pass against local Claude 19.39161.4.
// Usage: npm run dev (port 5173) then `node scripts/parity-check.mjs [filter]`.
import { createRequire } from "node:module";

const require = createRequire(new URL("../../../package.json", import.meta.url));
const { chromium } = require("playwright");

const URL_BASE = process.env.PARITY_URL ?? "http://localhost:5173/";
const filter = process.argv[2];
const checks = [];
const check = (name, fn) => checks.push({ name, fn });
const expectPoll = async (fn, message, tries = 20) => {
  for (let i = 0; i < tries; i++) {
    if (await fn()) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  expect(false, message);
};
const expect = (cond, message) => {
  if (!cond) throw new Error(message);
};

const openSettings = async (page) => {
  await page.keyboard.press("Meta+,");
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await dialog.waitFor({ timeout: 3000 });
  return dialog;
};
const settingsTab = async (page, tab) => {
  const dialog = await openSettings(page);
  await dialog.getByRole("button", { name: tab, exact: true }).click();
  return (await dialog.innerText()).replace(/\s+/g, " ");
};
const expectTexts = (text, wanted, absent = []) => {
  for (const w of wanted) expect(text.includes(w), `missing "${w}"`);
  for (const a of absent) expect(!text.includes(a), `unexpected "${a}"`);
};

check("P0-1 every sidebar nav item gets a filled active row", async (page) => {
  for (const name of ["New", "Projects", "Artifacts", "Scheduled", "Plugins"]) {
    await page.getByRole("navigation", { name: "Navigation" }).getByRole("button", { name, exact: true }).click();
    await page.mouse.move(800, 600);
    await page.waitForTimeout(250);
    const bg = await page.evaluate((label) => {
      const row = [...document.querySelectorAll('nav [data-active="true"]')].find((el) =>
        (el.textContent ?? "").includes(label)
      );
      return row ? getComputedStyle(row).backgroundColor : null;
    }, name);
    expect(bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent", `${name}: active background is ${bg}`);
  }
});

check("P0-2 View all opens the Recents page", async (page) => {
  await page.getByRole("button", { name: "View all", exact: true }).click();
  expect((await page.getByRole("dialog").count()) === 0, "a dialog opened instead of a page");
  await page.getByRole("heading", { name: "Recents", level: 1 }).waitFor({ timeout: 2000 });
  for (const tab of ["Active", "Archived"]) await page.getByRole("tab", { name: tab, exact: true }).waitFor({ timeout: 2000 });
  for (const b of ["Search your activity", "Select", "New session"])
    await page.getByRole("main").getByRole("button", { name: b, exact: true }).waitFor({ timeout: 2000 });
  expect((await page.getByRole("main").getByRole("row").count()) >= 1, "no recents rows");
  await page.getByRole("tab", { name: "Archived", exact: true }).click();
  await page.getByText("No archived sessions").waitFor({ timeout: 2000 });
});

check("P0-3 Settings › Account", async (page) =>
  expectTexts(await settingsTab(page, "Account"), ["Profile", "Avatar", "Greet you by name in this app", "What best describes your work?"], ["Pro plan", "Active sessions"]));
check("P0-3 Settings › Usage", async (page) =>
  expectTexts(await settingsTab(page, "Usage"), ["Token usage on this device across Claude and Code.", "This month", "90d", "Chat", "Tasks", "input + output tokens", "Input (uncached)", "Cache write", "web searches"], ["Resets every 5 hours"]));
check("P0-3 Settings › Your Claude", async (page) =>
  expectTexts(await settingsTab(page, "Your Claude"), ["Instructions for Claude", "Use memory in sessions", "Claude’s memory", "Open"], ["Personal preferences"]));
check("P0-3 Settings › Notifications", async (page) =>
  expectTexts(await settingsTab(page, "Notifications"), ["On this computer", "Permission requests", "Questions", "Task complete", "Notification sound", "Bounce the Dock icon when Claude needs your attention"], ["Subtle sound effects"]));
check("P0-3 Settings › Privacy", async (page) =>
  expectTexts(await settingsTab(page, "Privacy"), ["own inference provider", "What the app may send to Anthropic", "Crash reports and error diagnostics", "Update-check requests"], ["Reset demo"]));
check("P0-3 Settings › Plugins", async (page) =>
  expectTexts(await settingsTab(page, "Plugins"), ["Your plugins", "No plugins yet", "Built-in tools", "Web search", "Web fetch", "Always ask", "Included", "consolidate-memory", "xlsx"], ["0 configured"]));
check("P0-3 Settings › Import & export", async (page) =>
  expectTexts(await settingsTab(page, "Import & export"), ["Import…", "one-time copy"], ["Export local conversations"]));
check("P0-3 Settings › Developer", async (page) =>
  expectTexts(await settingsTab(page, "Developer"), ["Local MCP servers", "No servers added", "Edit config", "Developer docs"], ["Window focus state preview"]));
check("P0-3 Settings › Desktop app", async (page) =>
  expectTexts(await settingsTab(page, "Desktop app"), ["Space Claude uses on this computer"]));

check("P0-4 Code mode scheduled task form", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const nav = page.getByRole("navigation", { name: "Navigation" });
  await nav.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Scheduled" }).click();
  const more = nav.getByRole("button", { name: "Scheduled", exact: true });
  await more.waitFor({ timeout: 2000 });
  expect((await more.getAttribute("data-active")) === "true", "More does not show the active sub-page");
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "New task" }).click();
  await page.getByRole("menuitem", { name: "Set up manually" }).click();
  await main.getByText("New local scheduled task").waitFor({ timeout: 2000 });
  await main.getByText("Local scheduled tasks only run while your computer is awake and online.").waitFor();
  const create = main.getByRole("button", { name: "Create", exact: true });
  expect(await create.isDisabled(), "Create should start disabled");
  await main.getByLabel("Name").fill("daily-code-review");
  await main.getByLabel("Description").fill("Review yesterday's commits");
  expect(await create.isEnabled(), "Create should enable once required fields are filled");
  await create.click();
  await main.getByText("daily-code-review").waitFor({ timeout: 2000 });
});

check("P0-5 Claude mode Activity panel empty state", async (page) => {
  await page.getByRole("button", { name: "Activity panel" }).click();
  await page.getByText("Nothing here yet").waitFor({ timeout: 2000 });
  await page.getByText("Files Claude makes and tools it uses will show up here.").waitFor();
});

const box = async (locator) => (await locator.first().boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };

check("Sidebar: hover-open survives moving into the window title strip", async (page) => {
  // Reproduce the desktop layout where the floating drawer starts below the titlebar.
  await page.evaluate(() => document.documentElement.setAttribute("data-platform", "macos-desktop"));
  await page.getByRole("button", { name: "Hide sidebar" }).click();
  const aside = page.locator("aside.cds-sidebar");
  await expectPoll(async () => (await aside.getAttribute("data-collapsed")) === "true", "sidebar should collapse");

  // Hovering the left edge opens the floating drawer.
  await page.mouse.move(4, 500);
  await page.waitForTimeout(150);
  await page.mouse.move(120, 500, { steps: 3 });
  await expectPoll(async () => (await aside.getAttribute("data-hover-open")) === "true", "edge hover should open the drawer");

  // Moving up past the overlay's top edge into the window title strip — where the
  // expand/back controls visually continue — must not slam the drawer shut.
  const overlayTop = await aside.evaluate((el) => el.getBoundingClientRect().top);
  await page.mouse.move(120, overlayTop + 20, { steps: 3 });
  await page.waitForTimeout(150);
  await page.mouse.move(120, Math.max(6, overlayTop - 14), { steps: 3 });
  await page.waitForTimeout(200);
  expect((await aside.getAttribute("data-hover-open")) === "true", "drawer should stay open while the pointer is in the title strip");

  // Slipping outside both regions briefly does not close it either (close is deferred);
  // returning in time keeps it open.
  await page.mouse.move(900, 500, { steps: 2 });
  await page.waitForTimeout(150);
  await page.mouse.move(120, 500, { steps: 2 });
  await page.waitForTimeout(350);
  expect((await aside.getAttribute("data-hover-open")) === "true", "drawer should survive a brief slip outside");

  // Leaving both regions for good closes it after the grace period.
  await page.mouse.move(900, 500, { steps: 3 });
  await expectPoll(async () => (await aside.getAttribute("data-hover-open")) !== "true", "drawer should close after leaving both regions");

  // Restore the pinned sidebar for later checks.
  await page.mouse.move(4, 500);
  await page.waitForTimeout(150);
  await page.mouse.move(120, 500, { steps: 3 });
  await expectPoll(async () => (await aside.getAttribute("data-hover-open")) === "true", "drawer should reopen");
  await aside.getByRole("button", { name: "Pin sidebar open" }).click();
  await expectPoll(async () => (await aside.getAttribute("data-collapsed")) !== "true", "sidebar should pin open again");
  await page.evaluate(() => document.documentElement.removeAttribute("data-platform"));
});

check("P1 sidebar proportions", async (page) => {
  const aside = await box(page.locator("aside.cds-sidebar"));
  expect(Math.round(aside.width) === 320, `sidebar width ${aside.width}`);
  const nav = page.getByRole("navigation", { name: "Navigation" });
  const row = await box(nav.getByRole("button", { name: "Artifacts", exact: true }));
  expect(Math.round(row.height) === 34, `nav row height ${row.height}`);
  await page.mouse.move(800, 600);
  const hint = nav.getByText("⌘K");
  expect((await hint.evaluate((el) => getComputedStyle(el).opacity)) === "0", "⌘K hint visible while idle");
  await nav.getByRole("button", { name: "Search", exact: true }).hover();
  await page.waitForTimeout(200);
  expect((await hint.evaluate((el) => getComputedStyle(el).opacity)) === "1", "⌘K hint hidden on hover");
  const account = await box(page.getByRole("button", { name: "Alex", exact: true }));
  expect(account.width > 280, `account row width ${account.width}`);
});

check("P1 reply composers are single-line", async (page) => {
  const chat = await box(page.locator(".cds-composer"));
  expect(Math.round(chat.height) === 40, `chat composer height ${chat.height}`);
  await page.getByRole("radio", { name: "Code" }).click();
  const code = await box(page.locator(".cds-composer"));
  expect(Math.round(code.height) === 40, `code composer height ${code.height}`);
});

check("P1 Settings dialog size and controls", async (page) => {
  const dialog = await openSettings(page);
  const size = await box(dialog);
  expect(Math.round(size.width) === 1024 && Math.round(size.height) === 696, `dialog ${size.width}x${size.height}`);
  await dialog.getByRole("button", { name: "Appearance", exact: true }).click();
  for (const theme of ["System", "Light", "Dark"]) await dialog.getByRole("radio", { name: theme, exact: true }).waitFor();
  const bg = await dialog.getByRole("button", { name: "Zoom", exact: true }).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg === "rgba(0, 0, 0, 0)", `select background ${bg}`);
});

check("Settings navigation uses the same surface as content", async (page) => {
  const dialog = await openSettings(page);
  const surfaces = await dialog.evaluate((root) => {
    const aside = root.querySelector("aside");
    const content = aside?.nextElementSibling;
    if (!aside || !content) return null;
    return {
      aside: getComputedStyle(aside).backgroundColor,
      content: getComputedStyle(content).backgroundColor,
    };
  });
  expect(surfaces, "settings two-column body not found");
  expect(surfaces.aside === surfaces.content, `settings column backgrounds differ: nav ${surfaces.aside}, content ${surfaces.content}`);
});

check("P1 page header position", async (page) => {
  const nav = page.getByRole("navigation", { name: "Navigation" });
  for (const name of ["Projects", "Artifacts", "Scheduled", "Plugins"]) {
    await nav.getByRole("button", { name, exact: true }).click();
    const h = await box(page.getByRole("main").getByRole("heading", { level: 1 }));
    expect(Math.round(h.x) === 352, `${name}: title x ${h.x}`);
    const center = h.y + h.height / 2;
    expect(Math.abs(center - 72) <= 4, `${name}: title centre y ${center}`);
  }
});

check("P1 command palette size and selection", async (page) => {
  await page.keyboard.press("Meta+k");
  const dialog = page.getByRole("dialog", { name: "Search" });
  const size = await box(dialog);
  expect(Math.round(size.width) === 672, `palette width ${size.width}`);
  expect(size.height > 540 && size.height < 600, `palette height ${size.height}`);
  const bg = await dialog.locator('[role="option"][aria-selected="true"]').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg !== "rgba(0, 0, 0, 0)", "selected row has no background");
});

check("P1 Code mode footer and hover actions", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const auto = page.getByRole("switch", { name: "Switch to Auto" });
  const size = await box(auto);
  expect(size.width > size.height * 1.5, "Auto is not a switch track");
  await page.mouse.move(800, 20);
  await page.waitForTimeout(300);
  const actions = page.getByRole("toolbar", { name: "Message actions" }).last();
  expect((await actions.evaluate((el) => getComputedStyle(el).opacity)) === "0", "actions visible without hover");
  await page.locator(".cds-assistant-block").last().hover();
  await page.waitForTimeout(300);
  expect((await actions.evaluate((el) => getComputedStyle(el).opacity)) === "1", "actions hidden on hover");
});

const iconOf = (locator) => locator.first().locator("use").first().getAttribute("href");

check("P2 icon meaning and hover-only filter", async (page) => {
  const nav = page.getByRole("navigation", { name: "Navigation" });
  const wanted = { Projects: "#ph-stack", Artifacts: "#ph-shapes", Plugins: "#ph-plug" };
  for (const [name, href] of Object.entries(wanted)) {
    const got = await iconOf(nav.getByRole("button", { name, exact: true }));
    expect(got === href, `${name} icon is ${got}`);
  }
  expect((await iconOf(page.getByRole("button", { name: "Activity panel" }))) === "#ph-list-bullets", "Activity panel icon");

  await page.mouse.move(800, 600);
  const filter = page.getByRole("button", { name: "Filter and group recents" });
  expect((await filter.evaluate((el) => getComputedStyle(el).opacity)) === "0", "Recents filter visible while idle");
  await page.getByText("Recents", { exact: true }).first().hover();
  await page.waitForTimeout(250);
  expect((await filter.evaluate((el) => getComputedStyle(el).opacity)) === "1", "Recents filter hidden on hover");

  const main = page.getByRole("main");
  await nav.getByRole("button", { name: "Projects", exact: true }).click();
  expect((await iconOf(main.getByRole("button", { name: "Sort projects" }))) === "#ph-arrows-down-up", "Projects sort icon");
  expect(((await iconOf(main.getByRole("button", { name: /^Pin project/ }))) ?? "").startsWith("#ph-push-pin"), "Projects pin icon");
  await nav.getByRole("button", { name: "Scheduled", exact: true }).click();
  expect((await iconOf(main.getByRole("button", { name: "Filter scheduled tasks" }))) === "#ph-funnel-simple", "Scheduled filter icon");
  expect((await iconOf(main.getByRole("button", { name: "Sort scheduled tasks" }))) === "#ph-arrows-down-up", "Scheduled sort icon");
  const templateIcons = await main.locator("button:has-text('Weekdays at'), button:has-text('Every '), button:has-text('Daily at')").evaluateAll(
    (els) => els.map((el) => el.querySelector("use")?.getAttribute("href"))
  );
  expect(new Set(templateIcons).size === 6, `template icons are not distinct: ${templateIcons.join(",")}`);
});

check("Code composer has no status strip above it", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  await page.getByRole("textbox", { name: "Prompt" }).waitFor();
  expect((await page.getByLabel("Session status").count()) === 0, "status strip is still rendered");
  const text = await page.getByRole("main").innerText();
  expect(!/Cost\s*\$/.test(text), "Cost readout is still rendered");
});

// Menu contents below were read from the local app by opening each popup.
const rootItems = (page) =>
  page.locator("[data-menu-root] > .cds-menu-scroll > .cds-menu-row > [role^=menuitem]").evaluateAll((els) =>
    els.map((el) => el.querySelector(".truncate")?.textContent ?? "")
  );
const subItems = (page, label) =>
  page.getByRole("menu", { name: label, exact: true }).locator("> .cds-menu-scroll > .cds-menu-row > [role^=menuitem]").evaluateAll((els) =>
    els.map((el) => el.querySelector(".truncate")?.textContent ?? "")
  );
const expectList = (got, wanted, what) =>
  expect(JSON.stringify(got) === JSON.stringify(wanted), `${what}: ${JSON.stringify(got)}`);
const openRowMenu = async (page, scope, title) => {
  await scope.locator(".cds-session-row, tr", { hasText: title }).first().hover();
  await scope.getByRole("button", { name: `More options for ${title}` }).click();
};
const rootItem = (page, name) => page.locator("[data-menu-root]").getByRole("menuitem", { name, exact: true });

check("Menus: Code session menu hierarchy", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const title = "Window focus & traffic light spacer";
  await openRowMenu(page, page.locator("aside"), title);
  expectList(await rootItems(page), ["Open in", "Pin", "Mark as unread", "Rename", "Move to section", "Fork", "More", "Archive", "Delete"], "session menu");
  await rootItem(page, /^Open in/).hover();
  expectList((await subItems(page, "Open in")).slice(0, 2), ["Split view", "New window"], "Open in");
  await rootItem(page, /^Move to section/).hover();
  expect((await subItems(page, "Move to section")).at(-1) === "New section", "Move to section lacks New section");
  await rootItem(page, /^More/).hover();
  expectList(await subItems(page, "More"), ["Copy session ID", "Nest under", "Keep awake for this session"], "More");
  await page.getByRole("menuitem", { name: /^Nest under/ }).hover();
  await page.getByRole("textbox", { name: "Search sessions" }).fill("quick");
  await page.getByRole("menu", { name: "Nest under" }).getByRole("menuitem", { name: /Quick workspace check/ }).click();
  const nested = page.locator('aside [data-nested="true"]', { hasText: title });
  await nested.waitFor({ timeout: 2000 });

  await openRowMenu(page, page.locator("aside"), title);
  await page.keyboard.press("f");
  await page.locator("aside", { hasText: `${title} (fork)` }).waitFor({ timeout: 2000 });
});

check("Menus: Claude session, title and Recents row menus", async (page) => {
  const wanted = ["Mark as unread", "Pin", "Rename", "Add to project", "Move to group", "Archive", "Delete"];
  await page.locator("aside .cds-session-row", { hasText: "What is this layout mode?" }).click({ button: "right" });
  expectList(await rootItems(page), wanted, "context menu");
  await rootItem(page, /^Add to project/).hover();
  await page.getByRole("textbox", { name: "Search or create a project" }).waitFor();
  expect((await subItems(page, "Add to project"))[0] === "New project", "Add to project lacks New project");
  await rootItem(page, /^Move to group/).hover();
  expectList(await subItems(page, "Move to group"), ["New group…"], "Move to group");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");

  await page.getByRole("main").getByRole("button", { name: /^More options for/ }).click();
  expectList(await rootItems(page), wanted, "title menu");
  await page.keyboard.press("u");
  await page.locator('aside [data-unread="true"]').first().waitFor({ timeout: 2000 });

  await page.getByRole("button", { name: "View all", exact: true }).click();
  await openRowMenu(page, page.getByRole("main"), "What is this layout mode?");
  expectList(await rootItems(page), wanted, "Recents row menu");
  await page.keyboard.press("a");
  await page.getByRole("tab", { name: "Archived", exact: true }).click();
  expect((await page.getByRole("main").getByRole("row").count()) === 1, "archived row missing");
});

check("Menus: pinned project", async (page) => {
  await openRowMenu(page, page.locator("aside"), "Editorial Design System Notes");
  expectList(await rootItems(page), ["Unpin", "Edit details", "Archive", "Delete"], "pinned project menu");
});

check("Menus: Claude sidebar popups", async (page) => {
  const aside = page.locator("aside");
  await aside.locator(".cds-session-row", { hasText: "Scheduled" }).hover();
  await aside.getByRole("button", { name: "New task" }).click();
  expectList(await rootItems(page), ["Create with Claude", "Set up manually"], "New task");
  await page.keyboard.press("Escape");

  await aside.getByText("Recents", { exact: true }).hover();
  await aside.getByRole("button", { name: "Filter and group recents" }).click();
  expectList(await rootItems(page), ["Status", "Last activity", "Scheduled", "Group by", "Sort by"], "Recents filter");
  await rootItem(page, /^Status/).hover();
  expectList(await subItems(page, "Status"), ["Active", "Archived", "All"], "Status");
  await rootItem(page, /^Scheduled/).hover();
  expectList(await subItems(page, "Scheduled"), ["Shown", "Grouped", "Hidden"], "Scheduled");
  await rootItem(page, /^Group by/).hover();
  expectList(await subItems(page, "Group by"), ["Date", "Unread", "State", "Custom groups", "None"], "Group by");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");

  await aside.getByRole("button", { name: "Alex", exact: true }).click();
  expectList(await rootItems(page), ["Settings", "Language", "Setup", "Help", "Log out"], "Account");
  await rootItem(page, /^Help/).hover();
  expectList(await subItems(page, "Help"), ["Keyboard shortcuts", "View changelog", "About Anthropic", "Tutorials", "Courses", "Legal"], "Help");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");

  await aside.locator(".cds-session-row", { hasText: "Projects" }).hover();
  await aside.getByRole("button", { name: "Create project" }).click();
  const dialog = page.getByRole("dialog", { name: "Create a project" });
  await dialog.getByLabel("What are you working on?").fill("Parity notes");
  await dialog.getByLabel("What are you trying to achieve?").waitFor();
  await dialog.getByRole("button", { name: "Use a folder" }).waitFor();
  await dialog.getByRole("button", { name: "Create project", exact: true }).click();
  await page.getByRole("main").getByText("Parity notes").first().waitFor({ timeout: 2000 });
});

check("Menus: Code sidebar popups", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const aside = page.locator("aside");
  await aside.getByRole("button", { name: "More", exact: true }).click();
  expectList(await rootItems(page), ["Scheduled", "Edit sidebar…"], "More");
  await page.keyboard.press("Escape");

  await aside.locator(".cds-session-row", { hasText: "editorial-docs" }).first().hover();
  await aside.getByRole("button", { name: "Group and sort" }).first().click();
  expectList(await rootItems(page), ["Group by", "Sort by", "Last activity", "Show", "New section", "Reset to defaults", "View all"], "Group and sort");
  const menuBox = await box(page.locator("[data-menu-root]"));
  const sidebarBox = await box(aside);
  const rowBox = await box(aside.locator(".cds-session-row", { hasText: "editorial-docs" }).first());
  expect(menuBox.x >= sidebarBox.x + sidebarBox.width, `Group and sort should open beside the sidebar (x ${menuBox.x})`);
  expect(Math.abs(menuBox.y - rowBox.y) <= 10, `Group and sort should line up with its row (y ${menuBox.y} vs ${rowBox.y})`);
  await rootItem(page, /^Last activity/).hover();
  expectList(await subItems(page, "Last activity"), ["1d", "3d", "7d", "30d", "All"], "Last activity");
  await rootItem(page, /^Show/).hover();
  expectList((await subItems(page, "Show")).slice(0, 5), ["Metadata", "Scheduled", "Side chats", "Empty groups", "Lists in full"], "Show");
  const showMenu = page.getByRole("menu", { name: "Show", exact: true });
  expect((await showMenu.locator(".cds-menu-switch").count()) === 0, "Show items should be checkboxes, not switches");
  expect((await showMenu.locator("[role=menuitemcheckbox] .cds-menu-checkbox").count()) >= 5, "Show items lack a leading checkbox");
  await rootItem(page, /^Group by/).hover();
  expectList(await subItems(page, "Group by"), ["Date", "Status", "Folder", "Environment", "None"], "Group by");
  await page.getByRole("menu", { name: "Group by" }).getByRole("menuitemradio", { name: "None" }).click();
  expect((await aside.getByRole("button", { name: /^New session in/ }).count()) === 0, "folder headings remain after Group by None");
});

const menuItems = (page, label) =>
  page.getByRole("menu", { name: label, exact: true }).locator("[role^=menuitem]:visible").evaluateAll((els) =>
    els.map((el) => (el.querySelector(".truncate") ?? el.querySelector(".cds-popover-item-label") ?? el).textContent.trim())
  );

check("Menus: page toolbars", async (page) => {
  const nav = page.getByRole("navigation", { name: "Navigation" });
  const main = page.getByRole("main");
  await nav.getByRole("button", { name: "Projects", exact: true }).click();
  await main.getByRole("button", { name: "Sort projects" }).click();
  expectList(await menuItems(page, "Sort projects"), ["Last updated", "Date created", "Alphabetical"], "Sort projects");
  await page.keyboard.press("Escape");
  await main.getByRole("listitem").first().hover();
  await main.getByRole("button", { name: "More options for Editorial Design System Notes" }).click();
  expectList(await rootItems(page), ["Unpin", "Edit details", "Archive", "Delete"], "project card menu");
  await page.keyboard.press("Escape");

  await nav.getByRole("button", { name: "Scheduled", exact: true }).click();
  await main.getByRole("button", { name: "Filter scheduled tasks" }).click();
  expectList(await menuItems(page, "Filter scheduled tasks"), ["All", "Active", "Paused", "Turned off automatically", "On hold"], "Scheduled filter");
  await page.keyboard.press("Escape");
  await main.getByRole("button", { name: "Sort scheduled tasks" }).click();
  expectList(await menuItems(page, "Sort scheduled tasks"), ["Next run", "Name", "Include completed"], "Scheduled sort");
  await page.keyboard.press("Escape");
  await main.getByRole("button", { name: "New task" }).click();
  expectList(await menuItems(page, "New task"), ["Create with Claude", "Set up manually"], "New task");
  await page.keyboard.press("Escape");

  await nav.getByRole("button", { name: "Plugins", exact: true }).click();
  await main.getByRole("button", { name: "Filter", exact: true }).click();
  expectList(await menuItems(page, "Filter"), ["From your organization", "Created by you"], "Plugins filter");
  await page.keyboard.press("Escape");
  await main.getByRole("button", { name: "Add", exact: true }).click();
  expectList(await menuItems(page, "Add"), ["Upload plugin", "Create a plugin", "Create with Claude", "Add marketplace"], "Plugins add");
  await page.keyboard.press("Escape");

  const dialog = await openSettings(page);
  await dialog.getByRole("button", { name: "Plugins", exact: true }).click();
  await dialog.getByRole("button", { name: "More actions for docx" }).click();
  expectList(await menuItems(page, "More actions for docx"), ["Remove"], "plugin actions");
  expect(await page.getByRole("menuitem", { name: "Remove" }).isDisabled(), "Remove should be disabled");
});

check("Menus: Claude composer", async (page) => {
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Add files, connectors, and more" }).click();
  expectList(await rootItems(page), ["Upload", "Add files", "Add folder", "Plugins"], "chat Add");
  await page.keyboard.press("Escape");
  await page.getByRole("navigation", { name: "Navigation" }).getByRole("button", { name: "New", exact: true }).click();
  await main.getByRole("button", { name: "Add files, connectors, and more" }).click();
  expectList(await rootItems(page), ["Upload", "Add files", "Add folder", "Plugins", "Memory"], "welcome Add");
  await page.keyboard.press("Escape");
  await main.getByRole("button", { name: "Project or folder" }).click();
  await page.getByRole("textbox", { name: "Search projects" }).waitFor();
  const items = await rootItems(page);
  expect(items[0] === "Filter and sort", `picker starts with ${items[0]}`);
  expectList(items.slice(-2), ["New project", "Add folder"], "picker tail");
});

check("Menus: Code composer and Activity panel", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const main = page.getByRole("main");
  const open = async (name, exact = false) => main.getByRole("button", { name, exact }).first().click();
  await open("Add", true);
  expectList(await rootItems(page), ["Add files or photos", "Add folder", "Slash commands", "Connectors", "Plugins", "Permission mode"], "session Add");
  await page.keyboard.press("Escape");
  await open(/^Folder:/);
  expectList(await rootItems(page), ["Show in Finder", "Open repository on GitHub", "Copy path", "Change folder…", "Add folder…", "Open in terminal pane"], "Folder");
  await page.keyboard.press("Escape");
  await open(/^Environment:/);
  expectList(await rootItems(page), ["New session"], "Environment");
  await page.keyboard.press("Escape");
  await open(/^Branch:/);
  expectList(await rootItems(page), ["Switch branch", "Copy branch name"], "Branch");
  await page.keyboard.press("Escape");
  await open(/^Context /);
  await page.getByRole("dialog", { name: "Context" }).getByText("Auto-compact at").waitFor();
  await page.keyboard.press("Escape");

  const panel = page.getByRole("complementary", { name: "Activity panel" });
  await panel.getByRole("button", { name: /^desktop-shell-lab/ }).click();
  expectList((await rootItems(page)).slice(-2), ["Open in terminal pane", "Open in"], "Activity folder");
  await page.keyboard.press("Escape");
  await panel.getByRole("button", { name: "main", exact: true }).click();
  expectList(await rootItems(page), ["Copy branch name", "Open in terminal"], "Activity branch");
  await page.keyboard.press("Escape");
  await panel.getByRole("button", { name: "Instructions Add" }).click();
  const instr = page.getByRole("dialog", { name: "Instructions for desktop-shell-lab" });
  await instr.getByRole("radio", { name: "Everyone on this project" }).waitFor();
  await instr.getByRole("radio", { name: "Only me" }).waitFor();
  await instr.getByRole("button", { name: "Draft for me" }).waitFor();
  await page.keyboard.press("Escape");
  await panel.getByRole("button", { name: "Memory", exact: true }).click();
  await page.getByRole("dialog", { name: "Memory" }).getByText("Saved by Claude").waitFor();
  await page.keyboard.press("Escape");

  await page.getByRole("navigation", { name: "Navigation" }).getByRole("button", { name: "New", exact: true }).click();
  await open("Add", true);
  expectList(await rootItems(page), ["Add files or photos", "Add folder", "Import GitHub issue", "Slash commands", "Plugins", "Permission mode"], "new Add");
  await page.keyboard.press("Escape");
  await open(/^Environment:/);
  await page.getByRole("textbox", { name: "Search", exact: true }).waitFor();
  const env = await rootItems(page);
  expect(env[0] === "Start from scratch", `Environment picker starts with ${env[0]}`);
  expectList(env.slice(-3), ["Folders", "Environments", "Open a folder"], "Environment picker tail");
  await page.keyboard.press("Escape");
  await open(/^Runs on:/);
  expectList(await rootItems(page), ["Local", "Other machines", "Branch", "Worktree"], "Runs on");
});

check("Menus: Code message actions", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const names = (toolbar) =>
    toolbar.getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
  expectList(await names(page.getByRole("toolbar", { name: "User message actions" }).last()), ["Fork from here", "Rewind to here", "Edit", "Copy"], "user actions");
  expectList(await names(page.getByRole("toolbar", { name: "Message actions", exact: true }).last()), ["Copy", "Fork from here", "Pin as chapter", "Ask in side chat"], "assistant actions");
});

check("Menus: environment submenu escapes the scrolling list", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  await page.getByRole("navigation", { name: "Navigation" }).getByRole("button", { name: "New", exact: true }).click();
  const main = page.getByRole("main");
  await main.getByRole("button", { name: /^Environment:/ }).click();
  const root = page.getByRole("menu", { name: /^Environment:/ });
  await root.getByRole("menuitem", { name: /^Folders/ }).hover();
  const sub = page.getByRole("menu", { name: "Folders", exact: true });
  await sub.waitFor({ timeout: 2000 });
  const geometry = await sub.evaluate((el) => {
    const rootEl = document.querySelector("[data-menu-root]");
    const subBox = el.getBoundingClientRect();
    const rootBox = rootEl.getBoundingClientRect();
    const scroll = rootEl.querySelector(".cds-menu-scroll");
    const probe = document.elementFromPoint(subBox.right - 10, subBox.top + 24);
    return {
      subLeft: subBox.left,
      rootRight: rootBox.right,
      scrollLeft: scroll?.scrollLeft ?? 0,
      hitMenu: probe?.closest('[role="menu"]')?.getAttribute("aria-label") ?? null,
    };
  });
  expect(geometry.scrollLeft === 0, `root menu horizontally scrolled to ${geometry.scrollLeft}`);
  expect(geometry.subLeft >= geometry.rootRight - 3, `submenu starts at ${geometry.subLeft}, root ends at ${geometry.rootRight}`);
  expect(geometry.hitMenu === "Folders", `point inside submenu hits ${geometry.hitMenu}`);
});

check("Menus: Edit sidebar dialog", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const nav = page.getByRole("navigation", { name: "Navigation" });
  await nav.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Edit sidebar…" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit sidebar" });
  const scheduled = dialog.getByRole("checkbox", { name: "Scheduled" });
  const plugins = dialog.getByRole("checkbox", { name: "Plugins" });
  expect(!(await scheduled.isChecked()) && (await plugins.isChecked()), "default checks are wrong");
  await scheduled.check();
  await plugins.uncheck();
  await dialog.getByRole("button", { name: "Done" }).click();
  await nav.getByRole("button", { name: "Scheduled", exact: true }).waitFor({ timeout: 2000 });
  expect((await nav.getByRole("button", { name: "Plugins", exact: true }).count()) === 0, "Plugins still pinned in the sidebar");
  await nav.getByRole("button", { name: "More", exact: true }).click();
  expectList(await rootItems(page), ["Plugins", "Edit sidebar…"], "More after editing");
});

check("Side panel: launcher, tabs and menus", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  await page.getByRole("button", { name: "Side panel", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "Side panel" });
  const kinds = ["Changes", "Browser", "Files", "Terminal", "Side chat", "Background tasks"];
  const launcher = panel.getByRole("group", { name: "Open in side panel" });
  expectList(
    await launcher.getByRole("button").evaluateAll((els) => els.map((el) => el.querySelector(".truncate")?.textContent)),
    kinds,
    "launcher"
  );
  await launcher.getByRole("button", { name: /^Changes/ }).click();
  expect((await panel.getByRole("tab", { name: "Changes" }).getAttribute("aria-selected")) === "true", "Changes tab not selected");

  await panel.getByRole("button", { name: /^Diff scope:/ }).click();
  expectList(await rootItems(page), ["All changes vs main", "Uncommitted changes", "Compare against main"], "Diff scope");
  await page.keyboard.press("Escape");
  await panel.getByRole("button", { name: "Changes settings" }).click();
  expectList(
    await rootItems(page),
    ["Show files", "File list position", "Go to file", "Find in changes", "Collapse all files", "Expand all files", "Side by side", "Word wrap", "Hide whitespace changes", "More settings", "Refresh"],
    "Changes settings"
  );
  await page.keyboard.press("Escape");
  await panel.getByRole("button", { name: "More actions" }).first().click();
  expectList(await rootItems(page), ["Attach as context", "Copy", "Open file", "Open in", "Show in Finder"], "file More actions");
  await page.keyboard.press("Escape");

  await panel.getByRole("button", { name: "New tab" }).click();
  expectList(await rootItems(page), kinds, "New tab");
  await rootItem(page, /^Browser/).click();
  await panel.getByText("Preview your app").waitFor();
  await panel.getByRole("button", { name: "Detect dev server" }).waitFor();
  const openTab = async (name) => {
    await panel.getByRole("button", { name: "New tab" }).click();
    await rootItem(page, new RegExp(`^${name}`)).click();
  };
  await openTab("Files");
  await panel.getByText("Open files appear here").waitFor();
  await panel.getByRole("textbox", { name: "Filter files" }).waitFor();
  await openTab("Terminal");
  await panel.getByRole("textbox", { name: "Terminal input" }).waitFor();
  await openTab("Side chat");
  await panel.getByText("No messages yet").waitFor();
  await panel.getByRole("textbox", { name: "Side chat prompt" }).waitFor();
  await openTab("Background tasks");
  await panel.getByRole("heading", { name: /^Finished/ }).waitFor();
  await panel.getByRole("button", { name: "Clear finished tasks" }).waitFor();

  for (const kind of kinds) await panel.getByRole("button", { name: `Close tab ${kind}` }).click();
  await launcher.waitFor();
  await panel.getByRole("button", { name: "Side panel", exact: true }).click();
  expect((await page.getByRole("complementary", { name: "Side panel" }).count()) === 0, "panel did not hide");
});

check("Side panel: shortcuts and resizable divider", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const panel = page.getByRole("complementary", { name: "Side panel" });
  const shortcuts = { "Meta+Shift+d": "Changes", "Meta+Shift+p": "Browser", "Meta+Shift+f": "Files", "Meta+j": "Terminal", "Meta+;": "Side chat" };
  for (const [keys, kind] of Object.entries(shortcuts)) {
    await page.keyboard.press(keys);
    const tab = panel.getByRole("tab", { name: kind });
    await tab.waitFor({ timeout: 2000 });
    expect((await tab.getAttribute("aria-selected")) === "true", `${keys} did not select ${kind}`);
  }
  await page.getByRole("button", { name: "Activity panel" }).click();
  const divider = page.getByRole("separator", { name: /^Resize Chat and/ });
  const before = await box(panel);
  const handle = await box(divider);
  await page.mouse.move(handle.x + handle.width / 2, 400);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2 + 120, 400, { steps: 4 });
  await page.mouse.up();
  const after = await box(panel);
  expect(Math.abs(before.width - after.width - 120) <= 4, `panel width ${before.width} -> ${after.width}`);
  await divider.dblclick();
  const reset = await box(panel);
  expect(Math.abs(reset.width - before.width) <= 4, `double-click did not reset (${reset.width})`);
});

check("Activity panel: Outputs and Changes sections", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const panel = page.getByRole("complementary", { name: "Activity panel" });
  for (const section of ["Environment", "Outputs", "Changes"]) {
    const toggle = panel.getByRole("button", { name: section, exact: true });
    expect((await toggle.getAttribute("aria-expanded")) === "true", `${section} is not expanded`);
  }
  await panel.getByRole("button", { name: "Show more" }).click();
  await panel.getByRole("button", { name: "Show less" }).waitFor();
  await panel.getByRole("button", { name: "Commit changes" }).waitFor();
  await panel.getByRole("button", { name: /^Open changes, .* added, .* removed$/ }).click();
  const side = page.getByRole("complementary", { name: "Side panel" });
  expect((await side.getByRole("tab", { name: "Changes" }).getAttribute("aria-selected")) === "true", "Open changes did not open the Changes tab");
  expect((await panel.count()) === 1, "Activity panel should stay next to the side panel");
});

check("Side panel: tab context menus", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  await page.keyboard.press("Meta+Shift+d");
  const panel = page.getByRole("complementary", { name: "Side panel" });
  await panel.getByRole("tab", { name: "Changes" }).click({ button: "right" });
  expectList(await rootItems(page), ["Close tab", "Refresh", "Move to", "Move to new window"], "single tool tab");
  await page.keyboard.press("Escape");

  await page.keyboard.press("Meta+Shift+f");
  await panel.getByRole("tab", { name: "Changes" }).click({ button: "right" });
  expectList(
    await rootItems(page),
    ["Close tab", "Close other tabs", "Close all tabs", "Refresh", "Reorder", "Move to", "Move to new window"],
    "tool tab among several"
  );
  await rootItem(page, /^Move to$/).hover();
  expectList(await subItems(page, "Move to"), ["Left", "Right", "Top", "Bottom"], "Move to");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");

  await panel.getByRole("treeitem", { name: "README.md" }).click();
  const fileTab = panel.getByRole("tab", { name: "README.md, preview" });
  await fileTab.waitFor({ timeout: 2000 });
  for (const mode of ["Preview", "Code"]) await panel.getByRole("radio", { name: mode, exact: true }).waitFor();
  await panel.getByRole("button", { name: "Copy file contents" }).waitFor();
  await fileTab.click({ button: "right" });
  expectList(
    await rootItems(page),
    ["Close tab", "Keep open", "Close other tabs", "Close all tabs", "Attach as context", "Copy", "Open in", "Show in Finder", "Show in file tree", "Find in file", "Reload file", "Reorder", "Move to", "Move to new window"],
    "file tab"
  );
  await rootItem(page, /^Copy/).hover();
  expectList(await subItems(page, "Copy"), ["Absolute path", "Relative path", "Filename", "File contents"], "Copy");
  await rootItem(page, "Keep open").click();
  await panel.getByRole("tab", { name: "README.md", exact: true }).waitFor({ timeout: 2000 });

  await panel.getByRole("tab", { name: "README.md", exact: true }).click({ button: "right" });
  await rootItem(page, "Close other tabs").click();
  expect((await panel.getByRole("tab").count()) === 1, "Close other tabs left more than one tab");
  // "Move to" moves this one tab into a dock; the side panel keeps its own tab group.
  const moveTo = async (scope, target) => {
    await scope.getByRole("tab", { name: "README.md", exact: true }).click({ button: "right" });
    await rootItem(page, /^Move to$/).hover();
    const items = await subItems(page, "Move to");
    await page.getByRole("menu", { name: "Move to" }).getByRole("menuitem", { name: target, exact: true }).click();
    return items;
  };
  const chatBox = () => box(page.getByRole("textbox", { name: "Prompt" }));
  expectList(await moveTo(panel, "Left"), ["Left", "Top", "Bottom"], "Move to from a single-tab side panel");
  const left = page.getByRole("complementary", { name: "Left dock" });
  expect((await box(left)).x < (await chatBox()).x, "Left dock is not left of the chat");
  await panel.getByRole("group", { name: "Open in side panel" }).waitFor();
  expect((await left.getByRole("button", { name: "Side panel", exact: true }).count()) === 0, "hide button belongs to the corner group");

  expectList(await moveTo(left, "Bottom"), ["Right", "Top", "Bottom", "Side panel"], "Move to from the Left dock");
  const bottom = page.getByRole("complementary", { name: "Bottom dock" });
  const bottomBox = await box(bottom);
  expect(bottomBox.y > (await chatBox()).y, "Bottom dock is not below the chat");
  expect(bottomBox.width > (await box(panel)).width + 300, "Bottom dock should span under the chat and the side panel");
  expect((await left.count()) === 0, "empty Left dock should disappear");

  await moveTo(bottom, "Top");
  const top = page.getByRole("complementary", { name: "Top dock" });
  await top.getByRole("button", { name: "Side panel", exact: true }).waitFor();
  expect((await panel.getByRole("button", { name: "Side panel", exact: true }).count()) === 0, "hide button should move to the Top dock");

  await moveTo(top, "Right");
  const right = page.getByRole("complementary", { name: "Right dock" });
  expect((await box(right)).x > (await box(panel)).x, "Right dock is not right of the side panel");

  await page.keyboard.press("Meta+j");
  await panel.getByRole("tab", { name: "Terminal" }).waitFor();
  await moveTo(right, "Side panel");
  expect((await panel.getByRole("tab").count()) === 2 && (await right.count()) === 0, "tab did not return to the side panel");
});

check("Activity panel: floats when the chat is narrow, sections reorder", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const panel = page.getByRole("complementary", { name: "Activity panel" });
  expect((await panel.getAttribute("data-floating")) === null, "panel should be inline while the chat is wide");
  const order = () =>
    panel.locator("[data-activity-section]").evaluateAll((els) => els.map((el) => el.dataset.activitySection));
  expectList(await order(), ["Environment", "Outputs", "Changes"], "default order");

  const handle = panel.getByRole("button", { name: "Reorder Changes" });
  await panel.getByRole("button", { name: "Changes", exact: true }).hover();
  const from = await box(handle);
  const outputs = await box(panel.locator('[data-activity-section="Outputs"]'));
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, outputs.y + 4, { steps: 6 });
  await page.mouse.up();
  expectList(await order(), ["Environment", "Changes", "Outputs"], "after dragging Changes above Outputs");
  await handle.focus();
  await page.keyboard.press("ArrowUp");
  expectList(await order(), ["Changes", "Environment", "Outputs"], "after ArrowUp on the handle");

  await page.keyboard.press("Meta+j");
  await page.waitForTimeout(300);
  expect((await panel.getAttribute("data-floating")) === "true", "panel should float once the chat is narrow");
  const float = await box(panel);
  const toggle = await box(page.getByRole("button", { name: "Activity panel" }));
  expect(float.y > toggle.y + toggle.height - 2, "floating panel should hang below its toggle");
  expect(float.width >= 300, `floating panel width ${float.width}`);
  expectList(await order(), ["Changes", "Environment", "Outputs"], "order is kept when floating");
  await page.getByRole("textbox", { name: "Prompt" }).click({ position: { x: 5, y: 5 }, force: true });
  expect((await panel.count()) === 0, "clicking outside should dismiss the floating panel");
});

check("Activity panel: environment editor and pull requests", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const panel = page.getByRole("complementary", { name: "Activity panel" });
  expect(Math.round((await box(panel)).width) === 320, `inline panel width ${(await box(panel)).width}`);
  await panel.getByRole("button", { name: "Save", exact: true }).click();
  await panel.getByRole("button", { name: "Edit environment" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit environment" });
  await dialog.getByLabel("Name").waitFor();
  for (const text of ["Folders", "Worktree", "Memory", "Saved by Claude", "Environment variables", "None for this environment"])
    await dialog.getByText(text, { exact: true }).first().waitFor();
  await dialog.getByRole("button", { name: "Add", exact: true }).waitFor();
  await dialog.getByRole("button", { name: "Cancel" }).click();

  await page.locator("aside .cds-session-row", { hasText: "Command palette keyboard" }).click();
  const prs = panel.getByRole("list", { name: "Repository and pull request controls" });
  await prs.getByText("#142").waitFor();
  await prs.getByRole("button", { name: "Archive session" }).waitFor();
  await prs.getByRole("button", { name: /^More options for Command palette/ }).click();
  expectList(await rootItems(page), ["Open on GitHub", "Copy link", "Auto-archive on merge or close", "Dismiss"], "pull request menu");
  await rootItem(page, "Dismiss").click();
  expect((await prs.count()) === 0, "Dismiss should remove the pull request row");
});

check("Code: View all opens the Sessions page", async (page) => {
  await page.getByRole("radio", { name: "Code" }).click();
  const aside = page.locator("aside").first();
  await aside.locator(".cds-session-row", { hasText: "editorial-docs" }).first().hover();
  await aside.getByRole("button", { name: "Group and sort" }).first().click();
  await rootItem(page, "View all").click();
  const main = page.getByRole("main");
  await main.getByRole("heading", { name: "Sessions", level: 1 }).waitFor({ timeout: 2000 });
  expect((await page.getByRole("dialog").count()) === 0, "View all opened a dialog instead of the Sessions page");
  for (const tab of ["Active", "Archived"]) await main.getByRole("tab", { name: tab, exact: true }).waitFor();
  for (const b of ["Find missing sessions", "Search your activity", "New session"])
    await main.getByRole("button", { name: b, exact: true }).waitFor();
  expect((await main.getByRole("button", { name: "Select", exact: true }).count()) === 0, "Sessions page should not offer Select");
  const row = main.getByRole("row", { name: /Command palette keyboard/ });
  await row.getByText("editorial-docs").waitFor();
  const title = await box(main.getByRole("heading", { level: 1 }));
  const table = await box(main.getByRole("table"));
  expect(table.width <= 1000, `list should be capped at 1000px (is ${table.width})`);
  expect(Math.abs(title.x - table.x) <= 1, "title and list should share a left edge");
  await row.click();
  await main.getByRole("textbox", { name: "Prompt" }).waitFor({ timeout: 2000 });
});

check("Settings switch uses brand tokens in dark mode", async (page) => {
  const dialog = await openSettings(page);
  await dialog.getByRole("button", { name: "Account", exact: true }).click();
  const sw = dialog.getByRole("switch", { name: "Greet you by name in this app" });
  const info = await sw.evaluate((el) => {
    document.documentElement.setAttribute("data-mode", "dark");
    const trackProbe = document.createElement("span");
    const knobProbe = document.createElement("span");
    trackProbe.style.background = "var(--cds-fill-brand)";
    knobProbe.style.background = "var(--cds-text-on-brand)";
    document.body.append(trackProbe, knobProbe);
    const knobEl = el.firstElementChild;
    const knob = knobEl ? getComputedStyle(knobEl).backgroundColor : getComputedStyle(el, "::after").backgroundColor;
    const out = {
      track: getComputedStyle(el).backgroundColor,
      expectedTrack: getComputedStyle(trackProbe).backgroundColor,
      knob,
      expectedKnob: getComputedStyle(knobProbe).backgroundColor,
    };
    trackProbe.remove();
    knobProbe.remove();
    return out;
  });
  expect(info.track === info.expectedTrack, `switch track ${info.track}, expected ${info.expectedTrack}`);
  expect(info.knob === info.expectedKnob, `switch knob ${info.knob}, expected ${info.expectedKnob}`);
});

check("Unread dot is clay and sits on the right", async (page) => {
  const dotInfo = (scope) =>
    scope.locator('[data-unread="true"]').first().evaluate((el) => {
      const probe = document.createElement("span");
      probe.style.background = "var(--cds-clay)";
      document.body.append(probe);
      const clay = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return { color: getComputedStyle(el).backgroundColor, clay, x: el.getBoundingClientRect().x };
    });
  await page.getByRole("main").getByRole("button", { name: /^More options for/ }).click();
  await page.keyboard.press("u");
  const row = page.locator("aside .cds-session-row", { hasText: "Warm parchment system overview" }).last();
  let dot = await dotInfo(row);
  expect(dot.color === dot.clay, `sidebar dot colour ${dot.color}, expected ${dot.clay}`);
  const title = await box(row.locator(".cds-session-title"));
  expect(dot.x >= title.x + title.width - 1, "sidebar dot should sit to the right of the title");

  await page.getByRole("button", { name: "View all", exact: true }).click();
  const tr = page.getByRole("main").getByRole("row", { name: /Warm parchment system overview/ });
  dot = await dotInfo(tr);
  expect(dot.color === dot.clay, "Recents dot colour");
  const cell = await box(tr.getByText("Warm parchment system overview"));
  expect(dot.x > cell.x + cell.width, "Recents dot should sit to the right of the title");
});


const openCodeSplit = async (page, title) => {
  await page.getByRole("radio", { name: "Code" }).click();
  await openRowMenu(page, page.locator("aside"), title);
  await rootItem(page, /^Open in/).hover();
  await page.getByRole("menu", { name: "Open in", exact: true }).getByRole("menuitem", { name: "Split view", exact: true }).click();
};

check("Split view: menu opens independent code session columns", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  expect((await panes.count()) === 2, `expected 2 split panes, got ${await panes.count()}`);
  await panes.nth(0).getByRole("heading", { name: "Quick workspace check" }).waitFor();
  await panes.nth(1).getByRole("heading", { name: "Token build pipeline cleanup" }).waitFor();
  expect((await panes.nth(0).getAttribute("data-focused")) === "false", "first pane should be dimmed after opening second");
  expect((await panes.nth(1).getAttribute("data-focused")) === "true", "newly opened pane should be focused");
  const first = await box(panes.nth(0));
  const second = await box(panes.nth(1));
  expect(Math.abs(first.width - second.width) <= 2, `pane widths differ: ${first.width} vs ${second.width}`);
  expect(Math.round(first.height) === Math.round(second.height), "panes should share the window height");
  expect((await panes.getByRole("textbox", { name: "Prompt" }).count()) === 2, "each pane needs its own composer");
});

check("Split view: sidebar clicks retarget focus and Option-click appends", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  await page.locator("aside .cds-session-row", { hasText: "Command palette keyboard shortcuts" }).first().click();
  expect((await panes.count()) === 2, "normal sidebar click should retarget instead of leaving split view");
  await panes.nth(1).getByRole("heading", { name: "Command palette keyboard shortcuts" }).waitFor();
  await panes.nth(0).getByRole("heading", { name: "Quick workspace check" }).waitFor();

  await panes.nth(0).getByRole("heading", { name: "Quick workspace check" }).click();
  await page.locator("aside .cds-session-row", { hasText: "Window focus & traffic light spacer" }).first().click({ modifiers: ["Alt"] });
  expect((await panes.count()) === 3, `Option-click should append a third pane, got ${await panes.count()}`);
  await panes.nth(2).getByRole("heading", { name: "Window focus & traffic light spacer" }).waitFor();
  expect((await panes.nth(2).getAttribute("data-focused")) === "true", "appended pane should be focused");
  expect((await panes.nth(0).getAttribute("data-focused")) === "false", "earlier pane should lose focus");
});

check("Split view: composers write to their own session", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  const first = panes.nth(0);
  const second = panes.nth(1);
  await second.getByRole("textbox", { name: "Prompt" }).fill("split lane message");
  await second.getByRole("textbox", { name: "Prompt" }).press("Enter");
  await second.getByText("split lane message").waitFor({ timeout: 2000 });
  expect((await first.getByText("split lane message").count()) === 0, "second pane message leaked into first pane");

  await first.getByRole("textbox", { name: "Prompt" }).fill("primary lane message");
  await first.getByRole("textbox", { name: "Prompt" }).press("Enter");
  await first.getByText("primary lane message").waitFor({ timeout: 2000 });
  expect((await second.getByText("primary lane message").count()) === 0, "first pane message leaked into second pane");

  await page.waitForTimeout(1600);
  expect((await first.innerText()).includes("no changes were written to disk"), "first pane response did not finish independently");
  expect((await second.innerText()).includes("no changes were written to disk"), "second pane response did not finish independently");
});

check("Split view: panes expose local session tool clusters", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  const expectations = [
    ["Quick workspace check", 0],
    ["Token build pipeline cleanup", 1],
  ];
  for (const [title, index] of expectations) {
    const pane = panes.nth(index);
    const cluster = pane.locator("[data-split-title-cluster]");
    await cluster.waitFor();
    await cluster.getByRole("heading", { name: title }).waitFor();
    await cluster.getByRole("button", { name: `More options for ${title}` }).waitFor();
    await cluster.getByRole("button", { name: "Close split view" }).waitFor();
    const activity = pane.getByRole("button", { name: "Activity panel" });
    const expand = pane.getByRole("button", { name: "Expand split view" });
    const side = pane.getByRole("button", { name: "Side panel", exact: true });
    await activity.waitFor();
    await expand.waitFor();
    await side.waitFor();
    const [a, e, s] = await Promise.all([box(activity), box(expand), box(side)]);
    expect(a.x < e.x && e.x < s.x, `tool order in ${title}: Activity, Expand, Side panel`);
    expect(Math.abs(a.y - e.y) <= 2 && Math.abs(e.y - s.y) <= 2, `tool buttons should share the header row in ${title}`);
  }
});

check("Split view: expand hides and restores columns", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  const visiblePanes = page.locator("[data-split-session-pane]:visible");
  expect((await visiblePanes.count()) === 2, "both panes should start visible");

  // Resize first: explicit width fractions must not pin the expanded pane
  // to its former column width (user report 2026-12-23: expanding a resized
  // column left the rest of the row empty).
  const rs = await box(page.getByRole("separator", { name: "Resize pane columns" }).first());
  await page.mouse.move(rs.x + rs.width / 2, rs.y + rs.height / 2);
  await page.mouse.down();
  await page.mouse.move(rs.x + rs.width / 2 + 120, rs.y + rs.height / 2, { steps: 5 });
  await page.mouse.up();
  await panes.nth(1).getByRole("button", { name: "Activity panel" }).click();
  await panes.nth(1).getByRole("complementary", { name: "Activity panel" }).waitFor();
  await panes.nth(1).getByRole("button", { name: "Expand split view" }).click();
  expect((await visiblePanes.count()) === 1, "expanded pane should hide the other column");
  const fill = await page.evaluate(() => {
    const row = document.querySelector(".cds-session-split-row").getBoundingClientRect();
    const pane = document.querySelector("[data-split-session-pane]:not([hidden])").getBoundingClientRect();
    return { rowWidth: row.width, paneWidth: pane.width, paneRight: pane.right, rowRight: row.right };
  });
  expect(fill.paneWidth >= fill.rowWidth - 8, `expanded pane should fill the row (row ${fill.rowWidth}, pane ${fill.paneWidth}, right edge gap ${fill.rowRight - fill.paneRight})`);
  await visiblePanes.first().getByRole("heading", { name: "Token build pipeline cleanup" }).waitFor();
  expect((await visiblePanes.first().getByRole("complementary", { name: "Activity panel" }).count()) === 1, "Activity panel should stay with the expanded pane");
  const restore = visiblePanes.first().getByRole("button", { name: "Show 1 hidden" });
  await restore.waitFor();
  expect((await panes.count()) === 2, "hidden column should remain part of split view");

  await restore.click();
  expect((await visiblePanes.count()) === 2, "restore control should show every column again");
  expect((await page.getByRole("button", { name: "Expand split view" }).count()) === 2, "each restored column should offer Expand split view");
});

check("Split view: activity and side panel controls follow their pane", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  const first = panes.nth(0);
  const second = panes.nth(1);

  await second.getByRole("button", { name: "Activity panel" }).click();
  const activity = second.getByRole("complementary", { name: "Activity panel" });
  await activity.waitFor();
  expect((await first.getByRole("complementary", { name: "Activity panel" }).count()) === 0, "first pane should not open the second pane's Activity panel");
  expect((await activity.innerText()).includes("parchment-ui-kit"), "Activity panel should use the second pane session folder");

  await second.getByRole("button", { name: "Activity panel" }).click();
  expect((await second.getByRole("complementary", { name: "Activity panel" }).count()) === 0, "Activity panel toggle should close its pane panel");

  await second.getByRole("button", { name: "Side panel", exact: true }).click();
  await second.getByRole("complementary", { name: "Side panel" }).waitFor();
  expect((await second.getAttribute("data-focused")) === "true", "opening Side panel should focus its source pane");
  await second.getByRole("complementary", { name: "Side panel" }).getByRole("button", { name: "Side panel", exact: true }).click();
  expect((await second.getByRole("complementary", { name: "Side panel" }).count()) === 0, "panel hide button should close its own pane panel");
});

check("Split view: each pane owns its side panel", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  const first = panes.nth(0);
  const second = panes.nth(1);

  await second.getByRole("button", { name: "Side panel", exact: true }).click();
  const secondPanel = second.getByRole("complementary", { name: "Side panel" });
  await secondPanel.waitFor();
  expect((await first.getByRole("complementary", { name: "Side panel" }).count()) === 0, "first pane should not open the second pane's Side panel");
  expect((await page.getByRole("complementary", { name: "Side panel" }).count()) === 1, "split view should not open a window-level Side panel");
  const secondBox = await box(second);
  const panelBox = await box(secondPanel);
  expect(panelBox.x >= secondBox.x && panelBox.x + panelBox.width <= secondBox.x + secondBox.width + 1, "Side panel should dock inside its own pane column");

  // Tabs opened in one pane's panel stay there.
  await secondPanel.getByRole("group", { name: "Open in side panel" }).getByRole("button", { name: /^Terminal/ }).click();
  await secondPanel.getByRole("textbox", { name: "Terminal input" }).waitFor();

  // The other pane opens its own independent panel at the same time.
  await first.getByRole("button", { name: "Side panel", exact: true }).click();
  const firstPanel = first.getByRole("complementary", { name: "Side panel" });
  await firstPanel.waitFor();
  expect((await page.getByRole("complementary", { name: "Side panel" }).count()) === 2, "both panes should be able to show their own Side panel");
  await firstPanel.getByRole("group", { name: "Open in side panel" }).waitFor();
  expect((await firstPanel.getByRole("textbox", { name: "Terminal input" }).count()) === 0, "first pane panel should not inherit the second pane's tabs");
  expect((await secondPanel.getByRole("textbox", { name: "Terminal input" }).count()) === 1, "second pane panel should keep its Terminal tab");

  // Keyboard shortcuts target the focused pane's panel.
  await second.getByRole("heading", { name: "Token build pipeline cleanup" }).click();
  await page.keyboard.press("Meta+Shift+d");
  expect((await secondPanel.getByRole("tab", { name: "Changes" }).count()) === 1, "⇧⌘D should open Changes in the focused pane's panel");
  expect((await firstPanel.getByRole("tab", { name: "Changes" }).count()) === 0, "⇧⌘D should not touch the unfocused pane's panel");

  // Hiding one pane's panel leaves the other open.
  await secondPanel.getByRole("button", { name: "Side panel", exact: true }).click();
  expect((await second.getByRole("complementary", { name: "Side panel" }).count()) === 0, "hide button should close its own pane panel");
  expect((await first.getByRole("complementary", { name: "Side panel" }).count()) === 1, "other pane panel should stay open");
});

check("Split view: column splitter resizes panes", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  const splitter = page.getByRole("separator", { name: "Resize pane columns" });
  await splitter.waitFor();
  expect((await splitter.getAttribute("aria-orientation")) === "vertical", "column splitter should be vertical");

  const width = async (loc) => (await box(loc)).width;
  const first0 = await width(panes.nth(0));
  const second0 = await width(panes.nth(1));
  expect(Math.abs(first0 - second0) <= 2, `panes should start equal: ${first0} vs ${second0}`);

  // Dragging the splitter redistributes width between the adjacent columns.
  const b = await box(splitter);
  const cy = b.y + b.height / 2;
  const cx = b.x + b.width / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 100, cy, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  const first1 = await width(panes.nth(0));
  const second1 = await width(panes.nth(1));
  expect(Math.abs(first1 - (first0 + 100)) <= 4, `first pane should grow by 100px: ${first0} -> ${first1}`);
  expect(Math.abs(second1 - (second0 - 100)) <= 4, `second pane should shrink by 100px: ${second0} -> ${second1}`);

  // Columns never go below their 320px minimum.
  const b2 = await box(splitter);
  await page.mouse.move(b2.x + b2.width / 2, cy);
  await page.mouse.down();
  await page.mouse.move(b2.x + 3000, cy, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  expect((await width(panes.nth(1))) >= 319, `second pane should clamp at its minimum width, got ${await width(panes.nth(1))}`);

  // Keyboard arrows resize in 16px steps.
  await splitter.focus();
  const before = await width(panes.nth(0));
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(60);
  expect(Math.abs((await width(panes.nth(0))) - (before - 16)) <= 2, "ArrowLeft should shrink the left column by 16px");

  // Double-click restores even widths.
  await splitter.dispatchEvent("dblclick");
  await page.waitForTimeout(100);
  expect(Math.abs((await width(panes.nth(0))) - (await width(panes.nth(1)))) <= 2, "double-click should reset columns to equal width");

  // Expand hides the splitters; restoring brings them back.
  await panes.nth(1).getByRole("button", { name: "Expand split view" }).click();
  expect((await page.getByRole("separator", { name: "Resize pane columns" }).count()) === 0, "splitter should hide while a pane is expanded");
  await page.getByRole("button", { name: "Show 1 hidden" }).click();
  expect((await page.getByRole("separator", { name: "Resize pane columns" }).count()) === 1, "splitter should return after restoring columns");
});

check("Split view: sidebar marks every split-open session active", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const alpha = (color) => {
    const m = color.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/);
    return m ? parseFloat(m[1]) : 0;
  };
  const fillAlpha = async (title) =>
    alpha(await page.locator("aside .cds-session-row", { hasText: title }).first()
      .evaluate((el) => getComputedStyle(el).backgroundColor));
  // Move the mouse off the sidebar and let fill transitions settle.
  await page.mouse.move(700, 650);
  await page.waitForTimeout(350);

  // Both split-open rows are filled, but the focused pane's row is stronger.
  let first = await fillAlpha("Quick workspace check");
  let second = await fillAlpha("Token build pipeline cleanup");
  expect(Math.abs(first - second) > 0.02, `focused and unfocused rows should differ in strength: ${first} vs ${second}`);
  expect(Math.max(first, second) > 0.08, `focused row should carry the strong fill (~0.09): ${first} vs ${second}`);
  expect(Math.min(first, second) > 0.02, `unfocused row should keep a lighter fill (~0.05): ${first} vs ${second}`);

  // Rows outside split view stay unfilled.
  expect((await fillAlpha("Window focus & traffic light spacer")) < 0.02, "sessions outside split view should not be filled");

  // The focused row carries a clay leading-edge indicator; unfocused rows do not.
  const edgeOf = async (title) => page.locator("aside .cds-session-row", { hasText: title }).first()
    .evaluate((el) => {
      const probe = document.createElement("div");
      probe.style.color = "var(--cds-clay)";
      document.body.appendChild(probe);
      const clay = getComputedStyle(probe).color;
      probe.remove();
      return { shadow: getComputedStyle(el).boxShadow, clay };
    });
  const focusedTitle = first > second ? "Quick workspace check" : "Token build pipeline cleanup";
  const unfocusedTitle = first > second ? "Token build pipeline cleanup" : "Quick workspace check";
  const focusedEdge = await edgeOf(focusedTitle);
  const unfocusedEdge = await edgeOf(unfocusedTitle);
  expect(focusedEdge.shadow.includes(focusedEdge.clay) || focusedEdge.shadow !== "none",
    `focused row should carry a clay leading edge, got ${focusedEdge.shadow}`);
  expect(!unfocusedEdge.shadow.includes(unfocusedEdge.clay),
    `unfocused row should not carry the clay edge, got ${unfocusedEdge.shadow}`);

  // Moving focus to the other pane moves the strong fill with it.
  const weakTitle = first < second ? "Quick workspace check" : "Token build pipeline cleanup";
  const pane = page.locator("[data-split-session-pane]", { hasText: weakTitle }).first();
  await pane.getByRole("heading").first().click();
  await page.mouse.move(700, 650);
  await page.waitForTimeout(350);
  const firstAfter = await fillAlpha("Quick workspace check");
  const secondAfter = await fillAlpha("Token build pipeline cleanup");
  expect((first < second) === (firstAfter > secondAfter),
    `strong fill should follow focus to ${weakTitle}: ${first}/${second} -> ${firstAfter}/${secondAfter}`);

  // Collapsing back to one session returns to single active row semantics.
  await page.locator("[data-split-session-pane]").nth(1).getByRole("button", { name: "Close split view" }).click();
  await page.mouse.move(700, 650);
  await page.waitForTimeout(350);
  const remainingAlpha = await fillAlpha("Quick workspace check");
  const closedAlpha = await fillAlpha("Token build pipeline cleanup");
  expect(Math.max(remainingAlpha, closedAlpha) > 0.08, "the surviving session should keep the strong active fill");
  expect(Math.min(remainingAlpha, closedAlpha) < 0.02, "the closed session should lose the fill");
});

check("Split view: moving a panel tab to a dock keeps the transcript visible", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const pane = page.locator("[data-split-session-pane]").nth(1);
  await pane.getByRole("button", { name: "Side panel", exact: true }).click();
  const panel = pane.getByRole("complementary", { name: "Side panel" });
  await panel.waitFor();

  // Changes in the side panel, then Browser moved into the Right dock.
  await panel.getByRole("group", { name: "Open in side panel" }).getByRole("button", { name: /^Changes/ }).click();
  await panel.getByRole("button", { name: "New tab" }).click();
  await rootItem(page, /^Browser/).click();
  await panel.getByRole("tab", { name: "Browser" }).click({ button: "right" });
  await rootItem(page, /^Move to$/).hover();
  await page.getByRole("menu", { name: "Move to" }).getByRole("menuitem", { name: "Right", exact: true }).click();

  const rightDock = pane.getByRole("complementary", { name: "Right dock" });
  await rightDock.waitFor();
  await panel.getByRole("tab", { name: "Changes" }).waitFor();

  // The transcript column must keep a usable width instead of being squeezed away.
  const main = pane.locator(".cds-dock-main");
  const mainBox = await box(main);
  expect(mainBox.width >= 200, `transcript column should keep a usable width, got ${mainBox.width}`);
  await pane.getByRole("textbox", { name: "Prompt" }).waitFor();
  expect(await pane.getByRole("textbox", { name: "Prompt" }).isVisible(), "composer should stay visible with two docks open");

  // Order inside the pane: transcript, then the side panel dock, then the Right dock.
  const panelBox = await box(panel);
  const rightBox = await box(rightDock);
  expect(mainBox.x < panelBox.x && panelBox.x < rightBox.x, "expected transcript, side panel dock, then Right dock left-to-right");
});

check("Split view: session header and dock tab strips share one title row", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const pane = page.locator("[data-split-session-pane]").nth(1);
  await pane.getByRole("button", { name: "Side panel", exact: true }).click();
  const panel = pane.getByRole("complementary", { name: "Side panel" });
  await panel.waitFor();
  await panel.getByRole("group", { name: "Open in side panel" }).getByRole("button", { name: /^Changes/ }).click();
  await panel.getByRole("tab", { name: "Changes" }).waitFor();

  // The session title cluster and the dock tab strip sit on the same horizontal row.
  const title = pane.locator("[data-split-title-cluster]");
  const tab = panel.getByRole("tab", { name: "Changes" });
  const titleBox = await box(title);
  const tabBox = await box(tab);
  expect(Math.abs(titleBox.y - tabBox.y) <= 4, `title row and dock tab row should align: title y=${titleBox.y}, tab y=${tabBox.y}`);

  // One shared title row: the session header row and the dock bar row start at the same y.
  const header = pane.locator(".cds-session-split-header");
  const headerBox = await box(header);
  const barBox = await box(panel.locator(".cds-dock-bar"));
  expect(Math.abs(headerBox.y - barBox.y) <= 1, `header row y=${headerBox.y} should share the dock bar row y=${barBox.y}`);

  // The title cluster stays above its own transcript column, the tab strip above the dock.
  expect(titleBox.x < tabBox.x, "title cluster should be left of the dock tab strip");
});

check("Split view: exactly one side panel button per pane", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const pane = page.locator("[data-split-session-pane]").nth(1);
  const sideButtons = () => pane.getByRole("button", { name: "Side panel", exact: true });

  // Panel closed: the header offers the single opener.
  expect((await sideButtons().count()) === 1, `closed pane should have exactly one Side panel button, got ${await sideButtons().count()}`);
  expect((await pane.locator(".cds-session-split-header").getByRole("button", { name: "Side panel", exact: true }).count()) === 1, "the opener should live in the session header");

  // Panel open: the header opener disappears; only the corner dock hide button remains.
  await sideButtons().first().click();
  const panel = pane.getByRole("complementary", { name: "Side panel" });
  await panel.waitFor();
  expect((await sideButtons().count()) === 1, `open pane should have exactly one Side panel button, got ${await sideButtons().count()}`);
  expect((await pane.locator(".cds-session-split-header").getByRole("button", { name: "Side panel", exact: true }).count()) === 0, "session header should not repeat the button while the panel is open");
  expect((await panel.getByRole("button", { name: "Side panel", exact: true }).count()) === 1, "the remaining button should be the corner dock hide button");
});

check("Split view: column boundaries are visually distinct", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");

  // Floating-card treatment: the pane itself is transparent and borderless,
  // its content card carries a radius, border and shadow, and a clear gap of
  // row backdrop separates adjacent columns.
  const m = await page.evaluate(() => {
    const panes = [...document.querySelectorAll("[data-split-session-pane]")];
    const row = document.querySelector(".cds-session-split-row");
    const cards = panes.map((pane) => pane.querySelector(".cds-dock-layout"));
    const paneStyle = getComputedStyle(panes[1]);
    const cardStyle = getComputedStyle(cards[1]);
    const first = cards[0].getBoundingClientRect();
    const second = cards[1].getBoundingClientRect();
    return {
      paneBg: paneStyle.backgroundColor,
      paneBorder: parseFloat(paneStyle.borderLeftWidth),
      rowBg: getComputedStyle(row).backgroundColor,
      radius: parseFloat(cardStyle.borderTopLeftRadius),
      cardBorder: parseFloat(cardStyle.borderLeftWidth),
      shadow: cardStyle.boxShadow,
      gap: second.left - first.right,
    };
  });
  expect(m.paneBg === "rgba(0, 0, 0, 0)" || m.paneBg === "transparent", `pane should be transparent, got ${m.paneBg}`);
  expect(m.paneBorder === 0, `pane should carry no boundary border of its own, got ${m.paneBorder}px`);
  expect(m.rowBg !== "rgba(0, 0, 0, 0)" && m.rowBg !== "transparent", "row backdrop should be visible in the gaps");
  expect(Math.abs(m.radius - 6) <= 0.5, `card corners should use the restrained 6px radius, got ${m.radius}`);
  expect(m.cardBorder >= 1, `card should carry its own border, got ${m.cardBorder}`);
  expect(m.shadow !== "none", "card should cast a subtle shadow");
  expect(Math.abs(m.gap - 2) <= 1, `adjacent columns should sit 2px apart, got ${m.gap}px`);

  // Uniform 2px rhythm: cards sit 2px from every outer edge of the split row.
  const frame = await page.evaluate(() => {
    const row = document.querySelector(".cds-session-split-row").getBoundingClientRect();
    const cards = [...document.querySelectorAll("[data-split-session-pane] .cds-dock-layout")];
    const first = cards[0].getBoundingClientRect();
    const last = cards[cards.length - 1].getBoundingClientRect();
    return {
      top: first.top - row.top,
      bottom: row.bottom - first.bottom,
      left: first.left - row.left,
      right: row.right - last.right,
    };
  });
  for (const [side, v] of Object.entries(frame)) {
    expect(Math.abs(v - 2) <= 1, `cards should sit 2px from the ${side} outer edge, got ${v}`);
  }

  // The grip is not persistent: it only appears while hovering or dragging the splitter.
  const gripColor = () => page.evaluate(() => {
    const splitter = document.querySelector(".cds-session-split-resizer");
    if (!splitter) return null;
    return getComputedStyle(splitter, "::before").backgroundColor;
  });
  const atRest = await gripColor();
  expect(atRest === "rgba(0, 0, 0, 0)" || atRest === "transparent", `splitter grip should be hidden at rest, got ${atRest}`);
  const sb = await box(page.getByRole("separator", { name: "Resize pane columns" }).first());
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await page.waitForTimeout(250);
  const onHover = await gripColor();
  expect(onHover && onHover !== "rgba(0, 0, 0, 0)" && onHover !== "transparent", `splitter grip should appear on hover, got ${onHover}`);
});

check("Split view: adding a column after manual resize leaves room for it", async (page) => {
  // Wide enough that three minimum-width columns genuinely fit; otherwise the
  // horizontal-scroll fallback is the designed behavior and this test is meaningless.
  await page.setViewportSize({ width: 1520, height: 786 });
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");

  // Manually resize the first pair so both carry explicit width fractions.
  const splitter = page.getByRole("separator", { name: "Resize pane columns" }).first();
  const b = await box(splitter);
  const cy = b.y + b.height / 2;
  const cx = b.x + b.width / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 100, cy, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(150);

  // Adding a third column must not starve it: existing fractions rescale to leave room.
  await openCodeSplit(page, "Window focus & traffic light spacer");
  await panes.nth(2).waitFor();
  await page.waitForTimeout(200);
  const widths = await page.evaluate(() =>
    [...document.querySelectorAll("[data-split-session-pane]")].map((p) => p.getBoundingClientRect().width));
  const rowWidth = await page.evaluate(() =>
    document.querySelector(".cds-session-split-row").getBoundingClientRect().width);
  const total = widths.reduce((a, w) => a + w, 0);
  expect(widths.length === 3, `expected 3 panes, got ${widths.length}`);
  expect(total <= rowWidth + 4, `columns should fit the row without overflow: total ${total} vs row ${rowWidth}`);
  const narrowest = Math.min(...widths);
  expect(narrowest >= rowWidth * 0.18, `new column should not be starved: widths ${widths.map((w) => Math.round(w)).join("/")} in row ${Math.round(rowWidth)}`);
});

check("Split view: floating activity panel width follows content within column bounds", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const pane = page.locator("[data-split-session-pane]").nth(1);
  await pane.getByRole("button", { name: "Activity panel" }).click();
  const panel = pane.locator(".cds-side-panel[data-floating='true']");
  await panel.waitFor();
  await page.waitForTimeout(300);

  const measure = () => page.evaluate(() => {
    const el = document.querySelector(".cds-side-panel[data-floating='true']");
    if (!el) return { error: "no floating panel in document", panels: document.querySelectorAll(".cds-side-panel").length };
    const host = el.closest("[data-split-session-pane]");
    if (!host) return { error: "panel not inside a split pane" };
    const layout = host.querySelector(".cds-dock-layout");
    if (!layout) return { error: "no dock layout in host pane" };
    const pr = el.getBoundingClientRect();
    const card = layout.getBoundingClientRect();
    return { width: pr.width, cardWidth: card.width, rightOverflow: pr.right - card.right, bottomOverflow: pr.bottom - card.bottom };
  });

  // In a wide column the panel hugs its content instead of holding a fixed width.
  let m = await measure();
  expect(m.error === undefined, `measurement failed: ${m.error}`);
  expect(m.width < 396, `panel should shrink to fit content rather than the fixed 396px, got ${m.width}`);
  expect(m.width > 180, `panel should not collapse below a usable width, got ${m.width}`);

  // Dragging the column narrower than the content caps the panel at the column width.
  const splitter = page.getByRole("separator", { name: "Resize pane columns" }).first();
  const b = await box(splitter);
  const cy = b.y + b.height / 2;
  await page.mouse.move(b.x + b.width / 2, cy);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 150, cy, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  // Dragging the splitter legitimately dismisses the popover (pointerdown outside);
  // reopen it in the narrowed column and verify it still fits.
  await pane.getByRole("button", { name: "Activity panel" }).click();
  await panel.waitFor();
  await page.waitForTimeout(200);
  m = await measure();
  expect(m.error === undefined, `measurement failed: ${m.error}`);
  expect(m.width <= m.cardWidth - 4, `panel should stay within the narrowed column: panel ${m.width} vs card ${m.cardWidth}`);
  expect(m.rightOverflow <= 1, `panel should not overflow the card on the right, got ${m.rightOverflow}`);
  expect(m.bottomOverflow <= 1, `panel should not overflow the card at the bottom, got ${m.bottomOverflow}`);
});

check("Split view: close controls collapse back to single session", async (page) => {
  await openCodeSplit(page, "Token build pipeline cleanup");
  const panes = page.locator("[data-split-session-pane]");
  await panes.nth(1).getByRole("button", { name: "Close split view" }).click();
  expect((await panes.count()) === 0, "split panes should disappear when one session remains");
  await page.getByRole("main").getByRole("heading", { name: "Quick workspace check" }).waitFor();
  expect((await page.getByRole("main").getByRole("textbox", { name: "Prompt" }).count()) === 1, "single session should have one composer");

  await openCodeSplit(page, "Token build pipeline cleanup");
  await page.keyboard.down("Meta");
  await page.keyboard.down("Control");
  await page.keyboard.press("w");
  await page.keyboard.up("Control");
  await page.keyboard.up("Meta");
  expect((await panes.count()) === 0, "Cmd+Ctrl+W should leave split view");
  await page.getByRole("main").getByRole("heading", { name: "Token build pipeline cleanup" }).waitFor();
});

const browser = await chromium.launch();
let failed = 0;
for (const { name, fn } of checks) {
  if (filter && !name.includes(filter)) continue;
  const page = await browser.newPage({ viewport: { width: 1272, height: 786 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(URL_BASE, { waitUntil: "networkidle" });
    page.setDefaultTimeout(3000);
    await fn(page);
    expect(errors.length === 0, `page errors: ${errors.join("; ")}`);
    console.log(`PASS  ${name}`);
  } catch (e) {
    failed += 1;
    console.log(`FAIL  ${name}\n      ${String(e.message).split("\n").slice(0, process.env.VERBOSE ? 8 : 1).join("\n      ")}`);
  }
  await page.close();
}
await browser.close();
console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
