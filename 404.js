// Echoes the requested path into the route card. The path is
// visitor-controlled, so it is only ever written as text.
(() => {
  const request = document.querySelector("#req");
  const note = document.querySelector("#req-note");
  const report = document.querySelector("#report-link");

  let path = location.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // A malformed escape is shown exactly as it was requested.
  }
  const payload = /[<>"'`]|javascript:/i.test(path);
  // Control, format, bidi and other invisible characters would hide text or
  // reorder the line. Joiners and selectors are kept only inside an emoji.
  path = path.replace(/[\p{Cc}\p{Cf}\p{DI}\p{Zl}\p{Zp}]/gu, (char, at) => {
    const before = path.slice(Math.max(0, at - 2), at);
    const inEmoji =
      char === "️"
        ? /\p{Emoji}$/u.test(before)
        : char === "‍" &&
          /[\p{Extended_Pictographic}\p{Emoji_Modifier}️]$/u.test(before) &&
          /^\p{Extended_Pictographic}/u.test(path.slice(at + 1));
    return inEmoji ? char : "�";
  });

  // Cuts between user-perceived characters, so an emoji is never split.
  const clip = (text, max) => {
    const parts = window.Intl?.Segmenter
      ? Array.from(new Intl.Segmenter().segment(text), (part) => part.segment)
      : Array.from(text);
    return parts.length > max ? parts.slice(0, max - 1).join("") + "…" : text;
  };
  request.textContent = clip(path, 96);
  report.href += encodeURIComponent(": " + clip(path, 512));
  if (payload)
    note.textContent =
      "// payload rendered as text. good instinct → /.well-known/security.txt";
})();
