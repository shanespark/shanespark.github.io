document.addEventListener("DOMContentLoaded", () => {
  // Blog Markdown already ran through the Hugo math hook. Scanning it again
  // would interpret escaped currency and other literal dollars as math.
  for (const kind of document.querySelectorAll('[data-pagefind-body] > [data-pagefind-filter="type"]')) {
    if (kind.textContent.trim() === "blog") {
      kind.parentElement.classList.add("article-math-rendered");
    }
  }

  window.renderMathInElement(document.body, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "$", right: "$", display: false },
      { left: "\\(", right: "\\)", display: false },
      { left: "\\[", right: "\\]", display: true },
    ],
    ignoredClasses: ["article-math-rendered", "katex"],
    throwOnError: false,
  });
});
