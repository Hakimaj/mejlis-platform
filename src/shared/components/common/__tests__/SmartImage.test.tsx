import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { resolvedLanguage: 'en', language: 'en' } }),
}));
import { SmartImage } from '../SmartImage';
import { SmartImageGallery } from '../SmartImageGallery';

describe('SmartImage', () => {
  it('shows a local subject fallback when an image URL fails and reserves its aspect ratio', () => {
    const { container } = render(<SmartImage src="https://broken.example.test/image.jpg" kind="mosque" alt="Mosque illustration" />);
    const remote = screen.getByAltText('Mosque illustration');
    expect(remote).toHaveAttribute('loading', 'lazy');
    expect(remote).toHaveAttribute('decoding', 'async');
    fireEvent.error(remote);
    const fallback = screen.getByAltText('Mosque illustration');
    expect(fallback.getAttribute('src')).toBe('/media/fallbacks/mosque.svg');
    expect(container.querySelector('figure')?.getAttribute('style')).toContain('aspect-ratio');
  });

  it('supports keyboard navigation and Escape in the photo lightbox', () => {
    render(<SmartImageGallery images={['data:image/svg+xml,<svg/>', 'data:image/svg+xml,<svg><circle/></svg>']} kind="mosque" />);
    const trigger = screen.getByRole('button', { name: 'media.openGallery' });
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
