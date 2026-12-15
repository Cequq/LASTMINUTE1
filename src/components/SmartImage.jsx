import { useState } from 'react';

// Зураг «лого/icon» уу (цагаан, нэгэн жигд дэвсгэртэй) эсвэл гэрэл зураг уу гэдгийг
// булангийн пикселээр нь автоматаар таньж, хоёуланд нь тансаг харагдах загвар өгнө.
// Лого: хар дэвсгэр дээр цагаан шугам болж голлоно (dark горимд invert + screen).
// Гэрэл зураг: хар-цагаан, хулганаар заахад өнгөтэй болно.
function detectLogo(img) {
  try {
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 24, 24);
    const pts = [[1, 1], [22, 1], [1, 22], [22, 22], [12, 1], [1, 12], [22, 12], [12, 22]];
    const px = pts.map(([x, y]) => ctx.getImageData(x, y, 1, 1).data);
    const light = px.filter(([r, g, b, a]) => a < 20 || (r > 205 && g > 205 && b > 205 && Math.max(r, g, b) - Math.min(r, g, b) < 25));
    return light.length >= 6;
  } catch {
    return false; // CORS гэх мэт үед гэрэл зураг гэж үзнэ
  }
}

export default function SmartImage({ src, alt = '', logoClass = '', photoClass = '', color = false }) {
  const [logo, setLogo] = useState(null);
  const [cors, setCors] = useState(true); // CORS зөвшөөрөөгүй гадаад зураг бол энгийнээр дахин ачаална
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      crossOrigin={cors ? 'anonymous' : undefined}
      onLoad={(e) => setLogo(cors ? detectLogo(e.currentTarget) : false)}
      onError={() => { if (cors) setCors(false); else setLogo(false); }}
      className={`transition-[filter,transform,opacity] duration-700 ${logo === null ? 'opacity-0' : ''} ${
        logo
          ? `absolute inset-0 m-auto object-contain grayscale mix-blend-multiply opacity-80 group-hover:opacity-100 group-hover:scale-105 dark:invert dark:mix-blend-screen ${logoClass}`
          : `absolute inset-0 h-full w-full object-cover ${color ? 'group-hover:scale-[1.06]' : 'grayscale group-hover:scale-[1.04] group-hover:grayscale-0'} ${photoClass}`
      }`}
    />
  );
}
