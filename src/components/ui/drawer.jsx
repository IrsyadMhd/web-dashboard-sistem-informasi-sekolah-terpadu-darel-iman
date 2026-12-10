import React from 'react'
import PropTypes from 'prop-types'
import AppModal from '../app/AppModal'

/**
 * Drawer - diharmonisasi ke AppModal HeroUI terpusat agar seluruh panel detail,
 * notifikasi, diskusi, dan lampiran tampil konsisten sebagai modal tengah.
 */
export function Drawer({
  isOpen,
  onClose,
  title,
  description,
  icon = null,
  badge = null,
  children,
  footer,
  maxWidth = 'max-w-3xl',
  className = '',
}) {
  if (!isOpen) return null

  return (
    <AppModal
      isOpen={Boolean(isOpen)}
      onClose={onClose}
      title={title}
      description={description}
      icon={icon}
      badge={badge}
      maxWidth={maxWidth}
      zIndex={90}
      className={className}
      footer={footer}
    >
      {children}
    </AppModal>
  )
}

Drawer.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.node,
  description: PropTypes.node,
  icon: PropTypes.elementType,
  badge: PropTypes.node,
  children: PropTypes.node,
  position: PropTypes.oneOf(['right', 'left', 'bottom', 'top']),
  footer: PropTypes.node,
  maxWidth: PropTypes.string,
  className: PropTypes.string,
}

export default Drawer
