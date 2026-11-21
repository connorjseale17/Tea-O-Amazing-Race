import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import EventConcludedPage from '../components/EventConcludedPage';

describe('EventConcludedPage Component', () => {
  it('renders the celebratory thank you message, 1st FY27 title, and Until next time sign-off', () => {
    render(<EventConcludedPage />);

    expect(screen.getAllByText(/1st/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/FY27/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Stepathon/i).length).toBeGreaterThan(0);
    expect(screen.getByText('Thank You for Walking With Us!')).toBeInTheDocument();
    expect(screen.getByText(/Event Concluded • October 19 – November 18, 2026/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Until next time/i).length).toBeGreaterThan(0);
  });

  it('renders final FY27 milestones reached without mentioning teams', () => {
    render(<EventConcludedPage />);

    expect(screen.getByText('160.6M')).toBeInTheDocument();
    expect(screen.getByText('Steps Logged')).toBeInTheDocument();
    expect(screen.getByText('80,283')).toBeInTheDocument();
    expect(screen.getByText('Miles Walked')).toBeInTheDocument();
    expect(screen.getByText('964')).toBeInTheDocument();
    expect(screen.getByText('Participants')).toBeInTheDocument();
    expect(screen.getByText('16,995')).toBeInTheDocument();
    expect(screen.getByText('Step Logs')).toBeInTheDocument();
    expect(screen.queryByText(/^Teams$/i)).not.toBeInTheDocument();
  });

  it('renders feedback link and read-only archive leaderboards cards', () => {
    render(<EventConcludedPage />);

    expect(screen.getByText('Archive Leaderboards (Read-Only)')).toBeInTheDocument();
    expect(screen.getByText(/Step logging and edits are now closed/i)).toBeInTheDocument();
    expect(screen.getByText('Share Your Feedback & Memories')).toBeInTheDocument();

    const feedbackLink = screen.getByRole('link', { name: /Open Feedback Form/i });
    expect(feedbackLink).toHaveAttribute('href', 'https://forms.office.com/r/Zg03YymPPq');
    expect(feedbackLink).toHaveAttribute('target', '_blank');
  });

  it('renders footer message and supports onAdminUnlock to view read-only archive leaderboards', () => {
    const onUnlock = vi.fn();
    render(<EventConcludedPage onAdminUnlock={onUnlock} />);

    expect(screen.getByText(/Until next time — thank you for stepping with us!/i)).toBeInTheDocument();
    const archiveButton = screen.getByRole('button', { name: /View Archive Leaderboards/i });
    fireEvent.click(archiveButton);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });
});


