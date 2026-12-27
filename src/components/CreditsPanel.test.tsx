import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import CreditsPanel from './CreditsPanel'

describe('CreditsPanel', () => {
  it('links every data source and carries the notices TMDB and Trakt ask for', () => {
    render(
      <MemoryRouter>
        <CreditsPanel onClose={vi.fn()} />
      </MemoryRouter>,
    )
    for (const source of ['TMDB', 'JustWatch', 'TVmaze', 'the OMDb API', 'Trakt', 'Movie of the Night']) {
      expect(screen.getByRole('link', { name: source })).toHaveAttribute('href', expect.stringContaining('https://'))
    }
    expect(screen.getByText(/uses the TMDB API but is not endorsed or certified by TMDB/)).toBeInTheDocument()
    expect(screen.getByText(/TV Box uses Trakt but is not endorsed or certified by Trakt/)).toBeInTheDocument()
  })
})
