/**
 * KODEX Studio — Smart Editor Logic  (v6 — Stable & Smart)
 * =========================================================
 * FEATURES:
 *  - Jedi-powered autocomplete with rich two-row dropdown (ES5-safe, AbortController)
 *  - Local fallback completions with keyword/builtin/for-var/import awareness
 *  - Ruff real-time linting: debounced, skips unchanged code, cancels stale requests
 *  - Ghost-text AI inline suggestions (Llama → Jedi fallback), no race conditions
 *  - Error tooltip on hover showing fix suggestions + Ask AI button
 *  - Tab accepts ghost text → Jedi dropdown → indent (priority order)
 *  - Ctrl+Space force-opens Jedi dropdown, clears ghost first
 *  - Escape closes tooltip + ghost + dropdown
 *  - Cursor position tracking in status bar
 *  - Inline error diagnostics panel below each error line
 *  - Smart bracket/quote auto-pairing
 *  - AI Analyze with Llama 3
 *  - Smart input() dialog for interactive programs
 */

var editor;
var currentLanguage = "python";
var _lintMarks = [];
var _lintTimer = null;
var _completionTimer = null;
var _lintIssuesCache = [];
var _errorTooltipEl = null;
var _diagnosticWidgets = [];
var _aiToolbarTimer = null;
var _aiToolbarEl = null;

const LANG_SUPPORT = {
    python:     { supported: true,  name: "Python",     codemirror: "python" },
    javascript: { supported: false, name: "JavaScript", codemirror: "javascript" },
    java:       { supported: false, name: "Java",       codemirror: "text/x-java" },
    cpp:        { supported: false, name: "C++",        codemirror: "text/x-c++src" },
    html:       { supported: false, name: "HTML",       codemirror: "htmlmixed" },
    css:        { supported: false, name: "CSS",        codemirror: "css" },
};

const _PYTHON_KEYWORDS = [
    'False','None','True','and','as','assert','async','await','break',
    'class','continue','def','del','elif','else','except','finally',
    'for','from','global','if','import','in','is','lambda','nonlocal',
    'not','or','pass','raise','return','try','while','with','yield',
];
const _PYTHON_BUILTINS = [
    'abs','all','any','ascii','bin','bool','bytearray','bytes','callable',
    'chr','classmethod','compile','complex','delattr','dict','dir','divmod',
    'enumerate','eval','exec','filter','float','format','frozenset',
    'getattr','globals','hasattr','hash','help','hex','id','input','int',
    'isinstance','issubclass','iter','len','list','locals','map','max',
    'memoryview','min','next','object','oct','open','ord','pow','print',
    'property','range','repr','reversed','round','set','setattr','slice',
    'sorted','staticmethod','str','sum','super','tuple','type','vars','zip',
    'os','sys','math','random','re','json','datetime','time','collections',
    'itertools','functools','pathlib','copy','io','threading','subprocess',
    'logging','unittest','argparse','typing','dataclasses','abc',
    'append','extend','insert','remove','pop','clear','index','count',
    'sort','reverse','update','keys','values','items','get','setdefault',
    'strip','lstrip','rstrip','split','rsplit','join','replace','startswith',
    'endswith','upper','lower','title','capitalize','find','rfind',
    'encode','decode','read','write','close','seek','tell','readline',
    'readlines','writelines','flush','isdigit','isalpha','isalnum',
    'isupper','islower','isspace','zfill','center','ljust','rjust',
    'self','cls','args','kwargs',
    '__init__','__str__','__repr__','__len__','__iter__','__next__',
    '__getitem__','__setitem__','__contains__','__call__','__enter__',
    '__exit__','__del__','__class__','__name__','__doc__','__module__',
    '__dict__','__file__','__all__','__version__',
];

const _PYTHON_SNIPPETS = {
    'def':   { text: 'def function_name(self):\n    pass', label: 'def → function definition' },
    'class': { text: 'class ClassName:\n    def __init__(self):\n        pass', label: 'class → class definition' },
    'for':   { text: 'for item in collection:\n    pass', label: 'for → for loop' },
    'while': { text: 'while condition:\n    pass', label: 'while → while loop' },
    'if':    { text: 'if condition:\n    pass', label: 'if → if statement' },
    'try':   { text: 'try:\n    pass\nexcept Exception as e:\n    print(e)', label: 'try → try/except block' },
    'with':  { text: 'with open("file.txt", "r") as f:\n    data = f.read()', label: 'with → context manager' },
    'print': { text: 'print()', label: 'print → print function' },
    'import':{ text: 'import ', label: 'import → import module' },
    'from':  { text: 'from module import name', label: 'from → from...import' },
    'lambda':{ text: 'lambda x: x', label: 'lambda → lambda expression' },
    'list':  { text: '[item for item in iterable]', label: 'list → list comprehension' },
    'dict':  { text: '{key: value for key, value in items}', label: 'dict → dict comprehension' },
};

const _TYPE_ICONS = {
    function:  "ƒ",
    class:     "◈",
    module:    "▣",
    keyword:   "⌘",
    instance:  "○",
    statement: "▶",
    param:     "⬡",
    path:      "📁",
    snippet:   "✦",
};

const _TYPE_COLORS = {
    function:  "#059669",
    class:     "#1D4ED8",
    module:    "#0284C7",
    keyword:   "#EA580C",
    instance:  "#D97706",
    statement: "#2563EB",
    param:     "#0EA5E9",
    snippet:   "#F97316",
};

const _ERROR_FIXES = {
    'F401': { desc: 'Remove unused import', action: 'remove_line' },
    'F841': { desc: 'Remove unused variable or use it', action: 'highlight' },
    'E302': { desc: 'Add 2 blank lines before function/class', action: 'add_blank_lines' },
    'E303': { desc: 'Remove extra blank lines', action: 'remove_blank_lines' },
    'E301': { desc: 'Add 1 blank line before method', action: 'add_blank_line' },
    'E101': { desc: 'Use consistent indentation (spaces)', action: 'fix_indent' },
    'E111': { desc: 'Fix indentation to 4 spaces', action: 'fix_indent' },
    'E117': { desc: 'Over-indented', action: 'fix_indent' },
    'E201': { desc: 'Remove whitespace after opening bracket', action: 'trim' },
    'E202': { desc: 'Remove whitespace before closing bracket', action: 'trim' },
    'E211': { desc: 'Remove whitespace before parenthesis', action: 'trim' },
    'E225': { desc: 'Add spaces around operator', action: 'highlight' },
    'E231': { desc: 'Add space after comma/colon', action: 'highlight' },
    'E251': { desc: 'Remove spaces around keyword = sign', action: 'highlight' },
    'E261': { desc: 'Add at least two spaces before inline comment', action: 'highlight' },
    'E262': { desc: 'Inline comment should start with #', action: 'highlight' },
    'E271': { desc: 'Fix multiple spaces after keyword', action: 'trim' },
    'E303': { desc: 'Too many blank lines', action: 'remove_blank_lines' },
    'W291': { desc: 'Remove trailing whitespace', action: 'trim_trailing' },
    'W292': { desc: 'Add newline at end of file', action: 'add_newline' },
    'W293': { desc: 'Remove whitespace from blank line', action: 'trim_trailing' },
    'F811': { desc: 'Variable redefined — rename or remove duplicate', action: 'highlight' },
    'F821': { desc: 'Undefined name — check spelling or add import', action: 'highlight' },
    'E711': { desc: 'Use "is None" instead of "== None"', action: 'highlight' },
    'E712': { desc: 'Use "is True/False" instead of "== True/False"', action: 'highlight' },
    'B006': { desc: 'Do not use mutable default argument', action: 'highlight' },
    'C401': { desc: 'Unnecessary generator, use set comprehension', action: 'highlight' },
    'N801': { desc: 'Class name should use CapWords convention', action: 'highlight' },
    'N802': { desc: 'Function name should be lowercase', action: 'highlight' },
    'N806': { desc: 'Variable in function should be lowercase', action: 'highlight' },
};

