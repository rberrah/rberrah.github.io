// Presentation only: keep reference data, search keys and PK metric identifiers unchanged.
/** @param {string | null | undefined} value */
export function formatAucInterval(value) {
  return typeof value === 'string' ? value.replace(/(AUC[₀-₉]+)[–−-](?=[₀-₉])/g, '$1₋') : value;
}
