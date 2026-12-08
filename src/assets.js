import logo from './assets/logo.webp';
import fus from './assets/fusing.webp';
import lan from './assets/lanyard.webp';
import hol from './assets/holder.webp';
import dua from './assets/dual.webp';
import mag from './assets/magnet.webp';
import upshiftLogo from './assets/upshift.webp';

export { logo, fus, lan, hol, dua, mag, upshiftLogo };

export const imgDims = {
  [logo]: { w: 440, h: 102 },
  [fus]: { w: 474, h: 492 },
  [lan]: { w: 614, h: 753 },
  [hol]: { w: 496, h: 672 },
  [dua]: { w: 543, h: 584 },
  [mag]: { w: 584, h: 353 },
  [upshiftLogo]: { w: 220, h: 75 },
};

export const catImg = {
  'Lanyards': lan,
  'Holders': hol,
  'Machinery': fus,
  'Badges': mag,
  'ID cards': dua,
  'Raw materials': mag,
  'Printing': dua,
  'Accessories': lan,
  'Hooks': lan,
};

export const catAlt = {
  'Lanyards': 'Custom printed ID card lanyards with metal hooks',
  'Holders': 'Rigid plastic ID card holder for vertical and horizontal cards',
  'Machinery': 'Digital ID card fusing machine for bulk card production',
  'Badges': 'Custom printed pin and magnetic button badges',
  'ID cards': 'Printed PVC ID cards and dual-side insert holders',
  'Raw materials': 'Raw materials and sheets for badge and ID card making',
  'Printing': 'Custom bulk printed PVC ID cards and belts',
  'Accessories': 'ID card accessories, yoyo reels and lanyard attachments',
  'Hooks': 'Metal swivel and wire hooks for ID card lanyards',
};
