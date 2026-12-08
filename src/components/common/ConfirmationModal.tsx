import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ConfirmationModal: React.FC = () => {
  const { confirmDialog, closeConfirmDialog } = useApp();

  if (!confirmDialog.isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-md w-full p-6 overflow-hidden relative"
        >
          <button
            id="close-confirm-modal-btn"
            onClick={closeConfirmDialog}
            className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 p-1.5 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-start gap-4">
            <div
              className={`p-3 rounded-xl shrink-0 ${
                confirmDialog.isDestructive
                  ? 'bg-rose-50 text-rose-600 border border-rose-100'
                  : 'bg-stone-100 text-stone-700'
              }`}
            >
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1 pr-4">
              <h3 className="text-lg font-semibold text-stone-900 leading-snug">
                {confirmDialog.title}
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                {confirmDialog.message}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
            <button
              id="confirm-modal-cancel-btn"
              type="button"
              onClick={() => {
                confirmDialog.onCancel?.();
                closeConfirmDialog();
              }}
              className="px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
            >
              {confirmDialog.cancelText || 'Cancel'}
            </button>
            <button
              id="confirm-modal-action-btn"
              type="button"
              onClick={() => {
                confirmDialog.onConfirm();
                closeConfirmDialog();
              }}
              className={`px-4 py-2 text-sm font-medium rounded-xl text-white transition-all shadow-xs cursor-pointer ${
                confirmDialog.isDestructive
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-stone-900 hover:bg-stone-800'
              }`}
            >
              {confirmDialog.confirmText || 'Confirm'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
