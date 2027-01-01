import test from 'node:test';
import assert from 'node:assert/strict';
import { nowSections } from '../lib/now.js';

test('monthly Markdown headings become tiles without duplicating or losing paragraphs', () => {
  const result = nowSections('<h2>The site</h2>\n<p>First paragraph.</p>\n<h2>NIKKE</h2>\n<p>Second.</p><p>Third.</p>');
  assert.deepEqual(result, [
    { title: 'The site', titleHtml: 'The site', body: '<p>First paragraph.</p>' },
    { title: 'NIKKE', titleHtml: 'NIKKE', body: '<p>Second.</p><p>Third.</p>' },
  ]);
});

test('future monthly topics, heading attributes, and introductory content are preserved', () => {
  const result = nowSections('<p>Intro.</p><h2 id="reading">Reading <em>lately</em></h2><p>A new topic.</p>');
  assert.equal(result[0].body, '<p>Intro.</p>');
  assert.deepEqual(result[1], { title: 'Reading lately', titleHtml: 'Reading <em>lately</em>', body: '<p>A new topic.</p>' });
  assert.deepEqual(nowSections(''), []);
  assert.equal(nowSections('<p>No headings this month.</p>')[0].body, '<p>No headings this month.</p>');
});

test('rendered headings preserve Markdown entities without decoding or double escaping', () => {
  const result = nowSections('<h2>Code &amp; games &lt;3</h2><p>Body.</p><h2>A &quot;quote&quot; &#8212; <em>lately</em></h2><p>More.</p>');
  assert.equal(result[0].titleHtml, 'Code &amp; games &lt;3');
  assert.equal(result[1].titleHtml, 'A &quot;quote&quot; &#8212; <em>lately</em>');
});
