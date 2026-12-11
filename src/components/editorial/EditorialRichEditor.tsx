'use client';

import React, { useEffect, useRef, useState } from 'react';

interface EditorialRichEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

/**
 * Converte marcações antigas (Markdown simples) em HTML apenas se o conteúdo
 * salvo anteriormente ainda não estiver em formato HTML.
 */
function legacyMarkupToHtml(raw: string): string {
  if (!raw) return '';
  const looksLikeHtml = /<(p|div|h[1-6]|strong|b|em|i|u|ul|ol|li|blockquote|span|br)\b/i.test(raw);
  if (looksLikeHtml) return raw;

  return raw
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '<p><br></p>';
      if (trimmed === '---') return '<hr>';
      let html = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

      if (trimmed.startsWith('### ')) return `<h3>${html.replace(/^###\s+/, '')}</h3>`;
      if (trimmed.startsWith('## ')) return `<h2>${html.replace(/^##\s+/, '')}</h2>`;
      if (trimmed.startsWith('> ')) return `<blockquote>${html.replace(/^&gt;\s+/, '')}</blockquote>`;
      return `<p>${html}</p>`;
    })
    .join('');
}

/**
 * Renderiza o conteúdo salvo na página pública (/publicacoes/[id]),
 * preservando fontes, alinhamentos, margens, listas, links e destaques.
 */
