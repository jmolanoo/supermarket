export function formatCurrency(value) {
  const num = Number(value) || 0;
  return '$' + Math.round(num).toLocaleString('es-CO');
}

export const PLACEHOLDER_IMAGE = '/images/product-placeholder.svg';

export function onImageError(event) {
  const img = event.currentTarget;
  if (img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = '1';
  img.src = PLACEHOLDER_IMAGE;
}
