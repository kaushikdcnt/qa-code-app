import { BarcodeDetector, prepareZXingModule, type BarcodeFormat } from 'barcode-detector/ponyfill'
// Bundle the ZXing WebAssembly file with the app so scanning works offline
// (by default the library would download it from a CDN).
import zxingWasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? zxingWasmUrl : prefix + path),
  },
})

const barcodeFormats: BarcodeFormat[] = [
  'qr_code', 'code_128', 'code_39', 'code_93', 'ean_13', 'ean_8', 'itf',
  'upc_a', 'upc_e', 'codabar', 'data_matrix', 'aztec', 'pdf417',
]

/**
 * Works in every modern browser (Chrome/Edge on Windows have no native
 * BarcodeDetector, so this uses the ZXing-based implementation everywhere).
 */
export function createBarcodeDetector() {
  return new BarcodeDetector({ formats: barcodeFormats })
}
