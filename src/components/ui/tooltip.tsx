import * as Primitive from '@radix-ui/react-tooltip';
import type { ReactElement, ReactNode } from 'react';

export const TooltipProvider = Primitive.Provider;

// shadcn/ui composition, styled with the directory's monochrome tokens.
export function Hint({ children, content, side = 'top' }: { children: ReactElement; content: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return <Primitive.Root>
    <Primitive.Trigger asChild>{children}</Primitive.Trigger>
    <Primitive.Portal>
      <Primitive.Content className="tooltip" sideOffset={8} side={side} collisionPadding={12}>
        {content}<Primitive.Arrow className="tooltip-arrow" />
      </Primitive.Content>
    </Primitive.Portal>
  </Primitive.Root>;
}
