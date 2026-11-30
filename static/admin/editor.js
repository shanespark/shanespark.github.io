CMS.registerEditorComponent({
  id: 'highlight-text',
  label: '형광펜',
  icon: 'ink_highlighter',
  type: 'inline',
  trigger: '==',
  pattern: /==(?<text>[^=\s](?:[^\r\n]*?[^=\s])?)==/,

  async onInsert({ selectedText = '' }) {
    const text = selectedText.trim();
    if (!text || /[\r\n]|==|^=|=$/.test(text)) {
      return null;
    }

    // Keep any selected spaces outside the Markdown delimiters.
    const start = selectedText.indexOf(text);
    return {
      text,
      before: selectedText.slice(0, start),
      after: selectedText.slice(start + text.length),
    };
  },

  async onEdit({ data }) {
    return data.highlighted === false ? null : { ...data, highlighted: false };
  },

  toInline({ text = '강조할 글', before = '', after = '', highlighted = true }) {
    const content = highlighted ? `==${text}==` : text;
    return `${before}${content}${after}`;
  },

  toPreview({ text = '', before = '', after = '', highlighted = true }) {
    // Sveltia parses and sanitizes string previews as Markdown.
    const content = highlighted ? `<mark>${text}</mark>` : text;
    return `${before}${content}${after}`;
  },
});

const escapeCalloutText = (text) => text.replace(/[\\[\]*_`~<>]/g, '\\$&');
const unescapeCalloutText = (text) => text.replace(/\\([\\[\]*_`~<>])/g, '$1');

function paperAddress(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function calloutPreview(type, title, body = '') {
  const callout = document.createElement('div');
  callout.className = 'callout';
  callout.dataset.callout = type;

  const heading = document.createElement('div');
  heading.className = 'callout-title';
  heading.append(title);
  callout.append(heading);

  if (body) {
    const content = document.createElement('div');
    content.className = 'callout-body';
    callout.append(content);
    const unmount = CMS.renderRichText(content, body);
    callout.addEventListener('Unmount', unmount, { once: true });
  }

  return callout;
}

CMS.registerEditorComponent({
  id: 'paper-callout',
  label: '논문 링크',
  icon: 'article',
  mode: 'dialog',
  fields: [
    { name: 'label', label: '링크 이름', widget: 'string', default: '원문 논문' },
    {
      name: 'url', label: '논문 주소', widget: 'string',
      pattern: ['^https?://[^\\s<>]+$', 'http:// 또는 https://로 시작하는 주소를 입력하세요.'],
    },
  ],
  pattern: /^> ?\[!PAPER\][ \t]+\[(?<label>(?:\\[^\r\n]|[^\]\\\r\n])+)\]\((?:<(?<wrappedUrl>[^<>\r\n]*)>|(?<url>[^\r\n]+))\)[ \t]*(?=\r?$)/m,
  fromBlock({ groups: { label, wrappedUrl, url } }) {
    return { label: unescapeCalloutText(label), url: wrappedUrl ?? url };
  },
  toBlock({ label = '원문 논문', url = '' }) {
    const title = escapeCalloutText(label.trim() || '원문 논문');
    const address = paperAddress(url);
    return `> [!PAPER] [${title}](<${address}>)`;
  },
  toPreview({ label = '원문 논문', url = '' }) {
    const address = paperAddress(url);
    const text = label.trim() || '원문 논문';
    if (!address) return calloutPreview('paper', text);

    const link = document.createElement('a');
    link.href = address;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = text;
    return calloutPreview('paper', link);
  },
});

CMS.registerEditorComponent({
  id: 'note-callout',
  label: '노트 블록',
  icon: 'sticky_note_2',
  mode: 'dialog',
  fields: [
    { name: 'title', label: '노트 제목', widget: 'string', default: '노트' },
    { name: 'body', label: '노트 내용', widget: 'markdown' },
  ],
  pattern: /^> ?\[!NOTE\](?:[ \t]+(?<title>[^\r\n]*))?(?=\r?$)(?<body>(?:\r?\n>[^\r\n]*)*)/m,
  fromBlock({ groups: { title = '노트', body } }) {
    return { title: unescapeCalloutText(title), body: body.replace(/^\r?\n/, '').replace(/^> ?/gm, '') };
  },
  toBlock({ title = '노트', body = '' }) {
    const heading = `> [!NOTE] ${escapeCalloutText(title.trim() || '노트')}`;
    const lines = body.split(/\r?\n/).map(line => line ? `> ${line}` : '>');
    return body.trim() ? [heading, ...lines].join('\n') : heading;
  },
  toPreview({ title = '노트', body = '' }) {
    return calloutPreview('note', title.trim() || '노트', body);
  },
});

function renderMath(tex, displayMode = false) {
  const formula = document.createElement('span');
  formula.className = displayMode ? 'blog-equation blog-equation-block' : 'blog-equation';

  try {
    // A component can return its own DOM. Keep KaTeX's HTML layout instead of passing its
    // generated styles through Markdown sanitization. KaTeX disables trusted TeX commands.
    window.katex.render(tex.trim(), formula, { displayMode, trust: false, maxSize: 20 });
  } catch (error) {
    const source = document.createElement('code');
    source.className = 'blog-equation-error';
    source.textContent = tex;
    source.title = error.message;
    formula.replaceChildren(source);
  }

  return formula;
}