function _buildLocalWordList(code) {
    var words = _PYTHON_KEYWORDS.concat(_PYTHON_BUILTINS);
    var wordSet = {};
    words.forEach(function(w) { wordSet[w] = true; });

    // Collect def/class names
    var defMatches = code.match(/\b(?:def|class)\s+([a-zA-Z_]\w*)/g) || [];
    defMatches.forEach(function(m) {
        var name = m.replace(/^(?:def|class)\s+/, "");
        wordSet[name] = true;
    });

    // Collect variable assignments  (x = ..., self.x = ..., for x in ...)
    var varMatches = code.match(/\b([a-zA-Z_]\w*)\s*(?:=|\+=|-=|\*=)/g) || [];
    varMatches.forEach(function(m) {
        var name = m.replace(/\s*(?:=|\+=|-=|\*=).*$/, "").trim();
        if (name.length > 1 && name.indexOf(".") === -1) wordSet[name] = true;
    });

    // for VAR in ...
    var forMatches = code.match(/\bfor\s+([a-zA-Z_]\w*)\s+in\b/g) || [];
    forMatches.forEach(function(m) {
        var name = m.replace(/^for\s+/, "").replace(/\s+in$/, "").trim();
        if (name.length > 1) wordSet[name] = true;
    });

    // import X  /  from X import Y
    var importMatches = code.match(/\bimport\s+([a-zA-Z_][\w.]*)/g) || [];
    importMatches.forEach(function(m) {
        var name = m.replace(/^import\s+/, "").trim().split(".")[0];
        if (name.length > 1) wordSet[name] = true;
    });

    var fromImportMatches = code.match(/\bfrom\s+[\w.]+\s+import\s+([a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*)/g) || [];
    fromImportMatches.forEach(function(m) {
        var importPart = m.replace(/^.*import\s+/, "");
        importPart.split(/\s*,\s*/).forEach(function(name) {
            name = name.trim();
            if (name.length > 1) wordSet[name] = true;
        });
    });

    // All other identifiers in code (for user-defined names in scope)
    var allWords = code.match(/\b[a-zA-Z_][a-zA-Z0-9_]{1,}\b/g) || [];
    allWords.forEach(function(w) { wordSet[w] = true; });

    return Object.keys(wordSet);
}

function _rankWord(w) {
    // Lower = higher priority in dropdown
    if (_PYTHON_KEYWORDS.indexOf(w) !== -1)  return 0;
    if (_PYTHON_BUILTINS.indexOf(w) !== -1)  return 1;
    if (w.charAt(0) === "_")                  return 4;   // dunder / private last
    return 2;
}

function _pythonHintLocal(cm) {
    var cur   = cm.getCursor();
    var token = cm.getTokenAt(cur);
    var start = token.start;
    var end   = cur.ch;
    var prefix = token.string.slice(0, end - start);

    // Don't suggest inside strings or comments
    if (token.type === "string" || token.type === "comment") {
        return { list: [], from: CodeMirror.Pos(cur.line, start), to: CodeMirror.Pos(cur.line, end) };
    }

    var allWords = _buildLocalWordList(cm.getValue());
    var lp = prefix.toLowerCase();

    var filtered = (lp.length === 0)
        ? allWords
        : allWords.filter(function(w) { return w.toLowerCase().indexOf(lp) === 0; });

    filtered.sort(function(a, b) {
        var ra = _rankWord(a), rb = _rankWord(b);
        if (ra !== rb) return ra - rb;
        // Exact case-match first
        var ea = (a.indexOf(prefix) === 0) ? 0 : 1;
        var eb = (b.indexOf(prefix) === 0) ? 0 : 1;
        if (ea !== eb) return ea - eb;
        return a.localeCompare(b);
    });

    // Build rich display items — show type icon for keywords/builtins
    var list = filtered.slice(0, 50).map(function(w) {
        var rank = _rankWord(w);
        var icon  = rank === 0 ? _TYPE_ICONS.keyword  : rank === 1 ? _TYPE_ICONS.instance : "·";
        var color = rank === 0 ? _TYPE_COLORS.keyword : rank === 1 ? _TYPE_COLORS.instance : "#f8f8f2";
        var typeLabel = rank === 0 ? "keyword" : rank === 1 ? "builtin" : "";
        return {
            text:        w,
            displayText: w,
            render: function(el) {
                el.style.display       = "flex";
                el.style.flexDirection = "column";
                el.style.padding       = "4px 10px";
                var r1 = document.createElement("div");
                r1.className = "cm-hint-row1";
                r1.innerHTML =
                    '<span class="cm-hint-icon" style="color:' + color + '">' + icon + '</span>' +
                    '<span class="cm-hint-name">' + escapeHtml(w) + '</span>' +
                    (typeLabel ? '<span class="cm-hint-type" style="color:' + color + '">' + typeLabel + '</span>' : "");
                el.appendChild(r1);
            },
        };
    });

    return {
        list: list,
        from: CodeMirror.Pos(cur.line, start),
        to:   CodeMirror.Pos(cur.line, end),
    };
}

function _getCompletionRange(cm) {
    var cur   = cm.getCursor();
    var token = cm.getTokenAt(cur);

    // After a dot: complete from cursor position (empty prefix, Jedi gives full list)
    if (token.string === ".") {
        return {
            from: CodeMirror.Pos(cur.line, cur.ch),
            to:   CodeMirror.Pos(cur.line, cur.ch),
        };
    }

    // Operator or punctuation with no identifier — complete from cursor
    if (!token.type || token.type === "operator") {
        return {
            from: CodeMirror.Pos(cur.line, cur.ch),
            to:   CodeMirror.Pos(cur.line, cur.ch),
        };
    }

    // Normal identifier token: replace from token start to cursor
    return {
        from: CodeMirror.Pos(cur.line, token.start),
        to:   CodeMirror.Pos(cur.line, cur.ch),
    };
}

function _pythonHintJedi(cm, callback) {
    var cur = cm.getCursor();
    var code = cm.getValue();
    var range = _getCompletionRange(cm);
    var local = _pythonHintLocal(cm);
    // Jedi expects 1-based lines, 0-based columns (character offset in line)
    var jediLine   = cur.line + 1;   // convert 0-based → 1-based
    var jediColumn = cur.ch;         // already 0-based column offset

    // Use AbortController for broader browser support
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timeoutId  = controller ? setTimeout(function() { controller.abort(); }, 2500) : null;

    fetch(
        (window.API ? window.API.BASE_URL : "/api") + "/completions",
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: code, line: jediLine, column: jediColumn }),
            signal: controller ? controller.signal : undefined,
        }
    )
    .then(function(r) {
        if (timeoutId) clearTimeout(timeoutId);
        return r.ok ? r.json() : Promise.reject("not ok");
    })
    .then(function(data) {
        var items = data && data.completions;
        if (!items || items.length === 0) { callback(local); return; }

        var list = items.map(function(c) {
            var icon      = _TYPE_ICONS[c.type]  || "·";
            var iconColor = _TYPE_COLORS[c.type] || "#f8f8f2";
            return {
                text:        c.name,
                displayText: c.name,
                hint: function(cm_inner, data_inner, completion) {
                    // Replace exactly the typed prefix with the full name
                    cm_inner.replaceRange(completion.text, data_inner.from, data_inner.to, "complete");
                },
                render: function(el) {
                    el.style.display       = "flex";
                    el.style.flexDirection = "column";
                    el.style.padding       = "4px 10px";
                    var r1 = document.createElement("div");
                    r1.className = "cm-hint-row1";
                    r1.innerHTML =
                        '<span class="cm-hint-icon" style="color:' + iconColor + '">' + icon + '</span>' +
                        '<span class="cm-hint-name">' + escapeHtml(c.name) + '</span>' +
                        (c.type ? '<span class="cm-hint-type" style="color:' + iconColor + '">' + escapeHtml(c.type) + '</span>' : "");
                    el.appendChild(r1);
                    if (c.doc && c.doc.trim()) {
                        var r2 = document.createElement("div");
                        r2.className = "cm-hint-row2";
                        r2.textContent = c.doc.split(/[.\n]/)[0].trim().slice(0, 120);
                        el.appendChild(r2);
                    }
                },
            };
        });
        callback({ list: list, from: range.from, to: range.to });
    })
    .catch(function() {
        if (timeoutId) clearTimeout(timeoutId);
        callback(local);
    });
}
_pythonHintJedi.async = true;

function _shouldTriggerCompletion(cm, typedChar) {
    if (currentLanguage !== "python") return false;

    var cur   = cm.getCursor();
    var token = cm.getTokenAt(cur);

    // Never inside strings or comments
    if (token.type === "string" || token.type === "comment") return false;

    // Always trigger after dot (attribute access)
    if (typedChar === ".") return true;

    // Never on pure punctuation / operators
    if ("(){}[];,".indexOf(typedChar) !== -1) return false;
    if (!/^[a-zA-Z0-9_ ]$/.test(typedChar)) return false;

    // Numbers alone don't need completions
    if (/^\d+$/.test(token.string)) return false;

    // Trigger as soon as we have at least 1 alpha/underscore character
    if (/^[a-zA-Z_]/.test(token.string) && token.string.length >= 1) return true;

    // Space: trigger after keywords that are always followed by a name
    if (typedChar === " ") {
        var lineUpToCursor = cm.getLine(cur.line).substring(0, cur.ch).trim();
        return /^(import|from|def|class|return|yield|raise|except|as|and|or|not|in|is)$/.test(lineUpToCursor) ||
               /\b(import|from|as)\s+$/.test(lineUpToCursor);
    }

    return false;
}

function _triggerJediCompletion(cm, typedChar) {
    clearTimeout(_completionTimer);
    // Dot completions feel instant; identifier completions slightly delayed
    var delay = typedChar === "." ? 50 : 120;
    _completionTimer = setTimeout(function() {
        // Don't open a second dropdown if one is already active
        if (cm.state.completionActive && cm.state.completionActive.widget) return;
        cm.showHint({
            hint:           _pythonHintJedi,
            completeSingle: false,
            alignWithWord:  true,
            closeOnUnfocus: true,
            // Prevent CodeMirror from auto-completing when only 1 result
            // unless the user pressed Ctrl+Space
            extraKeys: {
                "Tab":   function(cm_inner) {
                    var active = cm_inner.state.completionActive;
                    if (active && active.widget) active.widget.pick();
                },
            },
        });
    }, delay);
}

if (typeof CodeMirror !== "undefined" && CodeMirror.registerHelper) {
    CodeMirror.registerHelper("hint", "python", _pythonHintLocal);
}

function _clearLint() {
    _lintMarks.forEach(function(m) { try { m.clear(); } catch (_) {} });
    _lintMarks = [];
    _clearDiagnosticWidgets();
    if (editor) {
        editor.clearGutter("CodeMirror-lint-markers");
        var lc = editor.lineCount();
        for (var i = 0; i < lc; i++) {
            editor.removeLineClass(i, "background", "cm-lint-line-error");
            editor.removeLineClass(i, "background", "cm-lint-line-warning");
        }
    }
}

function _clearDiagnosticWidgets() {
    _diagnosticWidgets.forEach(function(w) { try { w.clear(); } catch(_) {} });
    _diagnosticWidgets = [];
}

function _createDiagnosticWidget(row, issue) {
    var widget = document.createElement("div");
    widget.className = "cm-diagnostic-widget " + (issue.severity === "error" ? "cm-diagnostic-error" : "cm-diagnostic-warning");

    var icon = issue.severity === "error" ? "✕" : "⚠";
    var fixInfo = _ERROR_FIXES[issue.code] || null;
    var fixHtml = fixInfo ? '<span class="cm-diagnostic-fix">💡 ' + escapeHtml(fixInfo.desc) + '</span>' : '';

    widget.innerHTML =
        '<span class="cm-diagnostic-icon">' + icon + '</span>' +
        '<span class="cm-diagnostic-code">' + escapeHtml(issue.code || '') + '</span>' +
        '<span class="cm-diagnostic-msg">' + escapeHtml(issue.message) + '</span>' +
        fixHtml;

    if (fixInfo && fixInfo.action === 'remove_line') {
        var fixBtn = document.createElement("button");
        fixBtn.className = "cm-diagnostic-fix-btn";
        fixBtn.textContent = "Fix";
        fixBtn.title = "Apply quick fix";
        fixBtn.onclick = function(e) {
            e.stopPropagation();
            _applyQuickFix(issue, row);
        };
        widget.appendChild(fixBtn);
    }

    return widget;
}

