import { render, screen, fireEvent } from '@testing-library/react';
import { WelcomeCard } from './welcome-card';

describe('features/welcome-card', () => {
  describe('when rendering with required props', () => {
    it('displays title and description', () => {
      render(
        <WelcomeCard
          title="Welcome"
          description="This is a test description"
        />
      );

      expect(screen.getByText('Welcome')).toBeInTheDocument();
      expect(screen.getByText('This is a test description')).toBeInTheDocument();
    });

    it('has correct displayName', () => {
      expect(WelcomeCard.displayName).toBe('WelcomeCard');
    });
  });

  describe('when onGetStarted callback is provided', () => {
    it('renders action buttons', () => {
      const handleGetStarted = jest.fn();

      render(
        <WelcomeCard
          title="Welcome"
          description="Test"
          onGetStarted={handleGetStarted}
        />
      );

      expect(screen.getByRole('button', { name: /get started/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /learn more/i })).toBeInTheDocument();
    });

    it('calls onGetStarted when button clicked', () => {
      const handleGetStarted = jest.fn();

      render(
        <WelcomeCard
          title="Welcome"
          description="Test"
          onGetStarted={handleGetStarted}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /get started/i }));
      expect(handleGetStarted).toHaveBeenCalledTimes(1);
    });
  });

  describe('when onGetStarted callback is not provided', () => {
    it('does not render action buttons', () => {
      render(<WelcomeCard title="Welcome" description="Test" />);

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
