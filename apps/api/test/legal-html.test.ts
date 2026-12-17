import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLegalHtml, legalPlainText } from '../src/legal-html';

test('texto legal formatado mantém a formatação permitida', () => {
 const html = cleanLegalHtml('<h2 style="text-align:center">Termo</h2><p><b>Negrito</b> e <u>sublinhado</u></p><ul><li>item</li></ul><table><tbody><tr><td colspan="2">célula</td></tr></tbody></table>');
 assert.match(html, /<h2 style="text-align:center">Termo<\/h2>/);
 assert.match(html, /<strong>Negrito<\/strong>/);
 assert.match(html, /<u>sublinhado<\/u>/);
 assert.match(html, /<td colspan="2">célula<\/td>/);
});

test('texto legal formatado remove script, eventos, estilos e links perigosos', () => {
 const html = cleanLegalHtml('<p onclick="x()" style="color:red;text-align:right">a</p><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">b</a><a href="https://ibiapina.ce.gov.br">c</a><iframe src="https://x"></iframe>');
 assert.doesNotMatch(html, /script|onclick|onerror|<img|iframe|javascript:|color/i);
 assert.match(html, /<p style="text-align:right">a<\/p>/);
 assert.match(html, /<a href="https:\/\/ibiapina.ce.gov.br" target="_blank" rel="noopener noreferrer">c<\/a>/);
});

test('versão em texto simples preserva parágrafos', () => {
 assert.equal(legalPlainText('<h2>Título</h2><p>Primeiro &amp; segundo</p><ul><li>um</li><li>dois</li></ul>'), 'Título\nPrimeiro & segundo\num\ndois');
});

test('alinhamento no formato gerado pelo editor é mantido', () => {
 assert.match(cleanLegalHtml('<h2 style="text-align: center;">Título</h2>'), /<h2 style="text-align:center">Título<\/h2>/);
});
