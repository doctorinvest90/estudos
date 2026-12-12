// O motor da página contra projecao() do motor.py do estudo, os números que o PDF publica (§04 e §08)
// e os presets em cima do passo de cada controle: o navegador arredonda o .value de um range, e o
// muro.js devolve a simulação a partir dele.
// Uso: node .test/tijolo-cota-cdi-paridade.test.mjs (casos: estudo/paridade_casos.py na pasta do reel de 12/12/2026)
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../tijolo-cota-cdi/index.html", import.meta.url), "utf8");
const motor = html.match(/<script id="motor">([\s\S]*?)<\/script>/)[1];
const { projecao, PADRAO, PRESETS } = new Function(`${motor}; return {projecao,PADRAO,PRESETS};`)();
const { padrao, casos } = JSON.parse(readFileSync(new URL("./tijolo-cota-cdi-casos.json", import.meta.url), "utf8"));

assert.deepEqual(PADRAO, padrao, "premissas de partida");
for (const { entrada, esperado } of casos) {
  const r = projecao({ ...PADRAO, ...entrada });
  for (const [k, v] of Object.entries(esperado))
    assert.ok(Math.abs(r[k] - v) <= 1e-9 * Math.max(1, Math.abs(v)), `${k}: python=${v} js=${r[k]} em ${JSON.stringify(entrada)}`);
}

const pct = (v, c) => (v * 100).toFixed(c);
const be = nome => pct(projecao({ ...PADRAO, ...PRESETS[nome] }).be_rf, 1);
assert.deepEqual(["Juro real de 4%", "Referência do estudo", "Juro real de 7%", "Holding (aluguel a 11,33%)"].map(be), ["5.3", "7.3", "8.3", "6.3"], "§08 do PDF");
assert.equal(pct(projecao(PADRAO).yield_liq, 2), "3.56", "§04 do PDF");

const CT = new Function(`${html.match(/const CT=\[[\s\S]*?\]\];/)[0]} return CT;`)().filter(c => c.length > 1);
let fora = [];
for (const [nome, p] of Object.entries(PRESETS)) for (const [k, , mn, , st] of CT) {
  const n = ({ ...PADRAO, ...p }[k] - mn) / st;
  if (Math.abs(n - Math.round(n)) > 1e-6) fora.push(`${nome}: ${k}`);
}
// vacância = 1/24 não cabe em passo nenhum; é a mesma em todo preset, então o muro.js nunca a devolve arredondada.
assert.deepEqual([...new Set(fora.map(f => f.split(": ")[1]))], ["vacancia"], fora.join(" | "));
console.log(`paridade OK — ${casos.length} casos × ${Object.keys(casos[0].esperado).length} números, §04 e §08 do PDF e presets no passo`);
