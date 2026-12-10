import React from 'react'
import { Drawer } from '../ui/drawer'

/**
 * AppDrawer - canonical side drawer / bottom sheet.
 * position: right | left | bottom
 */
export default function AppDrawer({ isOpen, onClose, title, description, icon, badge, children, position = 'right', footer, maxWidth = 'max-w-3xl', className = '' }) {
  if (!isOpen) return null

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={icon}
      badge={badge}
      position={position}
      description={description}
      footer={footer}
      maxWidth={maxWidth}
      className={className}
    >
      {children}
    </Drawer>
  )
}
