/**
 * The locale used for dates and numbers. Arabic uses Lebanese month names and
 * keeps the digits 0-9, so amounts look the same as the ones people type.
 */
export function getLocale(isRtl: boolean): string {
  return isRtl ? 'ar-LB-u-nu-latn' : 'en-GB';
}
