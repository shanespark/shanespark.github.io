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

if (window.katex && window.marked) {
  const inlineMathPattern = /(?<![\\$])\$(?!\$)(?<tex>(?:\\[^\r\n]|[^\\$`\r\n])+)\$(?![$\d])/;
  const blockMathPattern = /^\$\$[ \t]*\r?\n(?<tex>[\s\S]+?)\r?\n\$\$[ \t]*(?=\r?$)/m;

  // Native MathML keeps the layout intact through Sveltia's preview sanitizer.
  // Strip the TeX annotation before the sanitizer unwraps it into plain text.
  const renderMath = (tex, displayMode = false) => window.katex.renderToString(tex, {
    displayMode,
    output: 'mathml',
    throwOnError: false,
    trust: false,
    maxSize: 20,
  }).replace(/<annotation\b[^>]*>[^<]*<\/annotation>/g, '');

  const promptForInlineMath = (initial = '') => {
    const tex = window.prompt('문장 안 수식 (LaTeX)', initial)?.trim();
    if (!tex) return null;

    const match = inlineMathPattern.exec(tex);
    if (match?.[0] === tex) return { tex: match.groups.tex };

    const markdown = `$${tex}$`;
    return inlineMathPattern.exec(markdown)?.[0] === markdown ? { tex } : null;
  };

  // Preserve LaTeX verbatim when the rich-text editor exports Markdown.
  CMS.registerEditorComponent({
    id: 'inline-math',
    label: '문장 안 수식',
    icon: 'functions',
    type: 'inline',
    trigger: '$',
    pattern: inlineMathPattern,
    async onInsert({ selectedText = '' }) {
      return promptForInlineMath(selectedText.trim());
    },
    async onEdit({ data }) {
      return promptForInlineMath(data.tex);
    },
    toInline({ tex = 'x_i' }) {
      return `$${tex}$`;
    },
    toPreview({ tex = 'x_i' }) {
      return renderMath(tex.trim());
    },
  });

  CMS.registerEditorComponent({
    id: 'block-math',
    label: '독립 수식',
    icon: 'functions',
    mode: 'dialog',
    fields: [{ name: 'tex', label: 'LaTeX', widget: 'text' }],
    pattern: blockMathPattern,
    toBlock({ tex = 'x_i' }) {
      return `$$\n${tex}\n$$`;
    },
    toPreview({ tex = 'x_i' }) {
      return `<div class="blog-math-preview">${renderMath(tex.trim(), true)}</div>`;
    },
  });

  window.marked.use({
    extensions: [
      {
        name: 'blogMathBlock',
        level: 'block',
        tokenizer(source) {
          const match = blockMathPattern.exec(source);
          if (match?.index === 0 && match.groups.tex.trim()) {
            return { type: 'blogMathBlock', raw: match[0], tex: match.groups.tex.trim() };
          }
        },
        renderer({ tex }) {
          return `<div class="blog-math-preview">${renderMath(tex, true)}</div>\n`;
        },
      },
      {
        name: 'blogMathInline',
        level: 'inline',
        start(source) {
          const index = source.search(/(?<![\\$])\$(?!\$)/);
          return index < 0 ? undefined : index;
        },
        tokenizer(source) {
          const match = inlineMathPattern.exec(source);
          if (match?.index === 0 && match.groups.tex.trim()) {
            return { type: 'blogMathInline', raw: match[0], tex: match.groups.tex.trim() };
          }
        },
        renderer({ tex }) {
          return renderMath(tex);
        },
      },
    ],
  });
}

CMS.init();
