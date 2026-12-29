import { EncodeHintType, QRCodeDecoderErrorCorrectionLevel, QRCodeEncoder } from '@zxing/library';

export type TipoCodigo = 'qr' | 'barras';
export type Medida = { ancho: number; alto: number };
export type Etiqueta = { nombre: string; detalle: string; codigo: string };

/** Las impresoras térmicas comunes (203 ppp) ponen 8 puntos por milímetro. Cada barra o cuadro ocupa puntos enteros para salir nítido. */
const PUNTOS = 8;
const mm = (puntos: number) => `${puntos / PUNTOS}mm`;

// Anchos de barra y espacio de los símbolos 0 a 105 de Code 128, y el de cierre.
const CODE128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 '
  + '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 '
  + '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 '
  + '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 '
  + '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 '
  + '114131 311141 411131 211412 211214 211232 2331112').split(' ');

/** Barras (true) y espacios (false) de un texto en Code 128. Los números seguidos se juntan de dos en dos para que salga más corto. */
export function code128(texto: string): boolean[] | null {
  if (!/^[ -~]+$/.test(texto)) return null; // tildes y ñ no existen en Code 128
  const valores: number[] = [];
  let i = 0;
  let enPares = false;
  while (i < texto.length) {
    const numeros = /^\d*/.exec(texto.slice(i))![0].length;
    const convienePares: boolean = enPares ? numeros >= 2 : numeros >= 4 && numeros % 2 === 0;
    if (valores.length === 0) valores.push(convienePares ? 105 : 104);
    else if (convienePares !== enPares) valores.push(convienePares ? 99 : 100);
    enPares = convienePares;
    if (enPares) { valores.push(Number(texto.slice(i, i + 2))); i += 2; }
    else { valores.push(texto.charCodeAt(i) - 32); i += 1; }
  }
  valores.push(valores.reduce((suma, v, pos) => suma + v * Math.max(pos, 1), 0) % 103, 106);
  return valores.flatMap((v) => [...CODE128[v]].flatMap((ancho, pos) => Array<boolean>(Number(ancho)).fill(pos % 2 === 0)));
}

function cuadrosQr(texto: string): boolean[][] {
  const matriz = QRCodeEncoder.encode(texto, QRCodeDecoderErrorCorrectionLevel.M, new Map([[EncodeHintType.CHARACTER_SET, 'UTF-8']])).getMatrix();
  return Array.from({ length: matriz.getHeight() }, (_, y) => Array.from({ length: matriz.getWidth() }, (_, x) => matriz.get(x, y) === 1));
}

const escapar = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Une los cuadros negros seguidos de una fila para que no queden rayas blancas entre ellos. */
const trazos = (fila: boolean[], y: number, alto: number) => {
  let d = '';
  for (let x = 0; x < fila.length; x++) {
    if (!fila[x]) continue;
    const desde = x;
    while (fila[x + 1]) x++;
    d += `M${desde} ${y}h${x - desde + 1}v${alto}h${desde - x - 1}z`;
  }
  return d;
};

/** Puntos de la barra más fina. Con 0 no cabe y con 1 muchos lectores fallan. */
export function grosorDeBarra(codigo: string, { ancho }: Medida): number {
  const barras = code128(codigo);
  return barras ? Math.min(3, Math.floor((ancho * PUNTOS) / (barras.length + 20))) : 0;
}

export function problemaDe(codigo: string, tipo: TipoCodigo, medida: Medida): string | null {
  if (tipo === 'qr') return null;
  if (!code128(codigo)) return 'tiene tildes o ñ, que el código de barras no admite';
  if (grosorDeBarra(codigo, medida) < 2) return 'es muy largo para un código de barras en esta etiqueta';
  return null;
}