function _applyQuickFix(issue, row) {
    if (!editor) return;
    var fix = _ERROR_FIXES[issue.code];
    if (!fix) return;

    if (fix.action === 'remove_line') {
        var from = { line: row, ch: 0 };
        var to = { line: row + 1, ch: 0 };
        if (row >= editor.lineCount() - 1) {
            to = { line: row, ch: editor.getLine(row).length };
            if (row > 0) from = { line: row - 1, ch: editor.getLine(row - 1).length };
        }
        editor.replaceRange("", from, to);
        _setStatus("Fixed: " + issue.code, "ok", 2500);
    } else if (fix.action === 'add_blank_lines') {
        editor.replaceRange("\n\n", { line: row, ch: 0 });
        _setStatus("Fixed: " + issue.code, "ok", 2500);
    } else if (fix.action === 'add_blank_line') {
        editor.replaceRange("\n", { line: row, ch: 0 });
        _setStatus("Fixed: " + issue.code, "ok", 2500);
    } else if (fix.action === 'trim_trailing') {
        var lineText = editor.getLine(row);
        var trimmed = lineText.replace(/\s+$/, '');
        editor.replaceRange(trimmed, { line: row, ch: 0 }, { line: row, ch: lineText.length });
        _setStatus("Fixed: " + issue.code, "ok", 2500);
    } else if (fix.action === 'add_newline') {
        var lastLine = editor.lineCount() - 1;
        var lastLineText = editor.getLine(lastLine);
        if (lastLineText.length > 0) {
            editor.replaceRange("\n", { line: lastLine, ch: lastLineText.length });
        }
        _setStatus("Fixed: " + issue.code, "ok", 2500);
    }
    setTimeout(_triggerRuffLint, 300);
}

function _applyLintResults(issues) {
    _clearLint();
    if (!editor || !issues || issues.length === 0) return;
    _lintIssuesCache = issues;

    var totalLines = editor.lineCount();
    var lineIssueMap = {};

    issues.forEach(function(issue) {
        var row = Math.max(0, Math.min(issue.row || 0, totalLines - 1));
        var endRow = Math.max(0, Math.min(issue.endRow || row, totalLines - 1));
        var lineLen = (editor.getLine(row) || "").length;
        var col = Math.max(0, Math.min(issue.col || 0, lineLen));
        var rawEnd = issue.endRow === issue.row
            ? Math.min(issue.endCol || col + 6, lineLen)
            : (editor.getLine(endRow) || "").length;
        var endCol = Math.max(col + 4, rawEnd);
        var isError = issue.severity === "error";
        var tooltip = issue.code ? issue.code + ": " + issue.message : issue.message;
        var fixInfo = _ERROR_FIXES[issue.code];
        if (fixInfo) tooltip += "\n💡 Fix: " + fixInfo.desc;
        var underlineClass = isError ? "cm-lint-error-underline" : "cm-lint-warning-underline";

        try {
            var mark = editor.markText(
                { line: row, ch: col },
                { line: endRow, ch: endCol },
                {
                    className: underlineClass,
                    title: tooltip,
                    atomic: false,
                    inclusiveLeft: false,
                    inclusiveRight: false,
                }
            );
            _lintMarks.push(mark);
        } catch (_) {}

        var lineInfo = editor.lineInfo(row);
        var existing = lineInfo && lineInfo.gutterMarkers && lineInfo.gutterMarkers["CodeMirror-lint-markers"];
        var existIsErr = existing && existing.classList && existing.classList.contains("cm-lint-gutter-error");
        if (!existing || (isError && !existIsErr)) {
            var dot = document.createElement("div");
            dot.className = isError ? "cm-lint-gutter-error" : "cm-lint-gutter-warning";
            dot.title = tooltip;
            dot.textContent = "●";
            editor.setGutterMarker(row, "CodeMirror-lint-markers", dot);
        }

        if (isError) {
            editor.addLineClass(row, "background", "cm-lint-line-error");
        } else if (!existing) {
            editor.addLineClass(row, "background", "cm-lint-line-warning");
        }

        if (!lineIssueMap[row]) lineIssueMap[row] = [];
        lineIssueMap[row].push(issue);
    });

    Object.keys(lineIssueMap).forEach(function(rowStr) {
        var row = parseInt(rowStr, 10);
        var lineIssues = lineIssueMap[row];
        lineIssues.forEach(function(issue) {
            var widgetEl = _createDiagnosticWidget(row, issue);
            try {
                var lw = editor.addLineWidget(row, widgetEl, { coverGutter: false, noHScroll: true, above: false });
                _diagnosticWidgets.push(lw);
            } catch(_) {}
        });
    });

    _updateLintBadge(issues);
}

function _updateLintBadge(issues) {
    var badge = document.getElementById("lintBadge");
    if (!badge) return;
    var errors = issues.filter(function(i) { return i.severity === "error"; }).length;
    var warnings = issues.filter(function(i) { return i.severity === "warning"; }).length;
    if (issues.length === 0) {
        badge.textContent = "✓ Clean";
        badge.className = "lint-ok";
    } else if (errors > 0) {
        badge.textContent = "✕ " + errors + " error" + (errors > 1 ? "s" : "") + (warnings ? " + " + warnings + "w" : "");
        badge.className = "lint-error";
    } else {
        badge.textContent = "⚠ " + warnings + " warning" + (warnings > 1 ? "s" : "");
        badge.className = "lint-warning";
    }
}

var _lastLintedCode   = null;   // skip identical re-lints
var _lintAbortCtrl    = null;   // cancel in-flight lint request

function _triggerRuffLint() {
    if (!editor || currentLanguage !== "python") { _clearLint(); return; }
    clearTimeout(_lintTimer);

    _lintTimer = setTimeout(function() {
        var code = editor.getValue();

        if (!code.trim()) {
            _clearLint();
            _updateLintBadge([]);
            _lintIssuesCache  = [];
            _lastLintedCode   = "";
            _setStatus("Ready");
            return;
        }

        // Skip if code hasn't changed since last lint
        if (code === _lastLintedCode) return;

        // Cancel any previous in-flight request
        if (_lintAbortCtrl) { try { _lintAbortCtrl.abort(); } catch(e) {} }
        _lintAbortCtrl = typeof AbortController !== "undefined" ? new AbortController() : null;

        fetch(
            (window.API ? window.API.BASE_URL : "/api") + "/lint",
            {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify({ code: code }),
                signal:  _lintAbortCtrl ? _lintAbortCtrl.signal : undefined,
            }
        )
        .then(function(res) {
            if (!res.ok) throw new Error("HTTP " + res.status);
            return res.json();
        })
        .then(function(data) {
            _lastLintedCode = code;
            _lintAbortCtrl  = null;
            var issues = data.issues || [];
            _lintIssuesCache = issues;
            _applyLintResults(issues);
            var errors   = issues.filter(function(i) { return i.severity === "error"; }).length;
            var warnings = issues.filter(function(i) { return i.severity === "warning"; }).length;
            if (issues.length === 0) {
                _setStatus("No issues ✓", "ok");
            } else {
                var parts = [];
                if (errors)   parts.push(errors   + " error"   + (errors   > 1 ? "s" : ""));
                if (warnings) parts.push(warnings + " warning" + (warnings > 1 ? "s" : ""));
                _setStatus(parts.join(", ") + " found", errors > 0 ? "error" : "warning");
            }
        })
        .catch(function(e) {
            _lintAbortCtrl = null;
            // Ignore AbortError — it just means we cancelled a stale request
            if (e && e.name === "AbortError") return;
            _clearLint();
            _updateLintBadge([]);
            _lintIssuesCache = [];
            _setStatus("Ready");
        });
    }, 650);   // 650ms debounce — comfortable for fast typing
}

