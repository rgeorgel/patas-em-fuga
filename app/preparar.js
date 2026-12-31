// Copia o jogo para www/, que vai dentro do aplicativo. Os arquivos de verdade são os da raiz: não edite os de www/.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const raiz = new URL('../', import.meta.url), www = new URL('www/', import.meta.url);
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
cpSync(new URL('200.html', raiz), new URL('index.html', www));
for (const f of ['manifest.json', 'privacidade.html', 'excluir-conta.html', 'css', 'fontes', 'icones', 'js']) cpSync(new URL(f, raiz), new URL(f, www), { recursive: true });
