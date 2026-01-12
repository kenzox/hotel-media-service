import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    isDestructive?: boolean;
    isLoading?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    isDestructive = false,
    isLoading = false
}) => {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="mt-2">
                <p className="text-sm text-gray-500">
                    {message}
                </p>
            </div>
            <div className="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3 sm:grid-flow-row-dense">
                <Button
                    variant={isDestructive ? 'danger' : 'primary'}
                    onClick={onConfirm}
                    className="w-full justify-center sm:col-start-2"
                    isLoading={isLoading}
                >
                    {confirmLabel}
                </Button>
                <Button
                    variant="secondary"
                    onClick={onClose}
                    className="mt-3 w-full justify-center sm:mt-0 sm:col-start-1"
                    disabled={isLoading}
                >
                    {cancelLabel}
                </Button>
            </div>
        </Modal>
    );
};
