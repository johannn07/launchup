<script lang="ts">
  import { Button } from '$lib/components/ui/button/index.js';
  import * as Card from '$lib/components/ui/card/index.js';
  import { Calendar, Users, Clock, Eye } from 'lucide-svelte';
  import Badge from '../ui/badge/badge.svelte';
  import { getStartupMemberCount } from '$lib/utils';

  let {
    startup,
    selectedTab,
    onOpenStartupDialog
  }: {
    startup: any;
    selectedTab: string;
    onOpenStartupDialog: (startup: any) => void;
  } = $props();

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  }

  const memberCount = getStartupMemberCount(startup);
  const ranking = $derived(startup.applicationRanking);

  const badgeVariant = $derived((() => {
    if (selectedTab === 'pending') return 'pending';
    if (selectedTab === 'waitlisted') return 'waitlisted';
    if (selectedTab === 'qualified') return 'qualified';
    if (selectedTab === 'completed') return 'completed';
    return 'secondary';
  })());
</script>

<Card.Root
  variant="glass"
  class="cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-lg"
  onclick={() => onOpenStartupDialog(startup)}
>
  <Card.Content class="p-6">
    <div class="flex items-start justify-between">
      <div class="flex-1">
        <!-- Company Name -->
        <h3 class="mb-2 text-lg font-semibold text-foreground">
          {startup.capsuleProposal?.title || startup.name}
        </h3>

        <!-- Metadata -->
        <div class="mb-3 flex items-center gap-4 text-sm text-muted-foreground">
          <div class="flex items-center gap-1">
            <Calendar class="h-4 w-4" />
            <span
              >{formatDate(
                startup.createdAt ||
                  startup.dateCreated ||
                  new Date().toISOString()
              )}</span
            >
          </div>
          <div class="flex items-center gap-1">
            <Users class="h-4 w-4" />
            <span>{memberCount} member{memberCount > 1 ? 's' : ''}</span>
          </div>
        </div>

        {#if selectedTab === 'pending' && ranking}
          <div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span class="font-semibold text-foreground">Rank {ranking.rank}</span>
            {#if ranking.technologyLevel !== null}
              <span class="text-muted-foreground"
                >Technology {ranking.technologyLevel} of 9</span
              >
              <span class="text-muted-foreground"
                >Commercialization {ranking.commercializationLevel} of 9</span
              >
            {:else}
              <span class="text-muted-foreground">Calculator skipped</span>
            {/if}
            <span class="text-muted-foreground"
              >{ranking.uratAnswered} URAT answer{ranking.uratAnswered === 1
                ? ''
                : 's'}</span
            >
          </div>
        {/if}

        <!-- Description -->
        <p class="text-sm leading-relaxed text-muted-foreground">
          {startup.capsuleProposal?.description ||
            startup.description ||
            startup.businessDescription ||
            'No description available'}
        </p>
      </div>

      <!-- Action Buttons -->
      <div class="ml-4 flex items-center gap-2">
        <Badge variant={badgeVariant}>
          <Clock size={12} class="mr-1" />
          {selectedTab.charAt(0).toUpperCase() + selectedTab.slice(1)}
        </Badge>
        <Button
          variant="outline"
          class="h-auto px-4 py-2 text-sm text-muted-foreground"
          onclick={(e) => onOpenStartupDialog(startup)}
        >
          <Eye class="mr-1 h-3 w-3" />
          View Details
        </Button>
      </div>
    </div>
  </Card.Content>
</Card.Root>

