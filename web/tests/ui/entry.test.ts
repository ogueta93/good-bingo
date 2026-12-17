import { screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { serverFailure } from '../../src/application/failure';
import { m } from '../../src/paraglide/messages';
import { access } from '../support/fakes';
import { renderApp } from '../support/app';

const ENTRY = { name: 'entry', notice: null } as const;

describe('entry screen', () => {
  it('joins as a player using only the keyboard', async () => {
    const user = userEvent.setup();
    const { api, accesses } = renderApp(ENTRY);

    await user.tab();
    await user.tab();
    expect(screen.getByRole('radio', { name: m.mode_play() })).toHaveFocus();
    await user.tab();
    await user.keyboard(' abc123 ');
    await user.tab();
    await user.tab();
    await user.keyboard('Ana{Enter}');

    await waitFor(() => expect(window.location.hash).toBe('#/play/ABC123'));
    expect(api.joined).toEqual([
      { code: 'ABC123', role: 'player', nickname: 'Ana', hostCode: null, linkCode: null },
    ]);
    expect(accesses.all()).toMatchObject([{ gameCode: 'ABC123', role: 'player', token: 'player-token' }]);
  });

  it('switches what to do with the arrow keys', async () => {
    const user = userEvent.setup();
    renderApp(ENTRY);
    await user.click(screen.getByRole('radio', { name: m.mode_play() }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: m.mode_create() })).toBeChecked();
    expect(screen.getByLabelText(m.field_price())).toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByText(m.join_display_hint())).toBeInTheDocument();
    expect(screen.queryByLabelText(m.field_nickname())).not.toBeInTheDocument();
  });

  it('asks for the missing fields before joining', async () => {
    const user = userEvent.setup();
    const { api } = renderApp(ENTRY);
    await user.click(screen.getByRole('button', { name: m.join_button() }));
    expect(screen.getAllByText(m.required_field())).toHaveLength(2);
    expect(screen.getByLabelText(m.field_game_code())).toHaveAttribute('aria-invalid', 'true');
    expect(api.joined).toEqual([]);
  });

  it('explains why the server refused to join', async () => {
    const user = userEvent.setup();
    const { api } = renderApp(ENTRY);
    api.failure = serverFailure('nickname_taken');
    await user.type(screen.getByLabelText(m.field_game_code()), 'ABC123');
    await user.type(screen.getByLabelText(m.field_nickname()), 'Ana');
    await user.click(screen.getByRole('button', { name: m.join_button() }));
    expect(await screen.findByText(m.error_nickname_taken())).toBeInTheDocument();
    expect(screen.getByText(m.error_nickname_taken()).closest('[role="alert"]')).not.toBeNull();
    expect(window.location.hash).toBe('#/');
  });

  it('joins as host with the host code', async () => {
    const user = userEvent.setup();
    const { api } = renderApp({ name: 'join', gameCode: 'ABC123', role: 'host', linkCode: null });
    expect(screen.getByRole('radio', { name: m.mode_host() })).toBeChecked();
    expect(screen.getByLabelText(m.field_game_code())).toHaveValue('ABC123');
    const hostCode = screen.getByLabelText(m.field_host_code());
    expect(hostCode).toHaveAttribute('type', 'password');
    await user.type(hostCode, 'secret1{Enter}');
    await waitFor(() => expect(window.location.hash).toBe('#/host/ABC123'));
    expect(api.joined[0]).toMatchObject({ role: 'host', hostCode: 'SECRET1' });
  });

  it('creates a session with the default settings', async () => {
    const user = userEvent.setup();
    const { api } = renderApp(ENTRY);
    await user.click(screen.getByRole('radio', { name: m.mode_create() }));
    await user.click(screen.getByRole('button', { name: m.create_button() }));
    await waitFor(() => expect(window.location.hash).toBe('#/host/NEW001'));
    expect(api.created).toEqual([{ priceCents: 100, linePercentage: 20, bingoPercentage: 70, series: 10 }]);
  });

  it('refuses prizes above 100 % and invalid prices', async () => {
    const user = userEvent.setup();
    const { api } = renderApp(ENTRY);
    await user.click(screen.getByRole('radio', { name: m.mode_create() }));
    const bingo = screen.getByLabelText(m.field_bingo_percentage());
    await user.clear(bingo);
    await user.type(bingo, '90');
    expect(screen.getByText(m.distribution_too_high())).toBeInTheDocument();
    const price = screen.getByLabelText(m.field_price());
    await user.clear(price);
    await user.type(price, '1,234');
    await user.click(screen.getByRole('button', { name: m.create_button() }));
    expect(screen.getByText(m.invalid_amount())).toBeInTheDocument();
    expect(api.created).toEqual([]);
  });

  it('offers to continue with the accesses saved on this device', async () => {
    const user = userEvent.setup();
    renderApp(ENTRY, [access({ gameCode: 'OLD111', role: 'display', player: null })]);
    const saved = screen.getByRole('button', {
      name: m.entry_continue_item({ role: m.role_display(), code: 'OLD111' }),
    });
    await user.click(saved);
    await waitFor(() => expect(window.location.hash).toBe('#/display/OLD111'));
  });

  it('tells the user when a saved access stopped working', () => {
    renderApp({ name: 'entry', notice: 'lostAccess' });
    expect(screen.getByText(m.notice_lost_access()).closest('[role="alert"]')).not.toBeNull();
  });

  it('changes language without losing what was typed', async () => {
    const user = userEvent.setup();
    renderApp(ENTRY);
    await user.type(screen.getByLabelText(m.field_game_code()), 'ABC');
    await user.selectOptions(screen.getByLabelText(m.language_label()), 'en');
    const form = screen.getByRole('button', { name: m.join_button({}, { locale: 'en' }) }).closest('form');
    expect(form).not.toBeNull();
    expect(within(form as HTMLElement).getByRole('textbox', { name: m.field_game_code({}, { locale: 'en' }) })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
  });
});

describe('join links', () => {
  it('join a device-less player at once with the link code', async () => {
    const { api } = renderApp({ name: 'join', gameCode: 'ABC123', role: 'player', linkCode: 'X7K9' });
    await waitFor(() => expect(window.location.hash).toBe('#/play/ABC123'));
    expect(api.joined).toEqual([
      { code: 'ABC123', role: 'player', nickname: null, hostCode: null, linkCode: 'X7K9' },
    ]);
  });

  it('prefill the game code and wait for the nickname', () => {
    const { api } = renderApp({ name: 'join', gameCode: 'ABC123', role: 'player', linkCode: null });
    expect(screen.getByLabelText(m.field_game_code())).toHaveValue('ABC123');
    expect(screen.getByLabelText(m.field_nickname())).toHaveValue('');
    expect(api.joined).toEqual([]);
  });
});
