import { Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { Unit } from '../../types/landlord';

interface DeleteUnitModalProps {
  unit: Unit | null;
  isRtl: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

/** Confirmation dialog shown before soft-deleting a unit from a building. */
export function DeleteUnitModal({
  unit,
  isRtl,
  onClose,
  onConfirm,
}: DeleteUnitModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!unit) return null;

  const handleClose = () => {
    if (deleting) return;
    setDeleteError(null);
    onClose();
  };

  const handleConfirm = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onConfirm(unit.id);
      onClose();
    } catch {
      setDeleteError(
        isRtl
          ? 'تعذر حذف الوحدة من قاعدة البيانات.'
          : 'Could not delete the unit from the database.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="ll-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-unit-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="delete-unit-title" className="ll-modal-title">
              {isRtl ? 'حذف الوحدة' : 'Delete Unit'}
            </h2>
            <p className="ll-modal-subtitle">
              {isRtl
                ? `هل أنت متأكد من حذف الوحدة "${unit.unitNumber}"؟`
                : `Are you sure you want to delete Unit "${unit.unitNumber}"?`}
            </p>
          </div>
          <button
            type="button"
            className="ll-modal-close"
            onClick={handleClose}
            disabled={deleting}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
          >
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {deleteError && (
          <div className="ll-alert-error" role="alert">
            {deleteError}
          </div>
        )}

        <div className="ll-modal-foot">
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={handleClose}
            disabled={deleting}
          >
            {isRtl ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            className="ll-btn-accent"
            onClick={() => void handleConfirm()}
            disabled={deleting}
          >
            <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>
              {deleting
                ? isRtl
                  ? 'جاري الحذف...'
                  : 'Deleting...'
                : isRtl
                  ? 'حذف الوحدة'
                  : 'Delete Unit'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
