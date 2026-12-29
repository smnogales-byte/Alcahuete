import {
  BarcodeFormat, BinaryBitmap, DecodeHintType, HTMLCanvasElementLuminanceSource, HybridBinarizer, MultiFormatReader,
} from '@zxing/library';

const lector = new MultiFormatReader();
lector.setHints(new Map<DecodeHintType, unknown>([
  [DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.QR_CODE, BarcodeFormat.CODE_128,
    BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
  ]],
  [DecodeHintType.TRY_HARDER, true],
]));

/** Texto del QR o código de barras dibujado en el lienzo, o vacío si no se distingue ninguno. */
export function leerLienzo(lienzo: HTMLCanvasElement): string {
  try {
    return lector.decodeWithState(new BinaryBitmap(new HybridBinarizer(new HTMLCanvasElementLuminanceSource(lienzo)))).getText().trim();
  } catch {
    return '';
  }
}

/** Parte central de la foto y tamaño al que se lee. Reducirla mucho junta las barras y da códigos equivocados. */
const INTENTOS = [[0.6, 1600], [1, 1600], [1, 2400], [0.6, 1000], [0.4, 1200]];

export async function leerFoto(foto: File): Promise<string> {
  const url = URL.createObjectURL(foto);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    const { naturalWidth: w, naturalHeight: h } = imagen;
    const lienzo = document.createElement('canvas');
    for (const [parte, lado] of INTENTOS) {
      const escala = lado / (Math.max(w, h) * parte);
      lienzo.width = Math.round(w * parte * escala);
      lienzo.height = Math.round(h * parte * escala);
      lienzo.getContext('2d', { willReadFrequently: true })!
        .drawImage(imagen, w * (1 - parte) / 2, h * (1 - parte) / 2, w * parte, h * parte, 0, 0, lienzo.width, lienzo.height);
      const codigo = leerLienzo(lienzo);
      if (codigo) return codigo;
    }
    return '';
  } finally {
    URL.revokeObjectURL(url);
  }
}
