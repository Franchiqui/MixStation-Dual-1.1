'use client';

'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  closeOnOverlayClick?: boolean;
  showCloseButton?: boolean;
  initialFocusRef?: React.RefObject<HTMLElement>;
  className?: string;
  overlayClassName?: string;
  panelClassName?: string;
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-[95vw] max-h-[95vh]'
};

const Modal = React.memo(function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = 'md',
  closeOnOverlayClick = true,
  showCloseButton = true,
  initialFocusRef,
  className,
  overlayClassName,
  panelClassName
}: ModalProps) {
  const [isClosing, setIsClosing] = useState(false);
  const defaultInitialFocusRef = useRef<HTMLButtonElement>(null);

  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    const timer = setTimeout(() => {
      onClose();
      setIsClosing(false);
    }, 200);
    return () => clearTimeout(timer);
  }, [onClose, isClosing]);

  const handleOverlayClick = useCallback((e: React.MouseEvent) => {
    if (closeOnOverlayClick && e.target === e.currentTarget) {
      handleClose();
    }
  }, [closeOnOverlayClick, handleClose]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, handleClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <Transition.Root show={isOpen} as={React.Fragment}>
          <Dialog
            as="div"
            className="relative z-50"
            onClose={closeOnOverlayClick ? handleClose : () => {}}
            initialFocus={initialFocusRef || defaultInitialFocusRef}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" />
            </motion.div>

            <div className="fixed inset-0 z-10 overflow-y-auto">
              <div className="flex min-h-full items-center justify-center p-4 text-center">
                <Transition.Child
                  as={React.Fragment}
                  enter="ease-out duration-300"
                  enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                  enterTo="opacity-100 translate-y-0 sm:scale-100"
                  leave="ease-in duration-200"
                  leaveFrom="opacity-100 translate-y-0 sm:scale-100"
                  leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                >
                  <Dialog.Panel
                    className={cn(
                      'relative transform overflow-hidden rounded-xl bg-gradient-to-b from-gray-900 to-gray-800 text-left shadow-2xl transition-all',
                      'border border-gray-700/50',
                      sizeClasses[size],
                      'w-full',
                      panelClassName
                    )}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className={cn('p-6', className)}>
                      {showCloseButton && (
                        <button
                          ref={defaultInitialFocusRef}
                          type="button"
                          className="absolute right-4 top-4 rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-900"
                          onClick={handleClose}
                          aria-label="Close modal"
                        >
                          <XMarkIcon className="h-5 w-5" />
                        </button>
                      )}

                      {(title || description) && (
                        <div className="mb-6">
                          {title && (
                            <Dialog.Title
                              as="h3"
                              className="text-lg font-semibold leading-6 text-white"
                            >
                              {title}
                            </Dialog.Title>
                          )}
                          {description && (
                            <Dialog.Description className="mt-2 text-sm text-gray-300">
                              {description}
                            </Dialog.Description>
                          )}
                        </div>
                      )}

                      <div className={cn(!title && !description ? 'mt-0' : '')}>
                        {children}
                      </div>
                    </div>
                  </Dialog.Panel>
                </Transition.Child>
              </div>
            </div>
          </Dialog>
        </Transition.Root>
      )}
    </AnimatePresence>
  );
});

Modal.displayName = 'Modal';

export { Modal };