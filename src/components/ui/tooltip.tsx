import * as Primitive from '@radix-ui/react-tooltip';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

export const TooltipProvider = Primitive.Provider;

// shadcn/ui composition, styled with the directory's monochrome tokens.
export function Hint({ children, content, side = 'top' }: { children: ReactElement; content: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const close = () => setOpen(false);
    document.addEventListener('portfolio:navigate', close);
    window.addEventListener('blur', close);
    return () => { document.removeEventListener('portfolio:navigate', close); window.removeEventListener('blur', close); };
  }, []);
  return <Primitive.Root open={open} onOpenChange={setOpen} disableHoverableContent>
    <Primitive.Trigger asChild>{children}</Primitive.Trigger>
    <Primitive.Portal>
      <Primitive.Content className="tooltip" sideOffset={4} side={side} collisionPadding={12} hideWhenDetached>
        {content}
      </Primitive.Content>
    </Primitive.Portal>
  </Primitive.Root>;
}
