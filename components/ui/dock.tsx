'use client';

import React, { createContext, useContext, useRef, useState, useMemo } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  AnimatePresence,
  type MotionValue,
} from 'motion/react';

export interface DockItemData {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  className?: string;
  active?: boolean;
  badge?: string | number;
  dividerAfter?: boolean;
}

interface DockContextValue {
  mouseX: MotionValue<number>;
  spring: { mass: number; stiffness: number; damping: number };
  magnification: number;
  distance: number;
  baseItemSize: number;
  position: 'bottom' | 'top';
}

const DockContext = createContext<DockContextValue | null>(null);

function useDock() {
  const context = useContext(DockContext);
  if (!context) {
    throw new Error('Dock sub-components must be rendered within a <Dock> component');
  }
  return context;
}

export interface DockProps {
  items?: DockItemData[];
  children?: React.ReactNode;
  className?: string;
  spring?: { mass: number; stiffness: number; damping: number };
  magnification?: number;
  distance?: number;
  panelHeight?: number;
  baseItemSize?: number;
  position?: 'bottom' | 'top';
  containerRef?: React.RefObject<HTMLElement | null>;
}

export function Dock({
  items,
  children,
  className = '',
  spring = { mass: 0.1, stiffness: 150, damping: 12 },
  magnification = 56,
  distance = 120,
  panelHeight = 48,
  baseItemSize = 36,
  position = 'top',
  containerRef,
}: DockProps) {
  const mouseX = useMotionValue(Infinity);

  const contextValue = useMemo(
    () => ({
      mouseX,
      spring,
      magnification,
      distance,
      baseItemSize,
      position,
    }),
    [mouseX, spring, magnification, distance, baseItemSize, position]
  );

  return (
    <DockContext.Provider value={contextValue}>
      <nav
        role="navigation"
        aria-label="Application Dock"
        className={`reactbits-dock-wrapper is-${position} ${className}`}
        style={{
          position: 'fixed',
          [position === 'top' ? 'top' : 'bottom']: '18px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000,
        }}
      >
        <motion.div
          ref={containerRef as unknown as React.RefObject<HTMLDivElement>}
          onMouseMove={(e) => mouseX.set(e.clientX)}
          onMouseLeave={() => mouseX.set(Infinity)}
          style={{ height: panelHeight }}
          className="reactbits-dock-panel"
        >
          {items && items.length > 0
            ? items.map((item, index) => (
                <DockItem
                  key={item.label || index}
                  onClick={item.onClick}
                  href={item.href}
                  active={item.active}
                  badge={item.badge}
                  className={item.className}
                >
                  <DockLabel>{item.label}</DockLabel>
                  <DockIcon>{item.icon}</DockIcon>
                </DockItem>
              ))
            : children}
        </motion.div>
      </nav>
    </DockContext.Provider>
  );
}

export interface DockItemProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  href?: string;
  active?: boolean;
  badge?: string | number;
}

export function DockItem({
  children,
  className = '',
  onClick,
  href,
  active = false,
  badge,
}: DockItemProps) {
  const itemRef = useRef<HTMLElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const { mouseX, spring, magnification, distance, baseItemSize } = useDock();

  // Dynamic distance between cursor and item center
  const mouseDistance = useTransform(mouseX, (val) => {
    if (!Number.isFinite(val) || !itemRef.current) return distance * 2;
    const rect = itemRef.current.getBoundingClientRect();
    return val - (rect.x + rect.width / 2);
  });

  // Calculate target size with bounds clamped
  const targetSize = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [baseItemSize, magnification, baseItemSize],
    { clamp: true }
  );

  const size = useSpring(targetSize, spring);

  const handleClick = (e: React.MouseEvent) => {
    if (href && href.startsWith('#')) {
      e.preventDefault();
      const targetId = href.replace('#', '');
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      } else if (targetId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    onClick?.();
  };

  const itemContent = (
    <>
      {badge !== undefined && (
        <span
          style={{
            position: 'absolute',
            top: '-2px',
            right: '-2px',
            display: 'flex',
            height: '15px',
            minWidth: '15px',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '999px',
            background: '#ef4444',
            padding: '0 3px',
            fontSize: '9px',
            fontWeight: 700,
            color: '#ffffff',
            boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          {badge}
        </span>
      )}

      {/* Render children while passing isHovered down */}
      {React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return child;
        if (child.type === DockLabel) {
          return React.cloneElement(child as React.ReactElement<{ isHovered?: boolean }>, {
            isHovered,
          });
        }
        return child;
      })}
    </>
  );

  const itemClasses = [
    'reactbits-dock-item',
    active ? 'is-active' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const sharedProps = {
    ref: itemRef as unknown as React.Ref<any>,
    style: { width: size, height: size },
    onMouseEnter: () => setIsHovered(true),
    onMouseLeave: () => setIsHovered(false),
    onClick: handleClick,
    whileTap: { scale: 0.92 },
    className: itemClasses,
  };

  if (href) {
    return (
      <motion.a href={href} aria-label="Dock navigation link" {...sharedProps}>
        {itemContent}
      </motion.a>
    );
  }

  return (
    <motion.button type="button" aria-label="Dock action button" {...sharedProps}>
      {itemContent}
    </motion.button>
  );
}

export interface DockIconProps {
  children: React.ReactNode;
  className?: string;
}

export function DockIcon({ children, className = '' }: DockIconProps) {
  return <div className={`reactbits-dock-icon ${className}`}>{children}</div>;
}

export interface DockLabelProps {
  children: React.ReactNode;
  className?: string;
  isHovered?: boolean;
}

export function DockLabel({ children, className = '', isHovered }: DockLabelProps) {
  const { position } = useDock();
  const isTop = position === 'top';

  return (
    <AnimatePresence>
      {isHovered && (
        <motion.div
          initial={{ opacity: 0, y: isTop ? -5 : 5, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: isTop ? -3 : 3, scale: 0.95 }}
          transition={{ duration: 0.12, ease: 'easeOut' }}
          className={`reactbits-dock-label ${isTop ? 'is-top' : 'is-bottom'} ${className}`}
        >
          {children}
          <span className={`reactbits-dock-label-tip ${isTop ? 'is-top' : 'is-bottom'}`} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Dock;