document.addEventListener("DOMContentLoaded", function () {
    var textarea = document.getElementById("codeInput");
    if (!textarea) return;

    var savedTheme = localStorage.getItem("cm_theme") || "eclipse";
    var themeSelect = document.getElementById("themeSelect");
    if (themeSelect) themeSelect.value = savedTheme;

    editor = CodeMirror.fromTextArea(textarea, {
        mode: "python",
        theme: savedTheme,
        lineNumbers: true,
        autoCloseBrackets: true,
        matchBrackets: true,
        smartIndent: true,
        indentUnit: 4,
        tabSize: 4,
        lineWrapping: true,
        lint: false,
        foldGutter: true,
        styleActiveLine: true,
        highlightSelectionMatches: { showToken: true, annotateScrollbar: true },
        gutters: ["CodeMirror-lint-markers", "CodeMirror-linenumbers", "CodeMirror-foldgutter"],
        extraKeys: {
            "Ctrl-Space": function(cm) {
                // Clear ghost text first to avoid conflicts
                _clearInlineGhost();
                var active = cm.state.completionActive;
                if (active) { active.close(); }
                cm.showHint({
                    hint:           _pythonHintJedi,
                    completeSingle: false,
                    alignWithWord:  true,
                    closeOnUnfocus: true,
                });
            },
            "Tab": function(cm) {
                // 1. Accept ghost text if showing
                if (_inlineGhostWidget && _inlineGhostText && _inlineGhostPos) {
                    var cur = cm.getCursor();
                    if (cur.line === _inlineGhostPos.line && cur.ch === _inlineGhostPos.ch) {
                        var textToInsert = _inlineGhostText;
                        _clearInlineGhost();
                        cm.replaceRange(textToInsert, cur);
                        return;
                    }
                }
                // 2. Accept Jedi completion if dropdown is showing
                var active = cm.state.completionActive;
                if (active && active.widget) {
                    active.widget.pick();
                } else if (cm.somethingSelected()) {
                    cm.indentSelection("add");
                } else {
                    cm.replaceSelection("    ", "end");
                }
            },
            "Shift-Tab": function(cm) {
                cm.indentSelection("subtract");
            },
            "Enter": function(cm) {
                var active = cm.state.completionActive;
                if (active && active.widget) {
                    active.widget.pick();
                } else {
                    cm.execCommand("newlineAndIndent");
                }
            },
            "Ctrl-Enter": function() { runCode(); },
            "Ctrl-S": function() { saveCode(); },
            "Ctrl-Shift-K": function() { clearEditor(); },
            "Ctrl-Q": function(cm) { cm.foldCode(cm.getCursor()); },
            "Ctrl-D": function(cm) {
                var cur = cm.getCursor();
                var line = cm.getLine(cur.line);
                cm.replaceRange(line + "\n", {line: cur.line, ch: 0});
            },
            "Alt-Up": function(cm) {
                var cur = cm.getCursor();
                if (cur.line === 0) return;
                var thisLine = cm.getLine(cur.line);
                var prevLine = cm.getLine(cur.line - 1);
                cm.replaceRange(thisLine, {line: cur.line - 1, ch: 0}, {line: cur.line - 1, ch: prevLine.length});
                cm.replaceRange(prevLine, {line: cur.line, ch: 0}, {line: cur.line, ch: thisLine.length});
                cm.setCursor({line: cur.line - 1, ch: cur.ch});
            },
            "Alt-Down": function(cm) {
                var cur = cm.getCursor();
                if (cur.line >= cm.lineCount() - 1) return;
                var thisLine = cm.getLine(cur.line);
                var nextLine = cm.getLine(cur.line + 1);
                cm.replaceRange(nextLine, {line: cur.line, ch: 0}, {line: cur.line, ch: thisLine.length});
                cm.replaceRange(thisLine, {line: cur.line + 1, ch: 0}, {line: cur.line + 1, ch: nextLine.length});
                cm.setCursor({line: cur.line + 1, ch: cur.ch});
            },
            "Escape": function(cm) {
                _hideErrorTooltip();
                _clearInlineGhost();
                var active = cm.state.completionActive;
                if (active) active.close();
            },
        },
    });

    editor.on("inputRead", function(cm, change) {
        if (change.origin !== "+input") return;
        var typed = change.text && change.text[0];
        if (typed && _shouldTriggerCompletion(cm, typed)) {
            _triggerJediCompletion(cm, typed);
        }
    });

    editor.on("change", function() {
        updateStats();
        if (currentLanguage === "python") _triggerRuffLint();
    });

    editor.on("cursorActivity", function(cm) {
        var cur = cm.getCursor();
        var lineEl = document.getElementById("cursorLine");
        var colEl = document.getElementById("cursorCol");
        if (lineEl) lineEl.textContent = cur.line + 1;
        if (colEl) colEl.textContent = cur.ch + 1;

        _checkCursorOnError(cm, cur);
        
        // Smart AI Floating Toolbar on select
        if (!cm.somethingSelected()) {
            if (_aiToolbarEl) _aiToolbarEl.style.display = "none";
        } else {
            clearTimeout(_aiToolbarTimer);
            _aiToolbarTimer = setTimeout(function() {
                _showAIToolbar(cm);
            }, 350);
        }
    });

    var defaultCode =
'# Welcome to KODEX Studio Smart Editor!\n' +
'# Python execution & AI analysis powered by Llama 3\n' +
'# ✅ Jedi autocomplete: type 2+ chars, use ".", or press Ctrl+Space\n' +
'# ✅ Ruff linting: errors appear as wavy underlines + gutter dots\n' +
'# ✅ Inline diagnostics: see errors & fixes below each line\n' +
'\n' +
'def fibonacci(n):\n' +
'    """Return the nth Fibonacci number."""\n' +
'    if n <= 1:\n' +
'        return n\n' +
'    return fibonacci(n - 1) + fibonacci(n - 2)\n' +
'\n' +
'\n' +
'# Print first 10 Fibonacci numbers\n' +
'for i in range(10):\n' +
'    print(f"Fib({i}) = {fibonacci(i)}")\n';

    var savedCode = localStorage.getItem('smartcode_editor_code');
    if (savedCode) {
        editor.setValue(savedCode);
    } else {
        editor.setValue(defaultCode);
    }

    editor.on('change', function() {
        localStorage.setItem('smartcode_editor_code', editor.getValue());
    });

    updateStats();
    setTimeout(_triggerRuffLint, 900);
    _refreshLangSelector();

    (function() {
        var params = new URLSearchParams(window.location.search);
        var challengeId = params.get('challenge');
        if (challengeId && window.API) {
            _setStatus("Loading challenge...", "info");
            window.API.challenges.get(challengeId).then(function(res) {
                var ch = res.challenge;
                if (ch) {
                    _setStatus("Challenge: " + ch.title, "ok", 3000);
                    if (ch.starter_code) {
                        editor.setValue(ch.starter_code);
                    }
                    var titleEl = document.querySelector('.page-title h1');
                    if (titleEl) titleEl.textContent = "Challenge: " + ch.title;
                }
            }).catch(function(err) {
                console.error("Failed to load challenge:", err);
                _setStatus("Error loading challenge", "error", 4000);
            });
        }
    })();
});

function _checkCursorOnError(cm, cur) {
    if (!_lintIssuesCache || _lintIssuesCache.length === 0) {
        _hideErrorTooltip();
        return;
    }
    var issueOnLine = null;
    for (var i = 0; i < _lintIssuesCache.length; i++) {
        var issue = _lintIssuesCache[i];
        if (issue.row === cur.line) {
            issueOnLine = issue;
            break;
        }
    }
    if (issueOnLine) {
        _showErrorTooltip(cm, cur, issueOnLine);
    } else {
        _hideErrorTooltip();
    }
}

function _showErrorTooltip(cm, cur, issue) {
    _hideErrorTooltip();
    var fixInfo = _ERROR_FIXES[issue.code] || null;
    var tooltip = document.createElement("div");
    tooltip.className = "cm-error-tooltip " + (issue.severity === "error" ? "cm-error-tooltip-error" : "cm-error-tooltip-warning");

    var html = '<div class="cm-error-tooltip-header">';
    html += '<span class="cm-error-tooltip-code">' + escapeHtml(issue.code || '') + '</span>';
    html += '<span class="cm-error-tooltip-severity">' + (issue.severity === "error" ? "Error" : "Warning") + '</span>';
    html += '</div>';
    html += '<div class="cm-error-tooltip-message">' + escapeHtml(issue.message) + '</div>';
    if (fixInfo) {
        html += '<div class="cm-error-tooltip-fix">💡 ' + escapeHtml(fixInfo.desc) + '</div>';
    }
    
    var aiIconObj = '<img src="/assets/images/bot.png" alt="AI" style="width: 14px; height: 14px; vertical-align: middle; margin-right: 4px; object-fit: contain;">';
    html += '<button class="cm-error-ask-ai">' + aiIconObj + 'Ask AI</button>';
    
    tooltip.innerHTML = html;

    var askAiBtn = tooltip.querySelector('.cm-error-ask-ai');
    if (askAiBtn) {
        askAiBtn.addEventListener('mousedown', function(e) {
            e.preventDefault();
            e.stopPropagation();
            var lineText = editor.getLine(issue.row) || "";
            var prompt = "I am getting this error:\\n`" + issue.message + "`\\n\\nOn this line of code:\\n```python\\n" + lineText + "\\n```\\n\\nCan you explain why and how to fix it?";
            
            var chatInput = document.getElementById('chatbotInput');
            var chatSend = document.getElementById('chatbotSendBtn');
            var chatToggle = document.getElementById('chatbotToggle');
            
            if (chatInput && chatSend && chatToggle) {
                if (!document.getElementById('chatbotWindow').classList.contains('open')) {
                    chatToggle.click();
                }
                chatInput.value = prompt;
                chatSend.click();
            }
            _hideErrorTooltip();
        });
    }

    _errorTooltipEl = tooltip;
    var coords = cm.cursorCoords(true, "page");
    tooltip.style.position = "fixed";
    tooltip.style.left = coords.left + "px";
    tooltip.style.transition = "opacity 0.2s";
    tooltip.style.top = (coords.bottom + 4) + "px";
    tooltip.style.zIndex = "10000";
    document.body.appendChild(tooltip);

    setTimeout(function() {
        var rect = tooltip.getBoundingClientRect();
        if (rect.right > window.innerWidth) {
            tooltip.style.left = (window.innerWidth - rect.width - 10) + "px";
        }
        if (rect.bottom > window.innerHeight) {
            tooltip.style.top = (coords.top - rect.height - 4) + "px";
        }
    }, 0);
}

function _hideErrorTooltip() {
    if (_errorTooltipEl && _errorTooltipEl.parentNode) {
        _errorTooltipEl.parentNode.removeChild(_errorTooltipEl);
    }
    _errorTooltipEl = null;
}

function _refreshLangSelector() {
    var sel = document.getElementById("languageSelect");
    if (!sel) return;
    Array.from(sel.options).forEach(function(opt) {
        var info = LANG_SUPPORT[opt.value];
        if (info && !info.supported) {
            opt.text = info.name + " 🚧";
            opt.style.color = "#888";
        }
    });
}

function updateStats() {
    if (!editor) return;
    var lc = document.getElementById("lineCount");
    var cc = document.getElementById("charCount");
    if (lc) lc.innerText = editor.lineCount();
    if (cc) cc.innerText = editor.getValue().length;
}

var _statusResetTimer = null;
function _setStatus(msg, type, resetMs) {
    type = type || "";
    resetMs = resetMs || 0;
    var statusText = document.getElementById("statusText");
    var indicator = document.getElementById("statusIndicator");
    if (!statusText) return;
    statusText.innerText = msg;
    if (indicator) {
        var colors = { ok: "#50fa7b", error: "#ff5555", warning: "#ffb86c", info: "#8be9fd" };
        indicator.style.background = colors[type] || "#6272a4";
    }
    clearTimeout(_statusResetTimer);
    if (resetMs > 0) _statusResetTimer = setTimeout(function() { _setStatus("Ready"); }, resetMs);
}

function _showAIToolbar(cm) {
    var selectedText = cm.getSelection().trim();
    if (!selectedText) return;
    
    if (!_aiToolbarEl) {
        _aiToolbarEl = document.createElement("div");
        _aiToolbarEl.className = "cm-ai-toolbar";
        var aiIconObj = '<img src="/assets/images/bot.png" alt="AI" style="width: 16px; height: 16px; vertical-align: middle; margin-right: 6px; object-fit: contain;">';
        _aiToolbarEl.innerHTML = 
            '<button class="cm-ai-btn" data-action="explain">' + aiIconObj + 'Explain</button>' +
            '<button class="cm-ai-btn" data-action="fix">' + aiIconObj + 'Fix</button>';
        
        document.body.appendChild(_aiToolbarEl);
        
        var btns = _aiToolbarEl.querySelectorAll('.cm-ai-btn');
        Array.from(btns).forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                var action = this.getAttribute("data-action");
                var text = editor.getSelection();
                var prompt = (action === "explain") ? "Explain this code snippet:\\n" : "Fix errors or optimize this code snippet:\\n";
                
                var chatInput = document.getElementById('chatbotInput');
                var chatSend = document.getElementById('chatbotSendBtn');
                var chatToggle = document.getElementById('chatbotToggle');
                
                if (chatInput && chatSend && chatToggle) {
                    if (!document.getElementById('chatbotWindow').classList.contains('open')) {
                        chatToggle.click();
                    }
                    chatInput.value = prompt + "```\\n" + text + "\\n```";
                    chatSend.click();
                }
                _aiToolbarEl.style.display = "none";
            });
        });
    }
    
    _aiToolbarEl.style.display = "flex";
    var coords = cm.cursorCoords(false, "page");
    var rect = _aiToolbarEl.getBoundingClientRect();
    _aiToolbarEl.style.left = Math.max(10, coords.left - (rect.width/2)) + "px";
    _aiToolbarEl.style.top = Math.max(10, coords.top - rect.height - 10) + "px";
}

