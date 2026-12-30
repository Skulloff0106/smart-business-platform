
import React from 'react';

function formatCurrencyText(value) {
  return value.replace(/\$\s?([\d,]+(?:\.\d{1,2})?)/g, (_, amount) => {
    const numericValue = Number(amount.replaceAll(',', ''));

    if (!Number.isFinite(numericValue)) return `₹${amount}`;

    const decimals = amount.includes('.') ? amount.split('.')[1].length : 0;

    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(numericValue);
  });
}

function renderInline(value) {
  const text = formatCurrencyText(value);

  const pattern =
    /(\*\*[\s\S]+?\*\*|__[\s\S]+?__|`[^`]+`|\*(?=\S)[^*\n]*?\S\*|(?<![\w])_(?=\S)[^_\n]*?\S_(?![\w]))/g;

  return text.split(pattern).map((part, index) => {
    if (
      (part.startsWith('**') && part.endsWith('**')) ||
      (part.startsWith('__') && part.endsWith('__'))
    ) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }

    if (
      (part.startsWith('*') && part.endsWith('*')) ||
      (part.startsWith('_') && part.endsWith('_'))
    ) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }

    return part;
  });
}

function isTableSeparator(line) {
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(line);
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isBlockStart(lines, index) {
  const line = lines[index]?.trim() ?? '';

  return (
    !line ||
    /^#{1,6}\s/.test(line) ||
    /^[-*+]\s+/.test(line) ||
    /^\d+[.)]\s+/.test(line) ||
    line.startsWith('```') ||
    line.startsWith('>') ||
    (
      line.includes('|') &&
      index + 1 < lines.length &&
      isTableSeparator(lines[index + 1].trim())
    )
  );
}

export default function AssistantResponse({ content }) {
  if (!content) return null;

  const lines = String(content)
    .replace(/\r\n?/g, '\n')
    .split('\n');

  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();

    if (!line) {
      index += 1;
      continue;
    }

    // Code blocks
    if (line.startsWith('```')) {
      const codeLines = [];
      index += 1;

      while (
        index < lines.length &&
        !lines[index].trim().startsWith('```')
      ) {
        codeLines.push(lines[index]);
        index += 1;
      }

      if (index < lines.length) index += 1;

      blocks.push(
        <pre className="assistant-code" key={`code-${index}`}>
          <code>{codeLines.join('\n')}</code>
        </pre>
      );

      continue;
    }

    // Tables
    if (
      line.includes('|') &&
      index + 1 < lines.length &&
      isTableSeparator(lines[index + 1].trim())
    ) {
      const headers = splitTableRow(line);
      index += 2;

      const rows = [];

      while (
        index < lines.length &&
        lines[index].trim().includes('|') &&
        lines[index].trim() !== ''
      ) {
        rows.push(splitTableRow(lines[index]));
        index += 1;
      }

      blocks.push(
        <div className="assistant-table-wrap" key={`table-${index}`}>
          <table className="assistant-table">
            <thead>
              <tr>
                {headers.map((cell, cellIndex) => (
                  <th key={cellIndex}>{renderInline(cell)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {headers.map((_, cellIndex) => (
                    <td key={cellIndex}>
                      {renderInline(row[cellIndex] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

      continue;
    }

    // Headings
    const heading = line.match(/^(#{1,6})\s+(.+)$/);

    if (heading) {
      const HeadingTag = `h${heading[1].length}`;

      blocks.push(
        <HeadingTag className="assistant-heading" key={`heading-${index}`}>
          {renderInline(heading[2])}
        </HeadingTag>
      );

      index += 1;
      continue;
    }

    // Unordered lists
    if (/^[-*+]\s+/.test(line)) {
      const items = [];

      while (
        index < lines.length &&
        /^[-*+]\s+/.test(lines[index].trim())
      ) {
        items.push(
          lines[index].trim().replace(/^[-*+]\s+/, '')
        );
        index += 1;
      }

      blocks.push(
        <ul className="assistant-list" key={`list-${index}`}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item)}</li>
          ))}
        </ul>
      );

      continue;
    }

    // Ordered lists
    if (/^\d+[.)]\s+/.test(line)) {
      const items = [];

      while (
        index < lines.length &&
        /^\d+[.)]\s+/.test(lines[index].trim())
      ) {
        items.push(
          lines[index].trim().replace(/^\d+[.)]\s+/, '')
        );
        index += 1;
      }

      blocks.push(
        <ol className="assistant-list" key={`ordered-${index}`}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item)}</li>
          ))}
        </ol>
      );

      continue;
    }

    // Blockquotes
    if (line.startsWith('>')) {
      const quotes = [];

      while (
        index < lines.length &&
        lines[index].trim().startsWith('>')
      ) {
        quotes.push(
          lines[index].trim().replace(/^>\s?/, '')
        );
        index += 1;
      }

      blocks.push(
        <blockquote className="assistant-quote" key={`quote-${index}`}>
          {quotes.map((quote, quoteIndex) => (
            <p key={quoteIndex}>{renderInline(quote)}</p>
          ))}
        </blockquote>
      );

      continue;
    }

    // Paragraphs
    const paragraph = [line];
    index += 1;

    while (
      index < lines.length &&
      !isBlockStart(lines, index)
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }

    blocks.push(
      <p className="assistant-paragraph" key={`paragraph-${index}`}>
        {renderInline(paragraph.join(' '))}
      </p>
    );
  }

  return (
    <div className="assistant-response">
      {blocks}
    </div>
  );
}
