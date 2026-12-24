<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import { AUTHOR, AUTHOR_URL, SOURCE_CODE_URL } from '../../project-links';
</script>

<footer class="credits">
  <span>{m.created_by()} <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">{AUTHOR}</a></span>
  <span aria-hidden="true">·</span>
  <a href={SOURCE_CODE_URL} target="_blank" rel="noopener noreferrer">{m.source_code()}</a>
</footer>

<style>
  .credits {
    display: flex;
    justify-content: center;
    gap: var(--space-2);
    color: var(--text-muted);
    font-size: 0.75rem;
    line-height: 1;
  }

  a {
    color: inherit;
    text-underline-offset: 0.2em;
  }

  a:hover,
  a:focus-visible {
    color: var(--text-strong);
  }
</style>
