import { act, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { m } from '../../src/paraglide/messages';
import { access, FakeFullscreen, startingView } from '../support/fakes';
import { currentAddress, renderApp } from '../support/app';
import { FakeAudioPlayer, MemoryVoicePreference } from '../support/fakes';

const PLAY = { name: 'role', role: 'player', gameCode: 'ABC123' } as const;
const DIEGO = access({ gameCode: 'ABC123', role: 'player', token: 'diego-token', player: 1 });
const OTHER = access({ gameCode: 'ZZZ999', role: 'display', player: null });

const HOST = access({ gameCode: 'ABC123', role: 'host', token: 'host-token', player: null });

async function connectedHostApp() {
  const app = renderApp({ name: 'role', role: 'host', gameCode: 'ABC123' }, [HOST, OTHER]);
  await act(() => {
    app.transport.latest.open();
    app.transport.latest.receive({ type: 'snapshot', view: startingView('host') });
  });
  return app;
}

async function connectedApp() {
  const app = renderApp(PLAY, [DIEGO, OTHER]);
  await act(() => {
    app.transport.latest.open();
    app.transport.latest.receive({ type: 'snapshot', view: startingView('diego') });
  });
  return app;
}

describe('role screens', () => {
  it('connect with the saved access and show the session', async () => {
    const app = renderApp(PLAY, [DIEGO]);
    expect(screen.getByText(m.status_connecting())).toBeInTheDocument();
    expect(screen.getByText(m.loading())).toBeInTheDocument();
    app.transport.latest.open();
    expect(app.transport.latest.sent[0]).toMatchObject({ type: 'hello', token: 'diego-token' });

    await act(() => app.transport.latest.receive({ type: 'snapshot', view: startingView('diego') }));
    expect(screen.getByText(m.status_connected())).toBeInTheDocument();
    expect(screen.getByText(m.shell_game_code({ code: 'ABC123' }))).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: m.player_tab_game() })).toHaveAttribute('aria-selected', 'true');
  });

  it('show the display screen for a display access', async () => {
    const display = access({ gameCode: 'ABC123', role: 'display', token: 'display-token', player: null });
    const app = renderApp({ name: 'role', role: 'display', gameCode: 'ABC123' }, [display]);
    await act(() => {
      app.transport.latest.open();
      app.transport.latest.receive({ type: 'snapshot', view: startingView('diego') });
    });
    expect(screen.getByText(m.display_join_title())).toBeInTheDocument();
  });

  it('show reconnection while the connection is down', async () => {
    const app = await connectedApp();
    await act(() => app.transport.latest.drop());
    expect(screen.getByText(m.status_reconnecting())).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: m.player_tab_game() })).toBeInTheDocument();
  });

  it('send a device without access to the join form for that game', async () => {
    const app = renderApp({ name: 'role', role: 'display', gameCode: 'ABC123' }, [DIEGO]);
    await waitFor(() => expect(currentAddress()).toBe('/join/ABC123?as=display'));
    expect(screen.getByLabelText(m.field_game_code())).toHaveValue('ABC123');
    expect(app.connections).toEqual([]);
  });

  it('return to the entry screen when the access is no longer valid', async () => {
    const app = renderApp(PLAY, [DIEGO, OTHER]);
    await act(() => {
      app.transport.latest.open();
      app.transport.latest.receive({ type: 'rejected', requestId: null, code: 'token_revoked', message: '' });
    });
    await waitFor(() => expect(currentAddress()).toBe('/?notice=lostAccess'));
    expect(await screen.findByText(m.notice_lost_access())).toBeInTheDocument();
    expect(app.accesses.all()).toEqual([OTHER]);
  });

  it('ask to reload when the site is outdated', async () => {
    const app = renderApp(PLAY, [DIEGO]);
    await act(() => {
      app.transport.latest.open();
      app.transport.latest.receive({ type: 'rejected', requestId: null, code: 'unsupported_version', message: '' });
    });
    expect(screen.getByText(m.notice_outdated())).toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.reload_button() })).toBeInTheDocument();
  });

  it('keep the access when leaving is cancelled', async () => {
    const user = userEvent.setup();
    const app = await connectedHostApp();
    await user.click(screen.getByRole('button', { name: m.leave_device_button() }));
    const dialog = screen.getByRole('dialog', { name: m.leave_device_title() });
    expect(dialog).toBeVisible();
    await user.click(screen.getByRole('button', { name: m.cancel_button() }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(app.accesses.all()).toEqual([HOST, OTHER]);
    expect(currentAddress()).toBe('/host/ABC123?tab=game');
  });

  it('forget only this access when leaving is confirmed with the keyboard', async () => {
    const user = userEvent.setup();
    const app = await connectedHostApp();
    screen.getByRole('button', { name: m.leave_device_button() }).focus();
    await user.keyboard('{Enter}');
    screen.getByRole('button', { name: m.leave_device_confirm() }).focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(currentAddress()).toBe('/'));
    expect(app.accesses.all()).toEqual([OTHER]);
    expect(app.transport.latest.closed).toBe(true);
  });

  it('change language without reconnecting', async () => {
    const user = userEvent.setup();
    const app = await connectedApp();
    await user.selectOptions(screen.getByLabelText(m.language_label()), 'en');
    expect(screen.getByText(m.status_connected({}, { locale: 'en' }))).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: m.player_tab_game({}, { locale: 'en' }) })).toBeInTheDocument();
    expect(app.transport.sockets).toHaveLength(1);
    expect(app.connections).toHaveLength(1);
  });

  it('close the connection when going back to the entry screen', async () => {
    const app = await connectedApp();
    act(() => {
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await waitFor(() => expect(screen.getByRole('button', { name: m.join_button() })).toBeInTheDocument());
    expect(app.transport.latest.closed).toBe(true);
    expect(app.accesses.all()).toEqual([DIEGO, OTHER]);
  });
});