export function renderEditorialMarkup(raw: string) {
  if (!raw) return null;
  const html = legacyMarkupToHtml(raw);

  return (
    <div
      className="editorial-rendered-doc space-y-3 text-gray-200 leading-relaxed
        [&_h1]:text-2xl [&_h1]:sm:text-3xl [&_h1]:font-bold [&_h1]:text-white [&_h1]:mt-6 [&_h1]:mb-2
        [&_h2]:text-xl [&_h2]:sm:text-2xl [&_h2]:font-bold [&_h2]:text-white [&_h2]:border-l-2 [&_h2]:border-amber-500 [&_h2]:pl-3 [&_h2]:mt-6 [&_h2]:mb-2
        [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-amber-400 [&_h3]:mt-5 [&_h3]:mb-1.5
        [&_p]:my-2 [&_div]:my-1.5
        [&_ul]:list-disc [&_ul]:ml-6 [&_ul]:my-2
        [&_ol]:list-decimal [&_ol]:ml-6 [&_ol]:my-2
        [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:bg-white/[0.04] [&_blockquote]:px-4 [&_blockquote]:py-2.5 [&_blockquote]:italic [&_blockquote]:rounded-r-lg [&_blockquote]:my-4
        [&_a]:text-amber-400 [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-amber-300
        [&_hr]:my-6 [&_hr]:border-white/15"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function EditorialRichEditor({
  value,
  onChange,
  placeholder = 'Comece a escrever seu documento...',
}: EditorialRichEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [marginPreset, setMarginPreset] = useState<'narrow' | 'normal' | 'wide'>('normal');
  const [isEmpty, setIsEmpty] = useState(!value);

  // Sincroniza quando o usuário limpa o formulário ou carrega um rascunho
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalized = legacyMarkupToHtml(value || '');
    if (el.innerHTML !== normalized) {
      el.innerHTML = normalized;
    }
    setIsEmpty(!el.textContent?.trim() && !normalized.includes('<img'));
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const text = el.textContent?.trim() || '';
    setIsEmpty(!text);
    onChange(text ? el.innerHTML : '');
  };

  const exec = (command: string, commandValue?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const handleInsertLink = () => {
    const url = window.prompt('Cole o endereço do link (ex: https://...):');
    if (!url) return;
    exec('createLink', url.trim());
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const plain = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, plain);
    emitChange();
  };

  const plainText = value
    ? value.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim()
    : '';
  const words = plainText ? plainText.split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.ceil(words / 200));

  const marginClasses =
    marginPreset === 'narrow'
      ? 'px-4 py-5'
      : marginPreset === 'wide'
      ? 'px-8 sm:px-14 py-8'
      : 'px-6 sm:px-10 py-7';

  return (
    <div className="rounded-xl border border-[#242934] bg-[#0e1116] overflow-hidden shadow-inner">
      {/* BARRA DE FERRAMENTAS ESTILO GOOGLE DOCS */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#242934] bg-[#151921] px-3 py-2 text-xs">
        {/* Desfazer / Refazer */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('undo')}
          title="Desfazer (Ctrl+Z)"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          ↶
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('redo')}
          title="Refazer (Ctrl+Y)"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          ↷
        </button>

        <span className="h-4 w-px bg-white/10 mx-0.5" />

        {/* Estilo do Parágrafo */}
        <select
          aria-label="Estilo do texto"
          defaultValue="P"
          onChange={(e) => exec('formatBlock', e.target.value)}
          className="rounded bg-[#0e1116] border border-[#242934] px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-amber-400"
        >
          <option value="P">Texto normal</option>
          <option value="H1">Título principal</option>
          <option value="H2">Subtítulo (Seção)</option>
          <option value="H3">Intertítulo</option>
          <option value="BLOCKQUOTE">Citação</option>
        </select>

        {/* Família da Fonte */}
        <select
          aria-label="Fonte"
          defaultValue="Georgia, serif"
          onChange={(e) => exec('fontName', e.target.value)}
          className="rounded bg-[#0e1116] border border-[#242934] px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-amber-400"
        >
          <option value="Georgia, serif">Georgia (Editorial)</option>
          <option value="Arial, sans-serif">Arial (Clássica)</option>
          <option value="Verdana, sans-serif">Verdana (Leitura)</option>
          <option value="'Times New Roman', serif">Times New Roman</option>
          <option value="'Courier New', monospace">Courier (Código)</option>
        </select>

        {/* Tamanho da Fonte */}
        <select
          aria-label="Tamanho da fonte"
          defaultValue="3"
          onChange={(e) => exec('fontSize', e.target.value)}
          className="rounded bg-[#0e1116] border border-[#242934] px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-amber-400"
        >
          <option value="2">Pequena</option>
          <option value="3">Normal</option>
          <option value="4">Média</option>
          <option value="5">Grande</option>
          <option value="6">Destaque</option>
        </select>

        <span className="h-4 w-px bg-white/10 mx-0.5" />

        {/* Negrito, Itálico, Sublinhado, Tachado */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('bold')}
          title="Negrito (Ctrl+B)"
          className="px-2.5 py-1 rounded bg-white/5 font-bold text-gray-100 hover:bg-amber-500/20 hover:text-amber-300"
        >
          B
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('italic')}
          title="Itálico (Ctrl+I)"
          className="px-2.5 py-1 rounded bg-white/5 italic font-serif text-gray-100 hover:bg-amber-500/20 hover:text-amber-300"
        >
          I
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('underline')}
          title="Sublinhado (Ctrl+U)"
          className="px-2.5 py-1 rounded bg-white/5 underline text-gray-100 hover:bg-amber-500/20 hover:text-amber-300"
        >
          U
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('strikeThrough')}
          title="Tachado"
          className="px-2.5 py-1 rounded bg-white/5 line-through text-gray-100 hover:bg-amber-500/20 hover:text-amber-300"
        >
          S
        </button>

        {/* Cor do Texto */}
        <label
          title="Cor do texto"
          className="flex items-center gap-1 px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 cursor-pointer"
        >
          <span className="font-bold text-amber-400">A</span>
          <input
            type="color"
            defaultValue="#f3f4f6"
            onChange={(e) => exec('foreColor', e.target.value)}
            className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
          />
        </label>

        <span className="h-4 w-px bg-white/10 mx-0.5" />

        {/* Alinhamento */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('justifyLeft')}
          title="Alinhar à esquerda"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          ⫶ Esquerda
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('justifyCenter')}
          title="Centralizar"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          ≡ Centro
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('justifyRight')}
          title="Alinhar à direita"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          ⋮ Direita
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('justifyFull')}
          title="Justificar texto"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          ≣ Justificar
        </button>

        <span className="h-4 w-px bg-white/10 mx-0.5" />

        {/* Listas e Recuo */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('insertUnorderedList')}
          title="Lista com marcadores"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          • Lista
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('insertOrderedList')}
          title="Lista numerada"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          1. Lista
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('indent')}
          title="Aumentar recuo"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          →|
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('outdent')}
          title="Diminuir recuo"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          |←
        </button>

        <span className="h-4 w-px bg-white/10 mx-0.5" />

        {/* Link, Limpar Formatação e Margens da Página */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleInsertLink}
          title="Inserir link"
          className="px-2 py-1 rounded bg-white/5 text-gray-200 hover:bg-amber-500/20 hover:text-amber-300"
        >
          🔗 Link
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('removeFormat')}
          title="Limpar formatação"
          className="px-2 py-1 rounded bg-white/5 text-gray-400 hover:bg-red-500/20 hover:text-red-300"
        >
          Tx
        </button>

        <select
          aria-label="Margens da folha"
          value={marginPreset}
          onChange={(e) => setMarginPreset(e.target.value as any)}
          title="Margens internas da folha"
          className="ml-auto rounded bg-[#0e1116] border border-[#242934] px-2 py-1 text-xs text-amber-300 focus:outline-none"
        >
          <option value="narrow">Margem: Estreita</option>
          <option value="normal">Margem: Padrão</option>
          <option value="wide">Margem: Ampla</option>
        </select>
      </div>

      {/* ÁREA DA FOLHA DE DOCUMENTO */}
      <div className="bg-[#0b0d10] p-3 sm:p-5">
        <div className="relative mx-auto max-w-3xl rounded-lg border border-[#242934] bg-[#12161f] shadow-lg">
          {isEmpty && (
            <div
              className={`pointer-events-none absolute inset-0 ${marginClasses} font-serif text-base text-gray-500`}
            >
              {placeholder}
            </div>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={emitChange}
            onPaste={handlePaste}
            className={`min-h-[360px] w-full focus:outline-none font-serif text-base leading-relaxed text-gray-100
              [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-white [&_h1]:my-3
              [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white [&_h2]:border-l-2 [&_h2]:border-amber-500 [&_h2]:pl-3 [&_h2]:my-3
              [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-amber-400 [&_h3]:my-2
              [&_ul]:list-disc [&_ul]:ml-6 [&_ul]:my-2
              [&_ol]:list-decimal [&_ol]:ml-6 [&_ol]:my-2
              [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:bg-white/[0.04] [&_blockquote]:px-4 [&_blockquote]:py-2 [&_blockquote]:italic [&_blockquote]:my-3
              [&_a]:text-amber-400 [&_a]:underline
              ${marginClasses}`}
          />
        </div>
      </div>

      {/* RODAPÉ DE STATUS DO DOCUMENTO */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#242934] bg-[#151921] px-4 py-2 text-[11px] text-gray-400">
        <span>Modo Documento • Atalhos: Ctrl+B, Ctrl+I, Ctrl+U</span>
        <span>
          <strong className="text-gray-200">{words}</strong> palavras • ~
          <strong className="text-amber-400">{readMinutes} min</strong> de leitura
        </span>
      </div>
    </div>
  );
}