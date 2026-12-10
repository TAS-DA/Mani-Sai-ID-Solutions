import logo from './assets/logo.webp';
import upshiftLogo from './assets/upshift.webp';

export { logo, upshiftLogo };

export const imgDims = {
  [logo]: { w: 440, h: 102 },
  [upshiftLogo]: { w: 220, h: 75 },
};

const slug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function productImg(product) {
  return `/Products-img/${slug(product.category)}/${slug(product.name)}.webp`;
}

export function productAlt(product) {
  return `${product.name} — ${product.category}`;
}
