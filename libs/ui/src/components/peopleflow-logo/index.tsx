import * as React from 'react';
import { Building2 } from 'lucide-react';
import { cn } from '../../utils';

/**
 * PeopleFlow logo component
 * Reusable branded logo with icon and text
 */
export interface PeopleFlowLogoProps {
  /** URL to link to when clicked */
  href?: string;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Additional CSS classes */
  className?: string;
  /** Whether the logo should be clickable */
  clickable?: boolean;
}

const sizeConfig = {
  sm: {
    icon: 'h-5 w-5',
    text: 'text-lg',
  },
  md: {
    icon: 'h-6 w-6',
    text: 'text-xl',
  },
  lg: {
    icon: 'h-8 w-8',
    text: 'text-2xl',
  },
};

export const PeopleFlowLogo = React.forwardRef<
  HTMLAnchorElement | HTMLDivElement,
  Readonly<PeopleFlowLogoProps>
>(({ href, size = 'md', className, clickable = true }, ref) => {
  const config = sizeConfig[size];

  const content = (
    <>
      <Building2 className={cn(config.icon, 'text-primary group-hover:scale-110 transition-transform')} />
      <span className={cn(config.text, 'font-bold text-foreground group-hover:text-primary transition-colors')}>
        PeopleFlow
      </span>
    </>
  );

  if (clickable && href) {
    return (
      <a
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        className={cn('flex items-center gap-2 group', className)}
      >
        {content}
      </a>
    );
  }

  return (
    <div
      ref={ref as React.Ref<HTMLDivElement>}
      className={cn('flex items-center gap-2', className)}
    >
      {content}
    </div>
  );
});

PeopleFlowLogo.displayName = 'PeopleFlowLogo';
