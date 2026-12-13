/**
 * Tiny stand-in for `react-native` used by unit tests. Only the pieces the
 * pure modules touch are provided.
 */
export const Platform = {
  OS: 'android' as const,
  select: <T,>(options: { android?: T; ios?: T; default?: T; native?: T }): T | undefined =>
    options.android ?? options.default ?? options.native ?? options.ios,
};

export const StyleSheet = {
  create: <T,>(styles: T): T => styles,
  hairlineWidth: 1,
  absoluteFill: {},
  absoluteFillObject: {},
};
