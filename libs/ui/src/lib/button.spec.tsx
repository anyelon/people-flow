import { render, screen } from '@testing-library/react';
import { Button } from './button';

describe('ui/button', () => {
  describe('when rendering with default props', () => {
    it('renders button with default variant', () => {
      render(<Button>Click me</Button>);

      const button = screen.getByRole('button', { name: /click me/i });
      expect(button).toBeInTheDocument();
    });

    it('applies correct displayName', () => {
      expect(Button.displayName).toBe('Button');
    });
  });

  describe('when using different variants', () => {
    it('renders destructive variant correctly', () => {
      render(<Button variant="destructive">Delete</Button>);

      const button = screen.getByRole('button', { name: /delete/i });
      expect(button).toBeInTheDocument();
    });

    it('renders outline variant correctly', () => {
      render(<Button variant="outline">Outline</Button>);

      const button = screen.getByRole('button', { name: /outline/i });
      expect(button).toBeInTheDocument();
    });
  });

  describe('when using different sizes', () => {
    it('renders small size correctly', () => {
      render(<Button size="sm">Small</Button>);

      const button = screen.getByRole('button', { name: /small/i });
      expect(button).toBeInTheDocument();
    });

    it('renders large size correctly', () => {
      render(<Button size="lg">Large</Button>);

      const button = screen.getByRole('button', { name: /large/i });
      expect(button).toBeInTheDocument();
    });
  });

  describe('when using asChild prop', () => {
    it('renders Slot component instead of button', () => {
      render(
        <Button asChild>
          <a href="/test">Link</a>
        </Button>
      );

      const link = screen.getByRole('link', { name: /link/i });
      expect(link).toBeInTheDocument();
    });
  });
});
