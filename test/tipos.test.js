import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const pacote = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'));

function arquivosJs(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => {
    const caminho = join(pasta, entrada.name);
    if (entrada.isDirectory()) return arquivosJs(caminho);
    return entrada.name.endsWith('.js') ? [caminho] : [];
  });
}

test('cada caminho exportado aponta para um arquivo de tipos existente', () => {
  for (const [caminho, alvo] of Object.entries(pacote.exports)) {
    if (typeof alvo === 'string') continue;
    assert.ok(alvo.types, `${caminho} sem tipos`);
    assert.ok(existsSync(join(raiz, alvo.types)), `${alvo.types} inexistente`);
  }
});

test('cada módulo de src tem a declaração correspondente em types (gerada por ferramentas/tipos.tsconfig.json)', () => {
  for (const arquivo of arquivosJs(join(raiz, 'src'))) {
    const declaracao = join(raiz, 'types', relative(join(raiz, 'src'), arquivo)).replace(/\.js$/, '.d.ts');
    assert.ok(existsSync(declaracao), `sem declaração: ${relative(raiz, declaracao)}`);
  }
});
