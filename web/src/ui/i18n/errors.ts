import type { ErrorCode } from '../../lib/protocol/ErrorCode';
import type { Failure } from '../../application/failure';
import { m } from '../../paraglide/messages';

const serverMessages: Record<ErrorCode, () => string> = {
  invalid_value: () => m.error_invalid_value(),
  invalid_card: () => m.error_invalid_card(),
  invalid_layout: () => m.error_invalid_layout(),
  invalid_price: () => m.error_invalid_price(),
  invalid_distribution: () => m.error_invalid_distribution(),
  invalid_series_count: () => m.error_invalid_series_count(),
  invalid_session_state: () => m.error_invalid_session_state(),
  session_closed: () => m.error_session_closed(),
  selection_closed: () => m.error_selection_closed(),
  unknown_player: () => m.error_unknown_player(),
  unknown_card: () => m.error_unknown_card(),
  card_unavailable: () => m.error_card_unavailable(),
  invalid_quick_pick_count: () => m.error_invalid_quick_pick_count(),
  not_enough_available_cards: () => m.error_not_enough_available_cards(),
  card_limit_exceeded: () => m.error_card_limit_exceeded(),
  card_not_owned: () => m.error_card_not_owned(),
  card_held: () => m.error_card_held(),
  series_generation_failed: () => m.error_series_generation_failed(),
  no_cards_sold: () => m.error_no_cards_sold(),
  drum_empty: () => m.error_drum_empty(),
  game_paused: () => m.error_game_paused(),
  claims_pending: () => m.error_claims_pending(),
  number_not_on_card: () => m.error_number_not_on_card(),
  card_under_review: () => m.error_card_under_review(),
  physical_card_not_markable: () => m.error_physical_card_not_markable(),
  host_only_claim: () => m.error_host_only_claim(),
  figure_closed: () => m.error_figure_closed(),
  no_winners_selected: () => m.error_no_winners_selected(),
  invalid_claim: () => m.error_invalid_claim(),
  claim_not_correct: () => m.error_claim_not_correct(),
  line_still_open: () => m.error_line_still_open(),
  player_not_resting: () => m.error_player_not_resting(),
  player_paid: () => m.error_player_paid(),
  nothing_to_pay: () => m.error_nothing_to_pay(),
  player_resting: () => m.error_player_resting(),
  no_players_paid: () => m.error_no_players_paid(),
  invalid_winner: () => m.error_invalid_winner(),
  invalid_code: () => m.error_invalid_code(),
  invalid_nickname: () => m.error_invalid_nickname(),
  nickname_taken: () => m.error_nickname_taken(),
  invalid_interval: () => m.error_invalid_interval(),
  forbidden: () => m.error_forbidden(),
  invalid_token: () => m.error_invalid_token(),
  token_revoked: () => m.error_token_revoked(),
  unauthenticated: () => m.error_unauthenticated(),
  unsupported_version: () => m.error_unsupported_version(),
  malformed_message: () => m.error_malformed_message(),
  rate_limited: () => m.error_rate_limited(),
  server_full: () => m.error_server_full(),
  session_full: () => m.error_session_full(),
  storage_error: () => m.error_storage_error(),
  internal_error: () => m.error_internal_error(),
};

export function failureMessage(failure: Failure): string {
  switch (failure.kind) {
    case 'server':
      return serverMessages[failure.code]();
    case 'connection':
      return m.error_connection();
    case 'input':
      return m.error_input();
  }
}
