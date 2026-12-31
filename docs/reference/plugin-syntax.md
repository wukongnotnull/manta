# Extension syntax highlighting

[中文开发指南](../extensions/README.md) · [能力与权限](../extensions/capabilities.md)

An extension adds highlighting for a language through `contributes.syntaxes` in `manta-extension.json`:

```json
{
  "id": "typst",
  "title": "Typst",
  "scopeName": "source.typst",
  "path": "syntaxes/typst.tmLanguage.json",
  "configuration": "syntaxes/language-configuration.json",
  "extensions": [".typ"],
  "filenames": []
}
```

- `path` is a TextMate grammar in JSON (at most 1 MiB) whose `scopeName` matches the entry.
  Keys the TextMate engine does not use are dropped.
- `include` may name `#repository` entries, `$self`, `$base`, or another `syntaxes` scope in the
  same extension; those must resolve when the extension is approved, or its card shows the error. An
  include of a scope outside the extension (for example an embedded `source.js`) is allowed but
  resolves to nothing, so that region stays plain.
- `configuration` (optional, at most 64 KiB) sets comment markers, brackets, auto-closing and
  surrounding pairs. Every marker is printable text on one line. Auto-closing and surrounding
  pairs are at most 8 characters, because the editor types them as you type. Comment markers and
  brackets can be up to 128. `validate:plugin` refuses an entry that breaks these limits; Manta
  skips just that entry and loads the rest. Without `autoClosingPairs`, Manta auto-closes only the
  brackets that fit in 8 characters.
- An extension can contribute up to 16 syntaxes. Scope names must be unique within the extension.

## How Manta uses it

- While an extension is enabled, its syntax colors every file whose name or extension it declares,
  replacing Manta's own guess for that file. For example, a MATLAB extension that claims `.m` wins
  over Manta's Objective-C, an OCaml extension that claims `.ml` wins over F#, a Julia extension wins
  over Manta's basic Julia colors, and a Haskell or Erlang extension colors `.hs` or `.erl` files that
  Manta maps but has no grammar for.
- The exception is a file Manta opens as TypeScript, JavaScript, JSON, CSS, SCSS, Less, HTML or
  Markdown: those keep Manta's language, because it also drives completions, diagnostics, or
  Markdown features. An extension can supply colors for a more specific compound extension such
  as `.component.ts` or `.component.html` while Manta keeps the underlying language and its editing
  rules. Broad extensions and exact names cannot override these languages. JSP (`.jsp`, `.jspf`)
  still allows full replacement because Manta shows it as HTML only until a grammar is available.
- When several enabled syntaxes claim a file, an exact file name wins over an extension, a longer
  extension wins over a shorter one, and an exact tie goes to the lower syntax id
  (`plugin:...`), so the winner does not depend on load order. There is no per-file language
  picker yet, so an extension that claims a broad extension such as `.txt` highlights every such file
  while it is enabled; disable the extension to get Manta's own colors back.
- Grammars load when a matching file opens, compile once in a worker, and stay warm while you
  type. Each line has the same limits as Manta's own grammars (1,000 characters, 50 ms); from a
  line that exceeds them, the rest of the file stays plain.
- Highlighting is applied as Monaco semantic tokens, so while a new pass runs the previous colors
  stay in place, shifted by your edits.
- A worker that stops reporting progress for 2 seconds or crashes is terminated, the language stays
  plain, and the extension card says highlighting stopped.
- Files over 500,000 characters or 20,000 lines stay plain.
- Highlighting follows the extension live: enabling, updating or disabling it re-highlights open
  files without a reload.