if (window.katex) {
  const inlineMathPattern = /(?<![\\$])\$(?!\$)(?<tex>(?:\\[^\r\n]|[^\\$`\r\n])+)\$(?![$\d])|(?<!\\)\\\((?<parenTex>(?:\\(?!\))[^\r\n]|[^\\`\r\n])+)\\\)/;
  const blockMathPattern = /^ {0,3}(?:\$\$[ \t]*\r?\n(?<tex>[\s\S]+?)\r?\n {0,3}\$\$|\$\$(?<lineTex>[^$\r\n]+)\$\$|\\\[(?<bracketTex>[\s\S]+?)\\\])[ \t]*(?=\r?$)/m;
  const readInlineMath = ({ groups: { tex, parenTex } }) => ({
    tex: tex ?? parenTex,
    brackets: parenTex !== undefined,
  });

  const promptForInlineMath = (initial = '', brackets = false) => {
    const tex = window.prompt('문장 안 수식 (LaTeX)', initial)?.trim();
    if (!tex) return null;

    const match = inlineMathPattern.exec(tex);
    if (match?.[0] === tex) return readInlineMath(match);

    const markdown = `$${tex}$`;
    return inlineMathPattern.exec(markdown)?.[0] === markdown ? { tex, brackets } : null;
  };

  // Preserve LaTeX verbatim when the rich-text editor exports Markdown.
  CMS.registerEditorComponent({
    id: 'inline-math',
    label: '문장 안 수식',
    icon: 'functions',
    type: 'inline',
    pattern: inlineMathPattern,
    fromInline: readInlineMath,
    async onInsert({ selectedText = '' }) {
      return promptForInlineMath(selectedText.trim());
    },
    async onEdit({ data }) {
      return promptForInlineMath(data.tex, data.brackets);
    },
    toInline({ tex = 'x_i', brackets = false }) {
      return brackets ? `\\(${tex}\\)` : `$${tex}$`;
    },
    toPreview({ tex = 'x_i' }) {
      return renderMath(tex);
    },
  });

  CMS.registerEditorComponent({
    id: 'block-math',
    label: '독립 수식',
    icon: 'functions',
    mode: 'dialog',
    fields: [{ name: 'tex', label: 'LaTeX', widget: 'text' }],
    pattern: blockMathPattern,
    fromBlock({ groups: { tex, lineTex, bracketTex } }) {
      return { tex: (tex ?? lineTex ?? bracketTex).trim() };
    },
    toBlock({ tex = 'x_i' }) {
      return `$$\n${tex}\n$$`;
    },
    toPreview({ tex = 'x_i' }) {
      return renderMath(tex, true);
    },
  });
}

const equationPlaceholder = '.lexical-root [data-component-name="x-block-math"].placeholder';
const captionImage = '[data-rich-text-preview] img[title]';
const renderedEquations = new WeakMap();

function showEditableEquation(placeholder) {
  const source = placeholder.querySelector(':scope > span[role="none"]');
  if (!source || !window.katex) return;

  const tex = source.textContent;
  const existing = placeholder.querySelector(':scope > .blog-equation');
  if (existing && renderedEquations.get(placeholder) === tex) return;

  // Keep Sveltia's focusable dialog button and editable source in place.
  existing?.remove();
  const preview = renderMath(tex, true);
  preview.setAttribute('aria-hidden', 'true');
  source.after(preview);
  renderedEquations.set(placeholder, tex);
}

function showImageCaption(image) {
  const caption = image.title.trim();
  const parent = image.parentElement;
  const item = parent.matches('a:has(> img:only-child)') && !parent.textContent.trim() ? parent : image;
  const paragraph = item.parentElement;
  if (!paragraph.matches('p') || paragraph.firstElementChild !== item) return;

  const hasOtherContent = [...paragraph.childNodes].some(node => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      return node !== item && !node.matches('.blog-figure-caption');
    }
    return node.nodeType === Node.TEXT_NODE && !!node.textContent.trim();
  });
  if (hasOtherContent) return;

  // Use the title of a standalone Markdown image as its caption, like the published blog.
  let label = item.nextElementSibling;
  if (!label?.matches('.blog-figure-caption')) {
    if (!caption) return;
    label = document.createElement('span');
    label.className = 'blog-figure-caption';
    item.after(label);
  }
  if (label.textContent !== caption) label.textContent = caption;
}

const decorateEditor = new MutationObserver((mutations) => {
  const elements = new Set();

  for (const mutation of mutations) {
    const candidates = [mutation.target, ...mutation.addedNodes];
    for (const node of candidates) {
      const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
      if (!element || element.closest('.blog-equation, .blog-figure-caption')) continue;
      if (element.matches(captionImage)) elements.add(element);
      const placeholder = element.closest(equationPlaceholder);
      if (placeholder) elements.add(placeholder);
      if (mutation.type === 'childList' && node !== mutation.target) {
        element.querySelectorAll(`${equationPlaceholder}, ${captionImage}`)
          .forEach((child) => elements.add(child));
      }
    }
  }

  for (const element of elements) {
    if (!element.isConnected) continue;
    if (element.matches(captionImage)) showImageCaption(element);
    else showEditableEquation(element);
  }
});
decorateEditor.observe(document.body, { subtree: true, childList: true, characterData: true });

CMS.init();
