const THUMBS = [
  [/prophet\s*0?8|rev2/i, 'p08.jpg'],
  [/\blead 3\b|\brack 3\b/i, 'nl3.jpg'],
  [/virus ti/i, 'virusti.jpg'],
  [/sh-?01a/i, 'sh01a_small.jpg'],
  [/andromeda/i, 'andysmall.jpg'],
  [/jp-?8000|jp-?8080/i, 'jp80x0_small.jpg'],
  [/slim phatty|little phatty/i, 'moog_small.jpg'],
  [/\blead 2x?\b|\brack 2x?\b/i, 'nl2x_small.jpg'],
];

export const bankThumb = (name) => {
  const match = THUMBS.find(([pattern]) => pattern.test(name || ''));
  return match ? `/eras/img/${match[1]}` : null;
};
