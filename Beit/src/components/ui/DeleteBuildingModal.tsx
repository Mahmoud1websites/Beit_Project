import { Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { parseApiError } from '../../services/apiError';
import type { Building } from '../../types/landlord';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';

interface DeleteBuildingModalProps {
  building: Building | null;
  isRtl: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

export function DeleteBuildingModal({
  building,
  isRtl,
  onClose,
  onConfirm,
}: DeleteBuildingModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!building) return null;

  const handleClose = () => {
    if (deleting) return;
    setDeleteError(null);
    onClose();
  };

  const handleConfirm = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onConfirm(building.id);
      onClose();
    } catch (err) {
      setDeleteError(parseApiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ModalBackdrop onClose={handleClose} busy={deleting}>
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-building-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="delete-building-title" className="ll-modal-title">
              {isRtl ? 'حذف هذا المبنى؟' : 'Delete this building?'}
            </h2>
            <p className="ll-modal-subtitle">
              {isRtl
                ? `سيُحذف ${building.name}. لا يمكن التراجع عن ذلك.`
                : `${building.name} will be deleted. This can't be undone.`}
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
            className="ll-btn-danger"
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
                  ? 'حذف المبنى'
                  : 'Delete building'}
            </span>
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
