import test from 'node:test';
import assert from 'node:assert/strict';
import { nowSections } from '../lib/now.js';

test('monthly Markdown headings become tiles without duplicating or losing paragraphs', () => {
  const result = nowSections('<h2>The site</h2>\n<p>First paragraph.</p>\n<h2>NIKKE</h2>\n<p>Second.</p><p>Third.</p>');
  assert.deepEqual(result, [
    { title: 'The site', category: 'Making', body: '<p>First paragraph.</p>' },
    { title: 'NIKKE', category: 'Playing', body: '<p>Second.</p><p>Third.</p>' },
  ]);
});

test('future monthly topics, heading attributes, and introductory content are preserved', () => {
  const result = nowSections('<p>Intro.</p><h2 id="reading">Reading <em>lately</em></h2><p>A new topic.</p>');
  assert.equal(result[0].body, '<p>Intro.</p>');
  assert.deepEqual(result[1], { title: 'Reading lately', category: 'This month', body: '<p>A new topic.</p>' });
  assert.deepEqual(nowSections(''), []);
  assert.equal(nowSections('<p>No headings this month.</p>')[0].body, '<p>No headings this month.</p>');
});
