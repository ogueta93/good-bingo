<script lang="ts">
  import KitIcon from './KitIcon.svelte';

  interface Props {
    kind?: 'coin' | 'bag';
  }

  let { kind = 'coin' }: Props = $props();
</script>

<KitIcon name={kind === 'coin' ? 'cur_coin' : 'sym_money_bag'} />
