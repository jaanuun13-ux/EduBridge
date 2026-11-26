import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Restores LaTeX commands if JSON decoding interpreted a single backslash escape
 * (e.g. \text -> tab + "ext", \frac -> formfeed + "rac", \times -> tab + "imes"),
 * and converts \( ... \) and \[ ... \] delimiters into standard $ ... $ / $$ ... $$.
 */
function normalizeMathDelimiters(raw: string): string {
  const repaired = raw
    .replace(/\u0009(?=ext|imes|heta|au|an\b|o\b)/g, '\\t')
    .replace(/\u000c(?=rac|orall)/g, '\\f')
    .replace(/\u0008(?=inom|eta|ar|egin)/g, '\\b')
    .replace(/\u000d(?=ight|ho|angle|floor|ceil)/g, '\\r');

  return repaired
    .replace(/\\\[([\s\S]+?)\\\]/g, (_match, expr: string) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_match, expr: string) => `$${expr.trim()}$`);
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  const normalized = normalizeMathDelimiters(content);
  return (
    <div className={`edu-prose text-[15px] ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
