import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function useQr(value, size = 240) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    if (!value) {
      setSrc('');
      return undefined;
    }
    QRCode.toDataURL(String(value), {
      margin: 1,
      width: size,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then((url) => alive && setSrc(url))
      .catch(() => alive && setSrc(''));
    return () => {
      alive = false;
    };
  }, [value, size]);
  return src;
}

export function QrImage({ value, size = 160, className, alt = 'QR code' }) {
  const src = useQr(value, Math.max(200, size * 2));
  if (!src) {
    return <span className="qr-skeleton" style={{ width: size, height: size }} aria-label="Generating QR" />;
  }
  return <img src={src} width={size} height={size} className={className} alt={alt} />;
}