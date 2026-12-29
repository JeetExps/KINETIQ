import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { categories, Artwork } = await server.ssrLoadModule('/src/artwork.tsx');
  assert.equal(categories.length, 4);
  assert.equal(new Set(categories.map(c => c.name)).size, categories.length);
  for (const category of categories) {
    assert.ok(category.prompt.length > 0);
    const first = renderToStaticMarkup(React.createElement(Artwork, { category: category.name, progress: 0 }));
    const later = renderToStaticMarkup(React.createElement(Artwork, { category: category.name, progress: .25 }));
    assert.ok(first.includes('<svg'));
    assert.ok(first.includes(category.name + ' preset artwork'));
    assert.notEqual(first, later, category.name + ' should animate');
  }
  console.log('All four preset studies render and animate.');
} finally {
  await server.close();
}