function changeTheme() {
    var theme = document.getElementById("themeSelect");
    if (!theme || !editor) return;
    theme = theme.value;
    editor.setOption("theme", theme);
    localStorage.setItem("cm_theme", theme);
    document.body.style.setProperty("--bg-soft", theme === "eclipse" ? "#f0f2f5" : "#121212");
}

function changeLanguage() {
    var sel = document.getElementById("languageSelect");
    if (!sel || !editor) return;
    var lang = sel.value;
    currentLanguage = lang;
    var info = LANG_SUPPORT[lang] || { supported: false, name: lang, codemirror: lang };
    editor.setOption("mode", info.codemirror || lang);

    if (lang === "python") {
        editor.setOption("gutters", ["CodeMirror-lint-markers", "CodeMirror-linenumbers"]);
        _triggerRuffLint();
    } else {
        _clearLint();
        editor.setOption("gutters", ["CodeMirror-linenumbers"]);
        _setStatus("Python only — smart features unavailable", "warning", 5000);
    }

    var outputDiv = document.getElementById("output");
    if (!outputDiv) return;
    if (!info.supported) {
        outputDiv.innerHTML = _comingSoonHtml(info.name);
    } else {
        outputDiv.innerHTML = '<div style="color:#50fa7b">✅ Python mode — Jedi &amp; Ruff active.</div>';
    }
}

function _comingSoonHtml(langName) {
    return '<div style="padding:16px">' +
        '<div style="font-size:1.6rem;margin-bottom:8px">🚧</div>' +
        '<div style="color:#f1fa8c;font-size:1.1rem;font-weight:700;margin-bottom:8px">' +
            escapeHtml(langName) + ' — Coming Soon</div>' +
        '<div style="color:#ccc;line-height:1.7">' +
            'Supports <strong style="color:#50fa7b">Python</strong> execution &amp; smart features only.<br>' +
            '<span style="color:#8be9fd">💡</span> Switch to Python to use all smart features.</div></div>';
}

function toggleLineNumbers() {
    var chk = document.getElementById("lineNumbers");
    if (editor && chk) editor.setOption("lineNumbers", chk.checked);
}

function saveCode() {
    if (!editor) return;
    var ext = { python: ".py", javascript: ".js", java: ".java", cpp: ".cpp" }[currentLanguage] || ".txt";
    var blob = new Blob([editor.getValue()], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "code_snippet" + ext;
    a.click();
    _setStatus("Saved! 💾", "ok", 2500);
}

function clearEditor() {
    if (editor && confirm("Clear the editor?")) {
        editor.setValue("");
        _clearLint();
        _updateLintBadge([]);
        _lintIssuesCache = [];
    }
}

function copyCode() {
    if (!editor) return;
    navigator.clipboard.writeText(editor.getValue())
        .then(function() { _setStatus("Code copied! 📋", "ok", 2500); })
        .catch(function() { _setStatus("Copy failed.", "error", 3000); });
}

function clearOutput() {
    var out = document.getElementById("output");
    if (out) {
        out.innerHTML = '<p style="color:var(--color-gray-500);font-style:italic;">' +
            '⚡ Click "Run Code" to execute your program<br>' +
            '📊 Output results will appear here</p>';
        out.className = "output-empty";
    }
}

function copyOutput() {
    var out = document.getElementById("output");
    if (!out) return;
    navigator.clipboard.writeText(out.innerText)
        .then(function() { _setStatus("Output copied! 📋", "ok", 2500); })
        .catch(function() { _setStatus("Copy failed.", "error", 2000); });
}

// ─── Smart Input Analysis ─────────────────────────────────────────────────────
function _analyzeInputCalls(code) {
    var result = { count: 0, prompts: [] };

    // Detect for VAR in range(N) — most common loop pattern
    var loopCount = 1;
    var loopMatch = code.match(/\bfor\s+\w+\s+in\s+range\s*\(\s*(\d+)\s*\)/);
    if (loopMatch) loopCount = parseInt(loopMatch[1], 10);

    // Extract input() calls with their prompt strings
    var inputRegex = /\binput\s*\(\s*(?:f?)(['"])([\s\S]*?)\1\s*\)/g;
    var rawPrompts = [];
    var m;
    while ((m = inputRegex.exec(code)) !== null) rawPrompts.push(m[2]);

    // Bare input() with no prompt string
    var bareRegex = /\binput\s*\(\s*\)/g;
    while (bareRegex.exec(code) !== null) rawPrompts.push('');

    if (rawPrompts.length === 0) return result;

    if (loopCount > 1) {
        for (var j = 0; j < loopCount; j++) {
            for (var k = 0; k < rawPrompts.length; k++) {
                var lbl = rawPrompts[k]
                    .replace(/\{[^}]*\+\s*1\}/g, String(j + 1))
                    .replace(/\{[^}]*\}/g,        String(j + 1))
                    || ('مدخل ' + (j * rawPrompts.length + k + 1));
                result.prompts.push(lbl.replace(/:\s*$/, ':').trim());
            }
        }
    } else {
        for (var i = 0; i < rawPrompts.length; i++) {
            result.prompts.push((rawPrompts[i] || ('مدخل ' + (i + 1))).replace(/:\s*$/, ':').trim());
        }
    }

    result.count = result.prompts.length;
    return result;
}

// ─── Interactive Input Dialog ─────────────────────────────────────────────────
function _showInputDialog(inputInfo, onSubmit) {
    var existing = document.getElementById('_smartInputDialog');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = '_smartInputDialog';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.45);z-index:9999;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px)';

    var modal = document.createElement('div');
    modal.style.cssText = 'background:#FFFFFF;border:1px solid #CBD5E1;border-radius:18px;padding:2rem;min-width:380px;max-width:92vw;max-height:80vh;overflow-y:auto;box-shadow:0 24px 64px rgba(15,23,42,0.18)';

    var html = '<div style="color:#1D4ED8;font-size:1.15rem;font-weight:700;margin-bottom:0.4rem">📥 أدخل بيانات البرنامج</div>';
    html += '<div style="color:#64748B;font-size:0.82rem;margin-bottom:1.4rem">البرنامج يحتاج <strong style="color:#0284C7">' + inputInfo.count + '</strong> قيمة — اضغط Enter للانتقال أو انقر ▶ تشغيل</div>';

    inputInfo.prompts.forEach(function(prompt, i) {
        html += '<div style="margin-bottom:0.9rem">';
        html += '<label style="display:block;color:#0F172A;font-size:0.88rem;font-weight:600;margin-bottom:0.3rem;direction:rtl;text-align:right">' + escapeHtml(prompt) + '</label>';
        html += '<input id="_si_' + i + '" type="text" autocomplete="off" spellcheck="false" ';
        html += 'style="width:100%;background:#F8FAFC;border:1.5px solid #CBD5E1;border-radius:8px;padding:0.55rem 0.8rem;color:#0F172A;font-family:var(--font-code,monospace);font-size:0.92rem;outline:none;box-sizing:border-box;transition:border-color .2s" ';
        html += 'placeholder="اكتب هنا…" />';
        html += '</div>';
    });

    html += '<div style="display:flex;gap:0.8rem;margin-top:1.4rem;justify-content:flex-end">';
    html += '<button id="_si_cancel" style="padding:0.55rem 1.4rem;background:#F1F5F9;color:#475569;border:1px solid #E2E8F0;border-radius:8px;cursor:pointer;font-size:0.88rem;font-weight:600">إلغاء</button>';
    html += '<button id="_si_run" style="padding:0.55rem 1.5rem;background:linear-gradient(135deg,#1D4ED8,#0EA5E9);color:#FFFFFF;border:none;border-radius:8px;cursor:pointer;font-size:0.9rem;font-weight:700">▶ تشغيل</button>';
    html += '</div>';

    modal.innerHTML = html;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    setTimeout(function() { var f = document.getElementById('_si_0'); if (f) f.focus(); }, 50);

    function submitDialog() {
        var values = [];
        for (var i = 0; i < inputInfo.count; i++) {
            var inp = document.getElementById('_si_' + i);
            values.push(inp ? inp.value : '');
        }
        overlay.remove();
        var stdInputEl = document.getElementById('stdInput');
        if (stdInputEl) stdInputEl.value = values.join('\n');
        onSubmit(values.join('\n'));
    }

    inputInfo.prompts.forEach(function(_, i) {
        var inp = document.getElementById('_si_' + i);
        if (!inp) return;
        inp.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                var next = document.getElementById('_si_' + (i + 1));
                if (next) { next.focus(); } else { submitDialog(); }
            }
            if (e.key === 'Escape') overlay.remove();
        });
        inp.addEventListener('focus', function() { this.style.borderColor = '#1D4ED8'; });
        inp.addEventListener('blur',  function() { this.style.borderColor = '#CBD5E1'; });
    });

    document.getElementById('_si_run').addEventListener('click', submitDialog);
    document.getElementById('_si_cancel').addEventListener('click', function() { overlay.remove(); });
    overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
}

