import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import PrivacyPolicy from './PrivacyPolicy'
import MovingFromTVTime from './MovingFromTVTime'
import Terms from './Terms'

function renderPage(page: React.ReactElement) {
  return render(<MemoryRouter>{page}</MemoryRouter>)
}

describe('legal pages', () => {
  it('the terms set the 18+ age, zero tolerance, and the 24-hour review the App Store asks of social apps', () => {
    renderPage(<Terms />)
    expect(document.title).toContain('Terms of Use')
    expect(screen.getByText(/You must be 18 or older/)).toBeInTheDocument()
    expect(screen.getByText(/zero tolerance for objectionable content/)).toBeInTheDocument()
    expect(screen.getByText(/reviewed within 24 hours/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ravipatitarunkumar@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:ravipatitarunkumar@gmail.com',
    )
  })

  it('the privacy policy names every provider and links back to the terms', () => {
    renderPage(<PrivacyPolicy />)
    expect(document.title).toContain('Privacy Policy')
    for (const provider of ['Supabase', 'Google', 'Apple', 'GitHub', 'Trakt', 'TMDB, OMDb, TVmaze, and Movie of the Night']) {
      expect(screen.getByText(`${provider}:`)).toBeInTheDocument()
    }
    expect(screen.getByText(/sends Trakt only a show's ID/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', '/terms')
  })

  it('the TV Time page says what comes over, what does not, and what to do without an export', () => {
    renderPage(<MovingFromTVTime />)
    expect(screen.getByText('gdpr-data.zip')).toBeInTheDocument()
    expect(screen.getByText(/Movies, ratings, comments and lists don't come over/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: "If you didn't save an export" })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Get TV Box on the App Store' })).toBeInTheDocument()
    expect(screen.getByText(/isn't connected to TV Time/)).toBeInTheDocument()
  })
})
