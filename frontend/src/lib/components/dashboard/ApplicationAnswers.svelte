<!--
  The founder's URAT and calculator answers, for the Manager deciding on an
  application. Fetched on open: the applications list does not carry them.
-->
<script lang="ts">
  import { Button } from '$lib/components/ui/button/index.js';
  import { Loader } from 'lucide-svelte';
  import axiosInstance from '$lib/axios';
  import { READINESS_TYPES } from '$lib/readiness-dimensions';

  type Answers = {
    urat: { readinessType: string; question: string; response: string }[];
    calculator: { category: string; statement: string; stage: number }[];
    levels: { technologyLevel: number; commercializationLevel: number } | null;
  };

  let { startupId }: { startupId: number } = $props();

  let answers: Answers | null = $state(null);
  let failed = $state(false);

  async function load(id: number) {
    answers = null;
    failed = false;
    try {
      const { data } = await axiosInstance.get(
        `/startups/${id}/application-answers`
      );
      if (id === startupId) answers = data;
    } catch {
      if (id === startupId) failed = true;
    }
  }

  $effect(() => {
    load(startupId);
  });

  // Backend already sorts; grouping keeps the canonical order.
  let byDimension = $derived(
    READINESS_TYPES.map((type) => ({
      type,
      rows: (answers?.urat ?? []).filter((a) => a.readinessType === type)
    })).filter((g) => g.rows.length > 0)
  );
</script>

<section class="mb-6 rounded-lg border border-border p-4">
  <h3 class="mb-1 text-lg font-semibold text-foreground">
    Application answers
  </h3>
  <p class="mb-4 text-sm text-muted-foreground">
    What the founder entered in the URAT and technology and commercialization
    steps.
  </p>

  {#if failed}
    <div class="flex flex-wrap items-center gap-3">
      <p class="text-sm text-destructive">Could not load the answers.</p>
      <Button size="sm" variant="outline" onclick={() => load(startupId)}
        >Try again</Button
      >
    </div>
  {:else if !answers}
    <p class="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader class="h-4 w-4 animate-spin" />
      Loading answers…
    </p>
  {:else if answers.urat.length === 0 && answers.calculator.length === 0}
    <p class="text-sm text-muted-foreground">
      No answers on record. The founder skipped both steps, or applied before
      they were saved.
    </p>
  {:else}
    {#if answers.levels}
      <div class="mb-4 grid gap-3 sm:grid-cols-2">
        <div class="bg-muted/50 rounded-lg p-3">
          <p class="text-xs text-muted-foreground">
            Technology level (calculator)
          </p>
          <p class="text-2xl font-semibold text-foreground">
            {answers.levels.technologyLevel}
            <span class="ml-1 text-sm font-normal text-muted-foreground"
              >of 9</span
            >
          </p>
        </div>
        <div class="bg-muted/50 rounded-lg p-3">
          <p class="text-xs text-muted-foreground">
            Commercialization level (calculator)
          </p>
          <p class="text-2xl font-semibold text-foreground">
            {answers.levels.commercializationLevel}
            <span class="ml-1 text-sm font-normal text-muted-foreground"
              >of 9</span
            >
          </p>
        </div>
      </div>
    {/if}

    {#if answers.calculator.length}
      <details class="mb-3 rounded-lg border border-border" open>
        <summary
          class="cursor-pointer px-3 py-2 text-sm font-semibold text-foreground"
        >
          Technology and commercialization ({answers.calculator.length} of 7 answered)
        </summary>
        <dl class="divide-y divide-border border-t border-border">
          {#each answers.calculator as row}
            <div class="grid gap-1 px-3 py-2 sm:grid-cols-[12rem_1fr] sm:gap-4">
              <dt class="text-sm font-medium text-foreground">
                {row.category}
              </dt>
              <dd class="text-sm text-muted-foreground">
                Stage {row.stage} of 5: {row.statement}
              </dd>
            </div>
          {/each}
        </dl>
      </details>
    {:else}
      <p class="mb-3 text-sm text-muted-foreground">
        Technology and commercialization step skipped.
      </p>
    {/if}

    {#each byDimension as group}
      <details class="mb-3 rounded-lg border border-border" open>
        <summary
          class="cursor-pointer px-3 py-2 text-sm font-semibold text-foreground"
        >
          URAT: {group.type}
        </summary>
        <dl class="divide-y divide-border border-t border-border">
          {#each group.rows as row}
            <div class="px-3 py-2">
              <dt class="text-xs text-muted-foreground">{row.question}</dt>
              <dd class="mt-1 whitespace-pre-line text-sm text-foreground">
                {#if row.response?.trim()}
                  {row.response}
                {:else}
                  <span class="text-muted-foreground">No answer</span>
                {/if}
              </dd>
            </div>
          {/each}
        </dl>
      </details>
    {/each}
    {#if answers.urat.length === 0}
      <p class="text-sm text-muted-foreground">URAT step skipped.</p>
    {/if}
  {/if}
</section>