// ─── Core Execution (called by runCode and retry) ─────────────────────────────
function _executeWithStdin(code, stdin) {
    var outputDiv = document.getElementById("output");

    outputDiv.innerHTML =
        '<div class="cm-running-indicator">' +
            '<div class="cm-spinner"></div>' +
            '<span style="color:#1D4ED8">جارِ تنفيذ الكود…</span>' +
        '</div>';
    outputDiv.className = "";
    _setStatus("Running…", "info");

    window.API.execute(code, "python", stdin).then(function(res) {
        var exec = res.execution;
        if (exec && exec.coming_soon) {
            outputDiv.innerHTML = _comingSoonHtml("this language");
        } else if (exec && exec.success) {
            var out = escapeHtml(exec.stdout) ||
                '<span style="color:#64748B">// تم التنفيذ بنجاح (لا يوجد مخرجات)</span>';
            outputDiv.innerHTML =
                '<div style="color:#059669;white-space:pre-wrap">' + out + '</div>' +
                '<div style="color:#64748B;font-size:0.8rem;margin-top:8px">⏱ ' + exec.execution_time + 's &nbsp;|&nbsp; exit ' + exec.exit_code + '</div>';
        } else {
            var errText = (exec && (exec.stderr || exec.message)) || "Unknown error";
            var isEOF   = errText.indexOf("EOFError") !== -1;

            var errorHtml = '<div style="color:#DC2626;white-space:pre-wrap">❌ ' + escapeHtml(errText) + '</div>';

            if (isEOF) {
                errorHtml +=
                    '<div style="margin-top:12px;padding:12px 14px;background:#EFF6FF;border-radius:10px;border-left:3px solid #0284C7">' +
                        '<div style="color:#0284C7;font-weight:700;margin-bottom:6px">💡 كيف تصلح هذا الخطأ؟</div>' +
                        '<div style="color:#1E293B;font-size:0.85rem;line-height:1.7">' +
                            'الكود يستخدم <code style="color:#059669;background:#ECFDF5;padding:1px 5px;border-radius:4px">input()</code> ' +
                            'وينتظر قيماً من المستخدم.<br>' +
                            'اضغط الزر أدناه لإدخال القيم المطلوبة وإعادة التشغيل تلقائياً.' +
                        '</div>' +
                        '<button onclick="_retryWithInput()" style="margin-top:10px;padding:0.45rem 1.1rem;background:#1D4ED8;color:#FFFFFF;border:none;border-radius:7px;cursor:pointer;font-weight:700;font-size:0.85rem">📥 أدخل القيم وأعد التشغيل</button>' +
                    '</div>';
            }

            outputDiv.innerHTML = errorHtml +
                '<div style="color:#64748B;font-size:0.8rem;margin-top:6px">exit ' + ((exec && exec.exit_code) || "?") + '</div>';
        }
        _setStatus(exec && exec.success ? "Done ✅" : "Error ❌", exec && exec.success ? "ok" : "error", 4000);
    }).catch(function(err) {
        outputDiv.innerHTML =
            '<div style="color:#DC2626">⚠️ Backend offline</div>' +
            '<div style="color:#475569;margin-top:6px">Start: <code style="color:#0284C7">python app.py</code></div>' +
            '<div style="color:#6272a4;font-size:0.8rem;margin-top:6px">' + escapeHtml(err.message) + '</div>';
        _setStatus("Offline ⚠️", "error", 5000);
    });
}

function _retryWithInput() {
    if (!editor) return;
    var code = editor.getValue().trim();
    var inputInfo = _analyzeInputCalls(code);
    if (inputInfo.count > 0) {
        _showInputDialog(inputInfo, function(stdinData) { _executeWithStdin(code, stdinData); });
    } else {
        runCode();
    }
}

function runCode() {
    if (!editor) return;
    var outputDiv = document.getElementById("output");
    var code = editor.getValue().trim();
    var lang = currentLanguage || "python";
    if (!code) { outputDiv.innerHTML = '<div style="color:#f1fa8c">⚠️ اكتب كوداً أولاً.</div>'; return; }
    var info = LANG_SUPPORT[lang] || { supported: false, name: lang };
    if (!info.supported) { outputDiv.innerHTML = _comingSoonHtml(info.name); return; }

    var stdInputEl = document.getElementById("stdInput");
    var stdin = stdInputEl ? stdInputEl.value.trim() : "";

    // If code uses input() and stdin is empty → show smart dialog first
    if (lang === "python" && !stdin) {
        var inputInfo = _analyzeInputCalls(code);
        if (inputInfo.count > 0) {
            _showInputDialog(inputInfo, function(stdinData) { _executeWithStdin(code, stdinData); });
            return;
        }
    }

    _executeWithStdin(code, stdin);
}

function analyzeWithAI() {
    if (!editor) return;
    var code = editor.getValue().trim();
    var lang = currentLanguage || "python";
    var langName = (LANG_SUPPORT[lang] && LANG_SUPPORT[lang].name) || lang;

    if (!code) {
        _showAIPanel('<div style="color:#f1fa8c">⚠️ Write some code first.</div>');
        return;
    }

    _showAIPanel(
        '<div class="cm-running-indicator">' +
            '<div class="cm-spinner"></div>' +
            '<span style="color:#1D4ED8">AI Tutor analyzing your ' + escapeHtml(langName) + ' code…</span>' +
        '</div>');
    _setStatus("AI thinking…", "info");

    window.API.ai.analyze(code, lang).then(function(res) {
        var analysis = res.analysis;
        if (!analysis || !analysis.success) {
            _showAIPanel('<div style="color:#ff5555">Analysis failed: ' + escapeHtml((analysis && analysis.error) || "Unknown") + '</div>');
            _setStatus("Analysis error", "error", 4000);
            return;
        }

        if (analysis.summary && analysis.summary.indexOf("🚧") === 0) {
            _showAIPanel(
                '<div style="padding:16px">' +
                    '<div style="font-size:1.4rem;margin-bottom:8px">🚧</div>' +
                    '<div style="color:#f1fa8c;font-weight:700;margin-bottom:8px">' +
                        'AI Analysis for ' + escapeHtml(langName) + ' — Coming Soon</div>' +
                    '<div style="color:#ccc">' + escapeHtml(analysis.summary) + '</div>' +
                '</div>');
            _setStatus("Coming soon", "warning", 4000);
            return;
        }

        var score = analysis.quality_score || 0;
        var scoreColor = score >= 80 ? "#50fa7b" : score >= 60 ? "#ffb86c" : "#ff5555";

        var issues = analysis.issues || {};
        var high = issues.high || [];
        var medium = issues.medium || [];
        var low = issues.low || [];
        var issuesHtml = "";

        var allIssues = [];
        high.forEach(function(i) { allIssues.push(Object.assign({}, i, { sev: "HIGH" })); });
        medium.forEach(function(i) { allIssues.push(Object.assign({}, i, { sev: "MEDIUM" })); });
        low.forEach(function(i) { allIssues.push(Object.assign({}, i, { sev: "LOW" })); });

        allIssues.forEach(function(issue) {
            var badgeClass = { HIGH: "ai-badge-high", MEDIUM: "ai-badge-medium", LOW: "ai-badge-low" }[issue.sev];
            var issueClass = { HIGH: "ai-issue-high", MEDIUM: "ai-issue-medium", LOW: "ai-issue-low" }[issue.sev];
            issuesHtml +=
                '<div class="ai-issue ' + issueClass + '">' +
                    '<span class="ai-issue-badge ' + badgeClass + '">' + issue.sev + '</span> ' +
                    escapeHtml(issue.message) +
                '</div>';
        });

        if (!issuesHtml) {
            issuesHtml = '<div class="ai-issue ai-issue-ok">✅ No static issues detected — great code!</div>';
        }

        var recsHtml = (analysis.recommendations || []).map(function(r) {
            return '<div class="ai-rec">→ ' + escapeHtml(r) + '</div>';
        }).join("");

        var llamaBlock = "";
        if (analysis.llama && analysis.llama.available && analysis.llama_insight) {
            llamaBlock =
                '<div class="ai-section">' +
                    '<div class="ai-section-title">' +
                        '🦙 Tutor Feedback ' +
                        '<span class="ai-model-badge">' + escapeHtml((analysis.llama && analysis.llama.model) || "llama3") + '</span>' +
                    '</div>' +
                    '<div class="ai-llama-content">' + _renderTutorFeedback(analysis.llama_insight) + '</div>' +
                '</div>';
        } else if (analysis.llama && !analysis.llama.available) {
            llamaBlock =
                '<div class="ai-section ai-section-dim">' +
                    '🦙 Tutor offline — ' + escapeHtml((analysis.llama && analysis.llama.note) || "Run: ollama serve && ollama pull llama3") +
                '</div>';
        }

        var csBlock = "";
        var similar = analysis.similar_examples || [];
        if (similar.length > 0) {
            var exHtml = similar.map(function(ex) {
                var sim = ex.similarity_percent || 0;
                var sc = sim >= 50 ? "#50fa7b" : sim >= 25 ? "#ffb86c" : "#8be9fd";
                return '<div class="ai-example">' +
                    '<div class="ai-example-header">' +
                        '<strong style="color:#50fa7b">' + escapeHtml(ex.func_name || "unknown") + '</strong>' +
                        '<span style="color:' + sc + '">' + sim + '% similar</span>' +
                    '</div>' +
                    (ex.docstring ? '<div class="ai-example-doc">' + escapeHtml(ex.docstring) + '</div>' : "") +
                    '<div class="ai-example-repo">from ' + escapeHtml(ex.repo || "open-source") + '</div>' +
                '</div>';
            }).join("");
            csBlock =
                '<div class="ai-section">' +
                    '<div class="ai-section-title">📚 Similar Open-Source Functions</div>' +
                    exHtml +
                '</div>';
        }

        _showAIPanel(
            '<div class="ai-panel-inner">' +
                '<div class="ai-panel-header-row">' +
                    '<span class="ai-panel-title">🔍 AI Code Review</span>' +
                    '<span class="ai-lang-badge">' + escapeHtml(langName) + '</span>' +
                '</div>' +
                '<div class="ai-score-row">' +
                    '<span class="ai-score-label">Quality Score</span>' +
                    '<span class="ai-score-value" style="color:' + scoreColor + '">' + score + '/100</span>' +
                '</div>' +
                '<div class="ai-score-bar-bg">' +
                    '<div class="ai-score-bar-fill" style="width:' + Math.min(100, score) + '%;background:' + scoreColor + '"></div>' +
                '</div>' +
                '<div class="ai-summary">' + escapeHtml(analysis.summary) + '</div>' +
                '<div class="ai-section">' +
                    '<div class="ai-section-title">Issues Detected</div>' +
                    issuesHtml +
                '</div>' +
                (recsHtml ? '<div class="ai-section"><div class="ai-section-title">Recommendations</div>' + recsHtml + '</div>' : "") +
                llamaBlock +
                csBlock +
            '</div>');

        _setStatus("Analysis: " + score + "/100", score >= 80 ? "ok" : score >= 60 ? "warning" : "error", 7000);
    }).catch(function(err) {
        _showAIPanel(
            '<div style="color:#ff5555">❌ AI offline</div>' +
            '<div style="color:#ccc;margin-top:6px">Start server: <code style="color:#8be9fd">python app.py</code></div>' +
            '<div style="color:#6272a4;font-size:0.8rem;margin-top:4px">' + escapeHtml(err.message) + '</div>');
        _setStatus("Offline ⚠️", "error", 5000);
    });
}

