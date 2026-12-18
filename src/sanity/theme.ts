import { black, hues, white } from '@sanity/color';
import { buildTheme } from '@sanity/ui/theme';

const tint = (hex: string, title = '') => ({ hex, title });

const green = {
  50: tint('#f0fdf4', 'Brand Green 50'),
  100: tint('#dcfce7', 'Brand Green 100'),
  200: tint('#bbf7d0', 'Brand Green 200'),
  300: tint('#86efac', 'Brand Green 300'),
  400: tint('#4ade80', 'Brand Green 400'),
  500: tint('#22c55e', 'Brand Green 500'),
  600: tint('#166534', 'Brand Green 600'),
  700: tint('#14532d', 'Brand Green 700'),
  800: tint('#0d3b21', 'Brand Green 800'),
  900: tint('#0d2118', 'Brand Green 900'),
  950: tint('#07140d', 'Brand Green 950'),
};

const yellow = {
  50: tint('#fdf6e7', 'Brand Gold 50'),
  100: tint('#fbeccc', 'Brand Gold 100'),
  200: tint('#f1dfb4', 'Brand Gold 200'),
  300: tint('#e3b341', 'Brand Gold 300'),
  400: tint('#d4a72c', 'Brand Gold 400'),
  500: tint('#c8961e', 'Brand Gold 500'),
  600: tint('#a97a14', 'Brand Gold 600'),
  700: tint('#8a6410', 'Brand Gold 700'),
  800: tint('#6b4d0c', 'Brand Gold 800'),
  900: tint('#4a3508', 'Brand Gold 900'),
  950: tint('#2c1f04', 'Brand Gold 950'),
};

const gray = {
  50: tint('#f6f9f4', 'Brand Neutral 50'),
  100: tint('#eef3ee', 'Brand Neutral 100'),
  200: tint('#e4e7e3', 'Brand Neutral 200'),
  300: tint('#d2d8d3', 'Brand Neutral 300'),
  400: tint('#98a49d', 'Brand Neutral 400'),
  500: tint('#5f6c66', 'Brand Neutral 500'),
  600: tint('#3f4d45', 'Brand Neutral 600'),
  700: tint('#2a372f', 'Brand Neutral 700'),
  800: tint('#17251d', 'Brand Neutral 800'),
  900: tint('#0d1711', 'Brand Neutral 900'),
  950: tint('#07100b', 'Brand Neutral 950'),
};

export const studioTheme = buildTheme({
  palette: {
    ...hues,
    black,
    white,
    green,
    yellow,
    gray,
  },
  color: {
    base: {
      primary: { _hue: 'green' },
      positive: { _hue: 'green' },
      caution: { _hue: 'yellow' },
    },
  },
});