describe('fullscreen button', () => {
  const ROLES = [
    { role: 'player', stored: DIEGO, view: 'diego' },
    { role: 'host', stored: HOST, view: 'host' },
    { role: 'display', stored: access({ gameCode: 'ABC123', role: 'display', token: 'display-token', player: null }), view: 'diego' },
  ] as const;

  async function connected(role: (typeof ROLES)[number], fullscreen: FakeFullscreen) {
    const app = renderApp(
      { name: 'role', role: role.role, gameCode: 'ABC123' },
      [role.stored],
      undefined,
      new FakeAudioPlayer(),
      new MemoryVoicePreference(),
      { fullscreen },
    );
    await act(() => {
      app.transport.latest.open();
      app.transport.latest.receive({ type: 'snapshot', view: startingView(role.view) });
    });
    return app;
  }

  it.each(ROLES)('is offered to the $role and asks to toggle fullscreen', async (role) => {
    const fullscreen = new FakeFullscreen();
    await connected(role, fullscreen);

    const bar = screen.getByRole('banner');
    await userEvent.click(within(bar).getByRole('button', { name: m.fullscreen_enter_button() }));

    expect(fullscreen.toggles).toBe(1);
  });

  it.each(ROLES)('is hidden from the $role where fullscreen is not available', async (role) => {
    await connected(role, new FakeFullscreen(false));

    expect(screen.queryByRole('button', { name: m.fullscreen_enter_button() })).not.toBeInTheDocument();
  });

  it('follows the browser entering and leaving fullscreen', async () => {
    const fullscreen = new FakeFullscreen();
    await connected(ROLES[0], fullscreen);

    await act(() => fullscreen.change(true));
    expect(screen.getByRole('button', { name: m.fullscreen_leave_button() })).toHaveAttribute('aria-pressed', 'true');

    await act(() => fullscreen.change(false));
    expect(screen.getByRole('button', { name: m.fullscreen_enter_button() })).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the accessible names of the icon-only top bar actions, in Spanish', async () => {
    await connected(ROLES[0], new FakeFullscreen());

    expect(m.fullscreen_enter_button({}, { locale: 'es' })).not.toBe(m.fullscreen_enter_button({}, { locale: 'en' }));
    expect(screen.getByRole('button', { name: m.fullscreen_enter_button({}, { locale: 'es' }) })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.leave_title({}, { locale: 'es' }) })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.resting_title({}, { locale: 'es' }) })).toBeInTheDocument();
  });
});

describe('sound', () => {
  const SILENT_ROLES = [
    { role: 'player', stored: DIEGO, view: 'diego' },
    { role: 'host', stored: HOST, view: 'host' },
  ] as const;

  it.each(SILENT_ROLES)('stays off on the $role screen', async (role) => {
    const audio = new FakeAudioPlayer();
    const app = renderApp({ name: 'role', role: role.role, gameCode: 'ABC123' }, [role.stored], undefined, audio, new MemoryVoicePreference(true));
    await act(() => {
      app.transport.latest.open();
      app.transport.latest.receive({ type: 'snapshot', view: startingView(role.view) });
    });

    expect(screen.queryByRole('button', { name: m.voice_label() })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.music_button() })).not.toBeInTheDocument();
    expect(audio.sounds).toEqual([]);
    expect(audio.loops).toEqual([]);
  });
});
