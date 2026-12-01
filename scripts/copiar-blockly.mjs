// Copia do node_modules para vendor/blockly/ so os arquivos que o site usa.
// Assim o site nao depende de CDN. Rodar com: npm run vendor
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origem = join(raiz, 'node_modules', 'blockly');
const destino = join(raiz, 'vendor', 'blockly');

// origem -> destino (LICENSE vira LICENSE.txt para o navegador mostrar em vez de baixar)
const arquivos = {
  'blockly_compressed.js': 'blockly_compressed.js', // nucleo do Blockly
  'blocks_compressed.js': 'blocks_compressed.js', // blocos prontos (procedimentos)
  'msg/pt-br.js': 'msg/pt-br.js', // textos do Blockly em portugues
  LICENSE: 'LICENSE.txt', // Apache 2.0
};

rmSync(destino, { recursive: true, force: true });
mkdirSync(join(destino, 'msg'), { recursive: true });

for (const [de, para] of Object.entries(arquivos)) {
  cpSync(join(origem, de), join(destino, para));
}
// Icones, cursores e sons usados pela area de blocos.
cpSync(join(origem, 'media'), join(destino, 'media'), { recursive: true });

const { version } = JSON.parse(readFileSync(join(origem, 'package.json'), 'utf8'));
writeFileSync(
  join(destino, 'VERSAO.txt'),
  `Blockly ${version} (https://github.com/RaspberryPiFoundation/blockly)\n` +
    'Licenca: Apache 2.0 (ver LICENSE.txt). Copiado de node_modules por scripts/copiar-blockly.mjs.\n',
);

console.log(`Blockly ${version} copiado para vendor/blockly/`);