function _showAIPanel(innerHTML) {
    var container = document.getElementById("aiFeedbackContainer");
    if (!container) return;
    if (!document.getElementById("aiFeedbackPanel")) {
        container.innerHTML =
            '<div id="aiFeedbackPanel" class="ai-feedback-panel">' +
                '<div class="ai-feedback-panel-header">' +
                    '<span>🤖 AI Tutor Feedback</span>' +
                    '<button class="ai-panel-close-btn" onclick="closeAIPanel()" title="Close">✕</button>' +
                '</div>' +
                '<div id="aiFeedbackBody" class="ai-feedback-body"></div>' +
            '</div>';
    }
    var body = document.getElementById("aiFeedbackBody");
    var panel = document.getElementById("aiFeedbackPanel");
    if (body) body.innerHTML = innerHTML;
    if (panel) {
        panel.classList.add("ai-panel-visible");
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function closeAIPanel() {
    var panel = document.getElementById("aiFeedbackPanel");
    if (panel) panel.classList.remove("ai-panel-visible");
}

function _renderTutorFeedback(text) {
    if (typeof text !== "string") return escapeHtml(String(text || ""));
    var PLACEHOLDER = "\u0000CB\u0000";
    var codeBlocks = [];
    text = text.replace(/```[\w]*\n?([\s\S]*?)```/g, function(_, inner) {
        var lines = inner.trim().split("\n");
        var display;
        if (lines.length <= 1) {
            display = '<code class="ai-inline-code">' + escapeHtml(lines[0] || "") + '</code>';
        } else {
            display =
                '<code class="ai-inline-code">' + escapeHtml(lines[0]) + '</code>' +
                '<span class="ai-code-truncated"> … (' + (lines.length - 1) + ' more line' + (lines.length > 2 ? "s" : "") + ' hidden — think it through!)</span>';
        }
        codeBlocks.push(display);
        return PLACEHOLDER + (codeBlocks.length - 1) + PLACEHOLDER;
    });
    text = escapeHtml(text);
    text = text.replace(
        new RegExp(PLACEHOLDER.replace(/\0/g, '\\0') + "(\\d+)" + PLACEHOLDER.replace(/\0/g, '\\0'), "g"),
        function(_, i) { return codeBlocks[parseInt(i, 10)] || ""; }
    );
    text = text.replace(/^SUMMARY:\s*/gm, '<span class="ai-tutor-heading ai-tutor-summary">📋 SUMMARY</span> ');
    text = text.replace(/^HINTS?:\s*/gm, '<span class="ai-tutor-heading ai-tutor-hints">💡 HINT</span> ');
    text = text.replace(/^TRY THIS:\s*/gm, '<span class="ai-tutor-heading ai-tutor-try">🎯 TRY THIS</span> ');
    text = text.replace(/\b([Ll]ine\s+(\d+))\b/g, '<strong class="ai-line-ref">$1</strong>');
    text = text.replace(/`([^`\n]+)`/g, '<code class="ai-inline-code">$1</code>');
    text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/^[-•*]\s+(.+)$/gm, '<div class="ai-hint-item">$1</div>');
    text = text.replace(/^\d+\.\s+(.+)$/gm, '<div class="ai-hint-item">$1</div>');
    text = text.replace(/\n/g, "<br>");
    return text;
}

function _renderMarkdown(text) { return _renderTutorFeedback(text); }

function loadExample() {
    var ex = document.getElementById("exampleSelect");
    if (!ex) return;
    ex = ex.value;
    var EXAMPLES = {
        hello: '# Hello World\nprint("Hello, World!")',
        fibonacci: '# Fibonacci Sequence\ndef fibonacci(n):\n    """Return nth Fibonacci number using recursion."""\n    if n <= 1:\n        return n\n    return fibonacci(n - 1) + fibonacci(n - 2)\n\n\nfor i in range(10):\n    print(f"Fib({i}) = {fibonacci(i)}")',
        sorting: '# Bubble Sort\ndef bubble_sort(arr):\n    """Sort list in-place using bubble sort."""\n    n = len(arr)\n    for i in range(n):\n        for j in range(0, n - i - 1):\n            if arr[j] > arr[j + 1]:\n                arr[j], arr[j + 1] = arr[j + 1], arr[j]\n\n\nnumbers = [64, 34, 25, 12, 22, 11, 90]\nbubble_sort(numbers)\nprint("Sorted:", numbers)',
        calculator: '# Simple Calculator\ndef calculate(a, op, b):\n    """Perform a basic arithmetic operation."""\n    if op == "+": return a + b\n    if op == "-": return a - b\n    if op == "*": return a * b\n    if op == "/" and b != 0: return a / b\n    return "Error: division by zero or unknown operator"\n\n\nprint(calculate(10, "+", 5))\nprint(calculate(20, "-", 8))\nprint(calculate(6,  "*", 7))\nprint(calculate(15, "/", 3))',
        classes: '# OOP — Classes & Inheritance\nclass Animal:\n    def __init__(self, name, sound):\n        self.name  = name\n        self.sound = sound\n\n    def speak(self):\n        return f"{self.name} says {self.sound}!"\n\n\nclass Dog(Animal):\n    def __init__(self, name):\n        super().__init__(name, "Woof")\n\n    def fetch(self, item):\n        return f"{self.name} fetched the {item}!"\n\n\ndog = Dog("Rex")\nprint(dog.speak())\nprint(dog.fetch("ball"))',
    };

    var code = EXAMPLES[ex];
    if (code && editor) {
        editor.setValue(code);
        currentLanguage = "python";
        var sel = document.getElementById("languageSelect");
        if (sel) sel.value = "python";
        editor.setOption("mode", "python");
        setTimeout(_triggerRuffLint, 400);
    }
}

function escapeHtml(text) {
    if (typeof text !== "string") return String(text || "");
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

var _sidebar = document.getElementById("sidebar");
var _sidebarToggle = document.getElementById("sidebarToggle");
if (_sidebarToggle && _sidebar) {
    _sidebarToggle.addEventListener("click", function() {
        _sidebar.classList.toggle("active");
        _sidebarToggle.textContent = _sidebar.classList.contains("active") ? "✕" : "☰";
    });
}
document.addEventListener("click", function(e) {
    if (window.innerWidth <= 992 && _sidebar && _sidebarToggle) {
        if (!_sidebar.contains(e.target) && !_sidebarToggle.contains(e.target) && _sidebar.classList.contains("active")) {
            _sidebar.classList.remove("active");
            _sidebarToggle.textContent = "☰";
        }
    }
});

(function () {
    var userData = JSON.parse(
        localStorage.getItem("smartcode_user") || sessionStorage.getItem("smartcode_user") || "null"
    );
    if (userData) {
        var firstName = (userData.full_name || userData.name || userData.username || "User").split(" ")[0];
        var nameEl = document.getElementById("sidebarUserName");
        var unameEl = document.getElementById("sidebarUserUsername");
        var hdrEl = document.getElementById("headerUserName");
        if (nameEl) nameEl.textContent = userData.full_name || userData.name || "User";
        if (unameEl) unameEl.textContent = "@" + (userData.username || "user");
        if (hdrEl) hdrEl.textContent = firstName;
    }
})();

function logout() {
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("smartcode_user");
        sessionStorage.removeItem("smartcode_user");
        window.location.href = "./login.html";
    }
}

// ====== INLINE AI AUTOCOMPLETE (GHOST TEXT) ======
var _inlineGhostWidget = null;
var _inlineGhostTimer  = null;
var _inlineGhostText   = "";
var _inlineGhostPos    = null;
var _inlineGhostFlight = false;  // true while a fetch is in-flight

function _clearInlineGhost() {
    if (_inlineGhostWidget) {
        try { _inlineGhostWidget.clear(); } catch(e) {}
        _inlineGhostWidget = null;
    }
    _inlineGhostText = "";
    _inlineGhostPos  = null;
}

function _initInlineCompletion() {
    if (!editor) {
        setTimeout(_initInlineCompletion, 500);
        return;
    }

    editor.on("change", function(cm, change) {
        clearTimeout(_inlineGhostTimer);
        _clearInlineGhost();

        // Skip deletes, undos, pastes, and programmatic changes
        if (!change.origin || change.origin !== "+input") return;

        // Only trigger on visible typed characters
        var typed = (change.text || []).join("");
        if (!typed || (!typed.trim() && typed !== " ")) return;

        var cur = cm.getCursor();
        var lineText = cm.getLine(cur.line) || "";

        // Need at least 3 characters on the line before triggering ghost
        if (lineText.trim().length < 3) return;

        // Don't trigger inside strings or comments
        var token = cm.getTokenAt(cur);
        if (token.type === "string" || token.type === "comment") return;

        // Debounce: wait 400ms after the user stops typing
        _inlineGhostTimer = setTimeout(function() {
            // Don't compete with Jedi dropdown
            if (cm.state.completionActive && cm.state.completionActive.widget) return;
            // Don't fire if already awaiting a response
            if (_inlineGhostFlight) return;

            var snapshot = cm.getCursor();
            var codeBeforeCursor = cm.getRange({ line: 0, ch: 0 }, snapshot);
            if (!codeBeforeCursor.trim()) return;

            _inlineGhostFlight = true;

            var controller2 = typeof AbortController !== "undefined" ? new AbortController() : null;
            var tid = controller2 ? setTimeout(function() { controller2.abort(); }, 5000) : null;

            fetch((window.API ? window.API.BASE_URL : "/api") + "/ai/autocomplete", {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify({ code_before_cursor: codeBeforeCursor }),
                signal:  controller2 ? controller2.signal : undefined,
            })
            .then(function(r) {
                if (tid) clearTimeout(tid);
                return r.ok ? r.json() : null;
            })
            .then(function(data) {
                _inlineGhostFlight = false;
                if (!data || !data.suggestion) return;

                var suggestion = data.suggestion.replace(/\r/g, "");
                if (!suggestion || suggestion.length < 2) return;

                // Abort if cursor moved since we fired the request
                var newCur = cm.getCursor();
                if (newCur.line !== snapshot.line || newCur.ch !== snapshot.ch) return;

                // Don't show ghost if dropdown is now open
                if (cm.state.completionActive && cm.state.completionActive.widget) return;

                var span = document.createElement("span");
                span.className        = "ai-ghost-text";
                span.textContent      = suggestion;
                span.style.color      = "rgba(150, 170, 190, 0.50)";
                span.style.fontStyle  = "italic";
                span.style.pointerEvents = "none";
                span.style.userSelect = "none";

                _inlineGhostWidget = cm.setBookmark(newCur, {
                    widget:      span,
                    insertLeft:  true,
                });
                _inlineGhostText = suggestion;
                _inlineGhostPos  = { line: newCur.line, ch: newCur.ch };
            })
            .catch(function() {
                if (tid) clearTimeout(tid);
                _inlineGhostFlight = false;
            });
        }, 400);
    });

    // Clear ghost text whenever the cursor moves away from ghost position
    editor.on("cursorActivity", function(cm) {
        if (_inlineGhostWidget && _inlineGhostPos) {
            var cur = cm.getCursor();
            if (cur.line !== _inlineGhostPos.line || cur.ch !== _inlineGhostPos.ch) {
                _clearInlineGhost();
            }
        }
    });

    // Clear ghost on any key that isn't Tab/Escape
    editor.on("keydown", function(cm, e) {
        if (_inlineGhostWidget && e.key !== "Tab" && e.key !== "Escape") {
            _clearInlineGhost();
        }
    });
}

// Start watching for editor init
setTimeout(_initInlineCompletion, 500);

// ====== CHALLENGE SUBMISSION SYSTEM ======
var _currentChallengeId = null;
var _currentChallengeTitle = "";
var _lastExecutionOutput = "";

// Override the challenge loading to capture challenge info
(function() {
    var origInit = true;
    document.addEventListener('DOMContentLoaded', function() {
        var params = new URLSearchParams(window.location.search);
        var cid = params.get('challenge');
        if (cid) {
            _currentChallengeId = cid;
            // Show submit button only for students
            var submitBtn = document.getElementById('submitChallengeBtn');
            var userData = JSON.parse(localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || '{}');
            if (submitBtn && userData.role === 'student') submitBtn.style.display = 'inline-flex';
        }
    });
})();

// Capture execution output for submission
var _origExecuteWithStdin = _executeWithStdin;
_executeWithStdin = function(code, stdin) {
    var outputDiv = document.getElementById("output");

    outputDiv.innerHTML =
        '<div class="cm-running-indicator">' +
            '<div class="cm-spinner"></div>' +
            '<span style="color:#1D4ED8">جارِ تنفيذ الكود…</span>' +
        '</div>';
    outputDiv.className = "";
    _setStatus("Running…", "info");

    window.API.execute(code, "python", stdin).then(function(res) {
        var exec = res.execution;
        if (exec && exec.coming_soon) {
            outputDiv.innerHTML = _comingSoonHtml("this language");
        } else if (exec && exec.success) {
            _lastExecutionOutput = exec.stdout || "";
            var out = escapeHtml(exec.stdout) ||
                '<span style="color:#64748B">// تم التنفيذ بنجاح (لا يوجد مخرجات)</span>';
            outputDiv.innerHTML =
                '<div style="color:#059669;white-space:pre-wrap">' + out + '</div>' +
                '<div style="color:#64748B;font-size:0.8rem;margin-top:8px">⏱ ' + exec.execution_time + 's \u0026nbsp;|\u0026nbsp; exit ' + exec.exit_code + '</div>';

            // Show submit button hint if challenge is loaded
            if (_currentChallengeId) {
                outputDiv.innerHTML +=
                    '<div style="margin-top:12px;padding:10px 14px;background:rgba(29,78,216,0.08);border:1px solid rgba(29,78,216,0.25);border-radius:10px">' +
                        '<span style="color:#1D4ED8;font-weight:600">💡 Challenge executed successfully! Press "Submit Challenge" to send for review.</span>' +
                    '</div>';
            }
        } else {
            var errText = (exec && (exec.stderr || exec.message)) || "Unknown error";
            var isEOF   = errText.indexOf("EOFError") !== -1;

            var errorHtml = '<div style="color:#DC2626;white-space:pre-wrap">❌ ' + escapeHtml(errText) + '</div>';

            if (isEOF) {
                errorHtml +=
                    '<div style="margin-top:12px;padding:12px 14px;background:#EFF6FF;border-radius:10px;border-left:3px solid #0284C7">' +
                        '<div style="color:#0284C7;font-weight:700;margin-bottom:6px">💡 كيف تصلح هذا الخطأ؟</div>' +
                        '<div style="color:#1E293B;font-size:0.85rem;line-height:1.7">' +
                            'الكود يستخدم <code style="color:#059669;background:#ECFDF5;padding:1px 5px;border-radius:4px">input()</code> ' +
                            'وينتظر قيماً من المستخدم.<br>' +
                            'اضغط الزر أدناه لإدخال القيم المطلوبة وإعادة التشغيل تلقائياً.' +
                        '</div>' +
                        '<button onclick="_retryWithInput()" style="margin-top:10px;padding:0.45rem 1.1rem;background:#1D4ED8;color:#FFFFFF;border:none;border-radius:7px;cursor:pointer;font-weight:700;font-size:0.85rem">📥 أدخل القيم وأعد التشغيل</button>' +
                    '</div>';
            }

            outputDiv.innerHTML = errorHtml +
                '<div style="color:#64748B;font-size:0.8rem;margin-top:6px">exit ' + ((exec && exec.exit_code) || "?") + '</div>';
        }
        _setStatus(exec && exec.success ? "Done ✅" : "Error ❌", exec && exec.success ? "ok" : "error", 4000);
    }).catch(function(err) {
        outputDiv.innerHTML =
            '<div style="color:#DC2626">⚠️ Backend offline</div>' +
            '<div style="color:#475569;margin-top:6px">Start: <code style="color:#0284C7">python app.py</code></div>' +
            '<div style="color:#64748B;font-size:0.8rem;margin-top:6px">' + escapeHtml(err.message) + '</div>';
        _setStatus("Offline ⚠️", "error", 5000);
    });
};


function submitChallenge() {
    if (!editor || !_currentChallengeId) return;

    var code = editor.getValue().trim();
    if (!code) {
        alert("اكتب الكود أولاً!");
        return;
    }

    var userData = JSON.parse(
        localStorage.getItem("smartcode_user") || sessionStorage.getItem("smartcode_user") || "null"
    );
    if (!userData || !userData.username) {
        alert("يرجى تسجيل الدخول أولاً");
        return;
    }

    // Show submission loading popup
    _showSubmissionPopup("loading");

    window.API.submissions.submitChallenge(
        userData.username,
        _currentChallengeId,
        code,
        currentLanguage || "python",
        _lastExecutionOutput
    ).then(function(res) {
        _showSubmissionPopup("success", res);
    }).catch(function(err) {
        _showSubmissionPopup("error", { message: err.message || "حدث خطأ أثناء الإرسال" });
    });
}


function _showSubmissionPopup(state, data) {
    var existing = document.getElementById('_challengeSubmitPopup');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = '_challengeSubmitPopup';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.45);z-index:99999;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px);animation:fadeIn 0.3s ease';

    var modal = document.createElement('div');
    modal.style.cssText = 'background:linear-gradient(145deg,#FFFFFF,#F8FAFC);border:1px solid #CBD5E1;border-radius:24px;padding:2.5rem;min-width:420px;max-width:92vw;text-align:center;box-shadow:0 32px 80px rgba(15,23,42,0.18);animation:slideUp 0.4s ease';

    var html = '';

    if (state === 'loading') {
        html =
            '<div style="font-size:3rem;margin-bottom:1rem;animation:spin 1s linear infinite">⚡</div>' +
            '<div style="color:#1D4ED8;font-size:1.3rem;font-weight:700">جاري إرسال الحل...</div>' +
            '<div style="color:#64748B;font-size:0.9rem;margin-top:0.5rem">يتم إرسال الحل للمعلم للمراجعة</div>';
    }
    else if (state === 'success') {
        var level = data.level || 1;
        var pts = data.challenge_points || 10;
        var totalLevels = 10; // visual estimate
        var progressPct = Math.min(100, Math.round((level / totalLevels) * 100));

        html =
            '<div style="font-size:4rem;margin-bottom:1rem">🎉</div>' +
            '<div style="color:#059669;font-size:1.6rem;font-weight:800;margin-bottom:0.3rem">تم إرسال الحل بنجاح!</div>' +
            '<div style="color:#1D4ED8;font-size:1rem;margin-bottom:1.5rem">سيتم مراجعة الحل من المعلم</div>' +

            // Level display
            '<div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:16px;padding:1.5rem;margin-bottom:1.5rem">' +
                '<div style="display:flex;align-items:center;justify-content:center;gap:0.8rem;margin-bottom:1rem">' +
                    '<div style="width:60px;height:60px;border-radius:50%;background:linear-gradient(135deg,#1D4ED8,#0EA5E9);display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:800;color:white;box-shadow:0 6px 24px rgba(29,78,216,0.28)">' +
                        level +
                    '</div>' +
                    '<div style="text-align:right">' +
                        '<div style="color:#0F172A;font-size:1.1rem;font-weight:700">المستوى ' + level + '</div>' +
                        '<div style="color:#059669;font-size:0.9rem;font-weight:600">+' + pts + ' نقطة (بعد الموافقة)</div>' +
                    '</div>' +
                '</div>' +
                // Progress bar
                '<div style="background:#E2E8F0;height:8px;border-radius:8px;overflow:hidden">' +
                    '<div style="background:linear-gradient(90deg,#1D4ED8,#10B981);height:100%;width:' + progressPct + '%;border-radius:8px;transition:width 1s ease"></div>' +
                '</div>' +
                '<div style="color:#64748B;font-size:0.8rem;margin-top:0.5rem">تقدمك: ' + progressPct + '%</div>' +
            '</div>' +

            '<div style="display:flex;gap:0.8rem;justify-content:center">' +
                '<button onclick="document.getElementById(\'_challengeSubmitPopup\').remove()" style="padding:0.7rem 2rem;background:linear-gradient(135deg,#10B981,#059669);color:#FFFFFF;border:none;border-radius:12px;cursor:pointer;font-size:0.95rem;font-weight:700;box-shadow:0 4px 16px rgba(16,185,129,0.25)">حسناً ✓</button>' +
                '<a href="./challenges.html" style="padding:0.7rem 2rem;background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;border-radius:12px;text-decoration:none;font-size:0.95rem;font-weight:700">التحديات ←</a>' +
            '</div>';
    }
    else if (state === 'error') {
        html =
            '<div style="font-size:3rem;margin-bottom:1rem">❌</div>' +
            '<div style="color:#DC2626;font-size:1.3rem;font-weight:700;margin-bottom:0.5rem">فشل الإرسال</div>' +
            '<div style="color:#475569;font-size:0.9rem;margin-bottom:1.5rem">' + escapeHtml(data.message) + '</div>' +
            '<button onclick="document.getElementById(\'_challengeSubmitPopup\').remove()" style="padding:0.7rem 2rem;background:#F1F5F9;color:#0F172A;border:1px solid #CBD5E1;border-radius:12px;cursor:pointer;font-size:0.95rem;font-weight:600">إغلاق</button>';
    }

    modal.innerHTML = html;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) overlay.remove();
    });

    // Add CSS animation if not exists
    if (!document.getElementById('_challengePopupStyles')) {
        var style = document.createElement('style');
        style.id = '_challengePopupStyles';
        style.textContent =
            '@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }' +
            '@keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }' +
            '@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }';
        document.head.appendChild(style);
    }
}
