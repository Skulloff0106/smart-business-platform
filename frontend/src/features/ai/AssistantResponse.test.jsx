import { test, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import AssistantResponse from './AssistantResponse.jsx';

test('renderer: markdown, currency, underscores, arithmetic', () => {
  const html = renderToStaticMarkup(<AssistantResponse content={`## Business Sales Summary

**All-time gross sales:** $7,535.48

- stock_value and reorder_level stay plain
- 2 * 3 * 4 is arithmetic

| Product | Revenue |
|---|---|
| Tea | $120.50 |

\`code_x\` and _real italic_ here.`} />);
  expect(html).toContain('<h2 class="assistant-heading">Business Sales Summary</h2>');
  expect(html).toContain('<strong>All-time gross sales:</strong> ₹7,535.48');
  expect(html).toContain('stock_value and reorder_level stay plain');
  expect(html).toContain('2 * 3 * 4 is arithmetic');
  expect(html).toContain('₹120.50');
  expect(html).toContain('<em>real italic</em>');
  expect(html).not.toMatch(/\*\*/);
  expect(html).not.toContain('<em> 3 </em>');
});

