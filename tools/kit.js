/* Work. — little helpers every tool shares. Nothing here talks to a server:
   whatever you paste stays in this tab. */
window.Kit = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // a word at the bottom of the screen
  let tt = 0;
  const toast = (msg) => {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 1400);
  };

  const copy = async (text, what = "Copied") => {
    if (text == null || text === "") return toast("Nothing to copy");
    try { await navigator.clipboard.writeText(text); }
    catch (_) {   // older browsers, or no permission: the textarea trick
      const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (_) {} ta.remove();
    }
    toast(what);
  };
  const paste = async () => { try { return await navigator.clipboard.readText(); } catch (_) { toast("Paste with Ctrl/⌘+V"); return null; } };

  // save something as a file
  const download = (name, data, type = "text/plain") => {
    const blob = data instanceof Blob ? data : new Blob([data], { type });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const readFile = (file, as = "text") => new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error);
    as === "buffer" ? r.readAsArrayBuffer(file) : as === "dataurl" ? r.readAsDataURL(file) : r.readAsText(file);
  });

  const debounce = (fn, ms = 120) => { let t = 0; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  // Tab indents in a code box (Shift+Tab outdents); Esc then Tab leaves it
  const tabbable = (ta, unit = "  ") => {
    let esc = false;
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { esc = true; return; }
      if (e.key !== "Tab" || esc) { esc = false; return; }
      e.preventDefault();
      const { selectionStart: s, selectionEnd: f, value: v } = ta;
      const ls = v.lastIndexOf("\n", s - 1) + 1;
      if (s === f && !e.shiftKey) { ta.setRangeText(unit, s, f, "end"); }
      else {
        const block = v.slice(ls, f), lines = block.split("\n");
        const out = lines.map((l) => e.shiftKey ? l.replace(new RegExp("^( {1," + unit.length + "}|\\t)"), "") : unit + l).join("\n");
        ta.setRangeText(out, ls, f, "select");
      }
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };

  // a segmented control: buttons with data-v; calls onPick(value); returns get/set
  const seg = (el, onPick, initial) => {
    const btns = $$("button", el);
    const set = (v, quiet) => { btns.forEach((b) => b.classList.toggle("on", b.dataset.v === String(v))); el.dataset.v = v; if (!quiet) onPick && onPick(v); };
    btns.forEach((b) => b.addEventListener("click", () => set(b.dataset.v)));
    set(initial ?? btns[0].dataset.v, true);
    return { get: () => el.dataset.v, set };
  };

  // wire up the usual pane buttons: [data-copy="#id"], [data-clear="#id"], [data-paste="#id"], [data-download="#id"] (with data-name)
  const wire = (root = document) => {
    const val = (sel) => { const e = $(sel); return e ? ("value" in e && e.tagName !== "DIV" ? e.value : e.textContent) : ""; };
    $$("[data-copy]", root).forEach((b) => b.addEventListener("click", () => copy(val(b.dataset.copy))));
    $$("[data-clear]", root).forEach((b) => b.addEventListener("click", () => { const e = $(b.dataset.clear); e.value = ""; e.dispatchEvent(new Event("input", { bubbles: true })); e.focus(); }));
    $$("[data-paste]", root).forEach((b) => b.addEventListener("click", async () => { const t = await paste(); if (t == null) return; const e = $(b.dataset.paste); e.value = t; e.dispatchEvent(new Event("input", { bubbles: true })); }));
    $$("[data-download]", root).forEach((b) => b.addEventListener("click", () => { const v = val(b.dataset.download); if (!v) return toast("Nothing to save"); download(b.dataset.name || "output.txt", v, b.dataset.type || "text/plain"); }));
    $$("textarea.code").forEach((t) => tabbable(t));
  };

  // UTF-8 helpers
  const utf8 = (s) => new TextEncoder().encode(s);
  const fromUtf8 = (b) => new TextDecoder("utf-8", { fatal: true }).decode(b);
  const bytes = (s) => utf8(s).length;
  const fmtBytes = (n) => n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(1) + " KB" : (n / 1048576).toFixed(2) + " MB";
  const n = (k, word, many) => k.toLocaleString() + " " + (k === 1 ? word : many || word + "s");   // n(1, "line") → "1 line"
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  document.addEventListener("DOMContentLoaded", () => wire());
  return { $, $$, toast, copy, paste, download, readFile, debounce, tabbable, seg, wire, utf8, fromUtf8, bytes, fmtBytes, esc, n };
})();
