import { EncodeHintType, QRCodeDecoderErrorCorrectionLevel, QRCodeEncoder } from '@zxing/library';

/** Lado del QR en cuadros y el trazo de sus cuadros negros, para dibujarlo como SVG. */
export function trazoQr(texto: string): { lado: number; trazo: string } {
  const matriz = QRCodeEncoder.encode(texto, QRCodeDecoderErrorCorrectionLevel.M, new Map([[EncodeHintType.CHARACTER_SET, 'UTF-8']])).getMatrix();
  const lado = matriz.getWidth();
  let trazo = '';
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      if (matriz.get(x, y) !== 1) continue;
      const desde = x;
      while (x + 1 < lado && matriz.get(x + 1, y) === 1) x++;
      trazo += `M${desde} ${y}h${x - desde + 1}v1h${desde - x - 1}z`;
    }
  }
  return { lado, trazo };
}
