import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import App from '../App';
import { SITE_AUTH_STORAGE_KEY, SITE_ACCESS_PASSWORD_HASH } from '../constants';

describe('App Concluded Close-Out Screen & Read-Only Archive Lockdown', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
  });

  it('requires site password gate first before showing the Close-Out Screen', () => {
    render(<App />);

    expect(screen.getByPlaceholderText(/Enter Event Password/i)).toBeInTheDocument();
    expect(screen.queryByText('Thank You for Walking With Us!')).not.toBeInTheDocument();
  });

  it('shows Close-Out Screen after site password unlock and keeps step logger & admin controls locked down', () => {
    localStorage.setItem(SITE_AUTH_STORAGE_KEY, SITE_ACCESS_PASSWORD_HASH);
    render(<App />);

    expect(screen.getByText('Thank You for Walking With Us!')).toBeInTheDocument();
    expect(screen.getByText('160.6M')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /View Archive Leaderboards/i })).toBeInTheDocument();
    expect(screen.queryByText('Roster & Daily Step Logger')).not.toBeInTheDocument();
    expect(screen.queryByText('Host & Admin Portal')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Admin Reset/i })).not.toBeInTheDocument();
  });

  it('allows read-only Team, Individual, and Weekly Archive Leaderboards while blocking step logging and edits', () => {
    localStorage.setItem(SITE_AUTH_STORAGE_KEY, SITE_ACCESS_PASSWORD_HASH);
    const { container } = render(<App />);

    // Enter Read-Only Archive Leaderboards
    fireEvent.click(screen.getByRole('button', { name: /View Archive Leaderboards/i }));

    // Read-only archive banner is visible
    expect(screen.getByText(/Read-Only Archive Leaderboards/i)).toBeInTheDocument();

    // Only leaderboard tabs are shown in compact 2-column mobile nav
    const navEl = container.querySelector('nav');
    expect(navEl).not.toBeNull();
    expect(navEl?.className).toContain('grid-cols-2');
    expect(navEl?.className).toContain('sm:flex');

    expect(screen.getByRole('button', { name: /Team Leaderboard/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Individual Leaderboard/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Weekly Leaderboard/i })).toBeInTheDocument();

    // Step logging, Race Dashboard, FAQ, Host Admin Portal, and Admin Reset are completely locked out
    expect(screen.queryByRole('button', { name: /Log My Steps/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Race Dashboard/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /FAQ & Guide/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Roster & Daily Step Logger')).not.toBeInTheDocument();
    expect(screen.queryByText('Host & Admin Portal')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Admin Reset/i })).not.toBeInTheDocument();

    // Switching to Individual Leaderboard stays in archive mode
    fireEvent.click(screen.getByRole('button', { name: /Individual Leaderboard/i }));
    expect(screen.getByText(/Read-Only Archive Leaderboards/i)).toBeInTheDocument();

    // Returning to Close-Out Screen works
    fireEvent.click(screen.getByRole('button', { name: /Return to Close-Out Screen/i }));
    expect(screen.getByText('Thank You for Walking With Us!')).toBeInTheDocument();
  });
});

