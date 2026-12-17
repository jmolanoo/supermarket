import { formatCurrency, onImageError } from '../../utils/formatCurrency';

export default function InventoryTable({
  variants,
  onOpenStock,
  onOpenOffer,
  onOpenEdit,
  onOpenDelete,
}) {
  return (
    <div className="table-responsive">
      <table className="table table-hover mb-0 align-middle small">
        <thead className="table-light">
          <tr>
            <th>Imagen</th>
            <th>Producto</th>
            <th>Categoría</th>
            <th>Proveedor</th>
            <th>Tamaño</th>
            <th>Precio</th>
            <th>Oferta</th>
            <th className="text-center">Vendidos</th>
            <th className="text-center">Stock</th>
            <th className="text-end">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {variants.map((variant) => {
            const stockClass =
              variant.stock === 0
                ? 'bg-danger'
                : variant.stock < 10
                  ? 'bg-warning text-dark'
                  : 'bg-success-subtle text-success';
            return (
              <tr key={variant.id}>
                <td>
                  <img
                    src={variant.image}
                    loading="lazy"
                    onError={onImageError}
                    className="rounded border bg-white p-1"
                    style={{ width: '46px', height: '46px', objectFit: 'contain' }}
                    alt={variant.productName}
                  />
                </td>
                <td className="fw-bold text-dark">{variant.productName}</td>
                <td>{variant.categoryName}</td>
                <td className="text-muted">{variant.supplierName || 'Sin proveedor'}</td>
                <td>{variant.size}</td>
                <td>{formatCurrency(variant.price)}</td>
                <td>
                  {variant.offerPrice !== null && variant.offerPrice !== undefined ? (
                    <div className="d-flex align-items-center gap-1">
                      <span className="fw-bold text-success">{formatCurrency(variant.offerPrice)}</span>
                      {variant.discountPercent && (
                        <span
                          className="badge rounded-pill"
                          style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}
                        >
                          -{variant.discountPercent}%
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="text-center">
                  <span className="badge rounded-pill bg-secondary text-dark">
                    {variant.unitsSold || 0} uds
                  </span>
                </td>
                <td className="text-center">
                  <span className={`badge rounded-pill ${stockClass}`}>{variant.stock}</span>
                </td>
                <td className="text-end">
                  <div className="d-inline-flex gap-1">
                    <button
                      className="btn btn-primary btn-sm"
                      type="button"
                      title="Ajustar stock"
                      aria-label="Ajustar stock"
                      onClick={() => onOpenStock(variant)}
                    >
                      <i className="bi bi-box" />
                    </button>
                    {onOpenOffer && (
                      <button
                        className="btn btn-outline-success btn-sm"
                        type="button"
                        title="Gestionar oferta"
                        aria-label="Gestionar oferta"
                        onClick={() => onOpenOffer(variant)}
                      >
                        <i className="bi bi-tag" />
                      </button>
                    )}
                    <button
                      className="btn btn-info btn-sm"
                      type="button"
                      title="Editar"
                      aria-label="Editar"
                      onClick={() => onOpenEdit(variant)}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      type="button"
                      title="Eliminar"
                      aria-label="Eliminar"
                      onClick={() => onOpenDelete(variant)}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
