/**
 * Lightweight zero-dependency warm syntax highlighter emitting .tok-* classes
 * defined in Layer 2 (claude-classic-prose.css).
 */

export type TokenClass =
  | "tok-plain"
  | "tok-comment"
  | "tok-keyword"
  | "tok-string"
  | "tok-number"
  | "tok-func"
  | "tok-type"
  | "tok-attr"
  | "tok-punct";

export interface SyntaxToken {
  cls: TokenClass;
  text: string;
}

const KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "function",
  "return",
  "export",
  "import",
  "from",
  "default",
  "if",
  "else",
  "for",
  "while",
  "switch",
  "case",
  "break",
  "continue",
  "type",
  "interface",
  "extends",
  "implements",
  "class",
  "new",
  "async",
  "await",
  "try",
  "catch",
  "finally",
  "throw",
  "as",
  "true",
  "false",
  "null",
  "undefined",
  "typeof",
  "keyof",
  "in",
  "of",
  "def",
  "elif",
  "None",
  "True",
  "False",
]);

const TYPES = new Set([
  "string",
  "number",
  "boolean",
  "void",
  "unknown",
  "never",
  "Record",
  "Promise",
  "HTMLElement",
  "PointerEvent",
  "KeyboardEvent",
  "ReactNode",
  "CSSProperties",
  "AudioContext",
]);

export function tokenizeCode(code: string, lang = "ts"): SyntaxToken[] {
  const normalized = lang.toLowerCase();
  if (normalized === "html" || normalized === "xml" || normalized === "svg") {
    return tokenizeHtml(code);
  }
  if (normalized === "css") {
    return tokenizeCss(code);
  }
  return tokenizeScript(code);
}

function tokenizeScript(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  const pattern =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][\w$]*\b)(?=\s*\()|(\b[A-Za-z_$][\w$]*\b)(?=\s*:)|(\b[A-Za-z_$][\w$]*\b)|([{}()[\].,:;?+\-*/=<>!&|]+)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ cls: "tok-plain", text: code.slice(lastIndex, match.index) });
    }

    const [full, comment, str, num, fn, attr, ident, punct] = match;
    if (comment) {
      tokens.push({ cls: "tok-comment", text: comment });
    } else if (str) {
      tokens.push({ cls: "tok-string", text: str });
    } else if (num) {
      tokens.push({ cls: "tok-number", text: num });
    } else if (fn) {
      tokens.push({ cls: KEYWORDS.has(fn) ? "tok-keyword" : "tok-func", text: fn });
    } else if (attr) {
      tokens.push({ cls: KEYWORDS.has(attr) ? "tok-keyword" : "tok-attr", text: attr });
    } else if (ident) {
      if (KEYWORDS.has(ident)) {
        tokens.push({ cls: "tok-keyword", text: ident });
      } else if (TYPES.has(ident) || /^[A-Z][A-Za-z0-9_]*$/.test(ident)) {
        tokens.push({ cls: "tok-type", text: ident });
      } else {
        tokens.push({ cls: "tok-plain", text: ident });
      }
    } else if (punct) {
      tokens.push({ cls: "tok-punct", text: punct });
    } else {
      tokens.push({ cls: "tok-plain", text: full });
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < code.length) {
    tokens.push({ cls: "tok-plain", text: code.slice(lastIndex) });
  }
  return tokens;
}

function tokenizeHtml(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  const pattern =
    /(<!--[\s\S]*?-->)|(<\/?[A-Za-z][\w-]*)|(\s+[A-Za-z_:][\w:.-]*)(?==)|(="[^"]*"|='[^']*')|(\/?>)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ cls: "tok-plain", text: code.slice(lastIndex, match.index) });
    }
    const [full, comment, tag, attr, val, close] = match;
    if (comment) tokens.push({ cls: "tok-comment", text: comment });
    else if (tag) tokens.push({ cls: "tok-keyword", text: tag });
    else if (attr) tokens.push({ cls: "tok-attr", text: attr });
    else if (val) {
      tokens.push({ cls: "tok-punct", text: "=" });
      tokens.push({ cls: "tok-string", text: val.slice(1) });
    } else if (close) tokens.push({ cls: "tok-punct", text: close });
    else tokens.push({ cls: "tok-plain", text: full });

    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < code.length) {
    tokens.push({ cls: "tok-plain", text: code.slice(lastIndex) });
  }
  return tokens;
}

function tokenizeCss(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  const pattern =
    /(\/\*[\s\S]*?\*\/)|(--[a-zA-Z0-9_-]+)|(#[0-9a-fA-F]{3,8}\b)|(\b\d+(?:\.\d+)?(?:px|rem|em|%|ms|s|vh|vw)?\b)|([a-z-]+)(?=\s*:)|([{}();:,])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ cls: "tok-plain", text: code.slice(lastIndex, match.index) });
    }
    const [full, comment, cssVar, hex, num, prop, punct] = match;
    if (comment) tokens.push({ cls: "tok-comment", text: comment });
    else if (cssVar) tokens.push({ cls: "tok-func", text: cssVar });
    else if (hex) tokens.push({ cls: "tok-string", text: hex });
    else if (num) tokens.push({ cls: "tok-number", text: num });
    else if (prop) tokens.push({ cls: "tok-attr", text: prop });
    else if (punct) tokens.push({ cls: "tok-punct", text: punct });
    else tokens.push({ cls: "tok-plain", text: full });

    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < code.length) {
    tokens.push({ cls: "tok-plain", text: code.slice(lastIndex) });
  }
  return tokens;
}