function dibujar({ nombre, detalle, codigo }: Etiqueta, tipo: TipoCodigo, { ancho, alto }: Medida): string {
  const textos = `<b>${escapar(nombre)}</b>${detalle ? `<span${detalle.length > 22 ? ' class="largo"' : ''}>${escapar(detalle)}</span>` : ''}`;
  if (tipo === 'qr') {
    const cuadros = cuadrosQr(codigo);
    const lado = cuadros.length;
    const punto = Math.max(1, Math.floor((Math.min(alto - 1, ancho / 2) * PUNTOS) / (lado + 8)));
    const borde = punto * 4; // blanco que el lector necesita alrededor
    const arriba = Math.round((alto * PUNTOS - lado * punto) / 2);
    return `<svg viewBox="0 0 ${lado} ${lado}" style="left:${mm(borde)};top:${mm(arriba)};width:${mm(lado * punto)};height:${mm(lado * punto)}"><path d="${cuadros.map((f, y) => trazos(f, y, 1)).join('')}"/></svg>`
      + `<div class="lado" style="left:${mm(borde * 2 + lado * punto)}">${textos}<i>${escapar(codigo)}</i></div>`;
  }
  const barras = code128(codigo) || [];
  const punto = Math.max(1, grosorDeBarra(codigo, { ancho, alto }));
  const izquierda = Math.round((ancho * PUNTOS - barras.length * punto) / 2);
  return `<div class="arriba">${textos}</div>`
    + `<svg viewBox="0 0 ${barras.length} 1" preserveAspectRatio="none" style="left:${mm(izquierda)};top:${mm(Math.round(alto * PUNTOS * 0.42))};width:${mm(barras.length * punto)};height:${mm(Math.round(alto * PUNTOS * 0.38))}"><path d="${trazos(barras, 0, 1)}"/></svg>`
    + `<i class="abajo">${escapar(codigo)}</i>`;
}

/** Página aparte, con una etiqueta por hoja del tamaño del rollo. No depende de los estilos del programa ni del papel A4 del catálogo. */
export function paginaDeEtiquetas(filas: { etiqueta: Etiqueta; cantidad: number }[], tipo: TipoCodigo, medida: Medida): string {
  const { ancho, alto } = medida;
  const letra = Math.min(alto * 0.115, ancho * 0.075);
  const cuerpo = filas.map(({ etiqueta, cantidad }) => `<section>${dibujar(etiqueta, tipo, medida)}</section>`.repeat(cantidad)).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiquetas</title><style>
@page{size:${ancho}mm ${alto}mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff;color:#000}
section{position:relative;width:${ancho}mm;height:${alto - 0.1}mm;overflow:hidden;break-after:page;break-inside:avoid;font:${letra}mm/1.15 Arial,Helvetica,sans-serif}
section:last-child{break-after:auto}
svg{position:absolute;display:block;shape-rendering:crispEdges}
b,span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
span{margin-top:.25em}
.largo{font-size:.75em}
i{font-style:normal;font-size:.8em;overflow-wrap:anywhere}
.lado{position:absolute;top:0;right:1.5mm;height:100%;display:flex;flex-direction:column;justify-content:center}
.lado i{margin-top:.5em}
.arriba{position:absolute;left:1.5mm;right:1.5mm;top:0;height:40%;display:flex;flex-direction:column;justify-content:center;text-align:center}
.arriba b,.arriba span{-webkit-line-clamp:1}
.abajo{position:absolute;left:0;right:0;top:82%;text-align:center}
</style></head><body>${cuerpo}</body></html>`;
}

export function imprimirEtiquetas(pagina: string) {
  const marco = document.createElement('iframe');
  marco.setAttribute('aria-hidden', 'true');
  marco.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  marco.onload = () => {
    const ventana = marco.contentWindow!;
    ventana.addEventListener('afterprint', () => setTimeout(() => marco.remove(), 500), { once: true });
    ventana.focus();
    ventana.print();
  };
  marco.srcdoc = pagina;
  document.body.appendChild(marco);
}
