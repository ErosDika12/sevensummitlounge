import { useEffect, useRef } from 'react';
import { FORMATS } from './ImageCropper';

/** Client-side preview of the chosen crop, so the Admin sees the new photo before saving. */
export default function CropPreview({ file, format, crop }) {
  const ref = useRef(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = ref.current;
      if (!c) return;
      const w = 720;
      const h = Math.round(w / FORMATS[format].aspect);
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(
        img,
        crop.x * img.naturalWidth,
        crop.y * img.naturalHeight,
        crop.w * img.naturalWidth,
        crop.h * img.naturalHeight,
        0,
        0,
        w,
        h
      );
      URL.revokeObjectURL(url);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file, format, crop]);
  return <canvas ref={ref} className={`gal-edit-media gal-edit-media--${format}`} aria-label="Fotoja e re" />;
}
