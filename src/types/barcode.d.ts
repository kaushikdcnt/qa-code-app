export {}

declare global {
  interface DetectedBarcodeResult {
    rawValue: string
  }

  interface NativeBarcodeDetector {
    detect(source: ImageBitmapSource | HTMLVideoElement): Promise<DetectedBarcodeResult[]>
  }

  interface NativeBarcodeDetectorConstructor {
    new (options?: { formats?: string[] }): NativeBarcodeDetector
    getSupportedFormats?: () => Promise<string[]>
  }

  interface Window {
    BarcodeDetector?: NativeBarcodeDetectorConstructor
  }
}
