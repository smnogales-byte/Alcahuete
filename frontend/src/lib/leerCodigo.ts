import {
  BarcodeFormat, BinaryBitmap, DecodeHintType, GlobalHistogramBinarizer, HTMLCanvasElementLuminanceSource, HybridBinarizer,
  MultiFormatOneDReader, QRCodeReader,
} from '@zxing/library';

const PISTAS = new Map<DecodeHintType, unknown>([
  [DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.CODE_128, BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
  ]],
  [DecodeHintType.TRY_HARDER, true],
]);
const lectorQr = new QRCodeReader();
const lectorBarras = new MultiFormatOneDReader(PISTAS);
const mitad = document.createElement('canvas');

const intentar = (leer: () => string) => {
  try { return leer().trim(); } catch { return ''; }
};

/** Texto del QR o código de barras dibujado en el lienzo, o vacío si no se distingue ninguno. */
export function leerLienzo(lienzo: HTMLCanvasElement): string {
  const luz = new HTMLCanvasElementLuminanceSource(lienzo);
  // Hay QR que un método no ve aunque estén nítidos y otro sí: se prueban tres.
  return intentar(() => lectorQr.decode(new BinaryBitmap(new GlobalHistogramBinarizer(luz))).getText())
    || intentar(() => lectorQr.decode(new BinaryBitmap(new HybridBinarizer(luz))).getText())
    || intentar(() => {
      mitad.width = lienzo.width >> 1;
      mitad.height = lienzo.height >> 1;
      mitad.getContext('2d', { willReadFrequently: true })!.drawImage(lienzo, 0, 0, mitad.width, mitad.height);
      return lectorQr.decode(new BinaryBitmap(new HybridBinarizer(new HTMLCanvasElementLuminanceSource(mitad)))).getText();
    })
    || intentar(() => lectorBarras.decode(new BinaryBitmap(new HybridBinarizer(luz)), PISTAS).getText());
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
