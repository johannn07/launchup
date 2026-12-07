<script lang="ts">
  import { Button } from '$lib/components/ui/button/index.js';
  import ApplicationAnswers from './ApplicationAnswers.svelte';
  import SummaryToneBadge from './SummaryToneBadge.svelte';
  import PendingSummary from './PendingSummary.svelte';
  import ApprovalDialog from './sub/ApprovalDialog.svelte';
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as Table from '$lib/components/ui/table/index.js';
  import { getBadgeColorObject, getStartupMemberCount } from '$lib/utils';

  export let startup: any;
  // The page owns `startup`, so it applies the update.
  export let onSummaryGenerated: (summary: string, verdict: unknown) => void;
  export let showDialog: boolean = false;
  export let toggleDialog: () => void;
  export let mentors: any[] = [];
  export let assessments: Array<{
    name: string;
    assessments: Array<{ id: number; name: string; fieldsCount: number }>;
  }> = [];
  export let approveStartup: (
    startupId: number,
    mentorId: any,
    acknowledgedFlaggedSummary?: boolean
  ) => Promise<void>;
  export let assignAssessmentsToStartup: (
    startupId: number,
    assessmentTypeIds: number[]
  ) => Promise<any>;

  const memberCount = getStartupMemberCount(startup);

  let showApprovalDialog = false;
  let isLoading = false;

  $: statusColors = getBadgeColorObject('Waitlisted');

  $: flatAssessments = assessments
    .filter((group) => group.assessments.length > 0) // Only include types with assessments
    .flatMap((group) =>
      group.assessments.map((asmt) => ({
        ...asmt,
        assessmentType: group.name // Add the type name to each assessment
      }))
    );
</script>

{#if startup}
  <Dialog.Root open={showDialog} onOpenChange={toggleDialog}>
    <Dialog.Content class="max-h-[90vh] max-w-4xl overflow-y-auto">
      <!-- Dialog Header -->
      <Dialog.Header class="border-b p-6">
        <Dialog.Title class="text-2xl font-bold text-foreground">
          {startup.capsuleProposal?.title || startup.name}
        </Dialog.Title>
      </Dialog.Header>

      <!-- Dialog Content -->
      <div class="overflow-y-auto p-6 pt-2">
        <!-- Status Message with Waitlist Reason -->
        <div
          class="mb-6 rounded-lg p-4 {statusColors.bg} border {statusColors.border}"
        >
          <h3 class="mb-1 font-bold {statusColors.text}">Status: Waitlisted</h3>
          {#if startup.waitlistMessages && startup.waitlistMessages.length > 0}
            <p class="mb-2 text-sm {statusColors.text}">
              Reason: {startup.waitlistMessages[0].message}
            </p>
            <div class="flex gap-2 text-xs opacity-75 {statusColors.text}">
              <span>
                Waitlisted by: {startup.waitlistMessages[0].manager.firstName}
                {startup.waitlistMessages[0].manager.lastName}
              </span>
              <span>
                ({new Date(
                  startup.waitlistMessages[0].createdAt
                ).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric'
                })})
              </span>
            </div>
          {:else}
            <p class="text-sm {statusColors.text}">
              This startup has been waitlisted.
            </p>
          {/if}
        </div>

        <!-- AI Analysis Summary Section -->
        {#if startup.capsuleProposal?.aiAnalysisSummary}
          <div class="bg-primary/10 mb-6 rounded-lg border border-border p-4">
            <div class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <h3 class="text-lg font-semibold text-foreground">
                AI Analysis Summary
              </h3>
              <SummaryToneBadge verdict={startup.summaryVerdict} />
            </div>
            <p class="leading-relaxed text-foreground">
              {startup.capsuleProposal.aiAnalysisSummary}
            </p>
          </div>
        {:else if startup.capsuleProposal}
          <PendingSummary
            startupId={startup.id}
            onGenerated={onSummaryGenerated}
          />
        {/if}

        <!-- Detailed Application Information -->
        <div>
          <h3 class="mb-4 text-xl font-bold text-foreground">
            Detailed Application Information
          </h3>
          <div class="space-y-14 border-t pt-4">
            <!-- Row: Description and Target Market -->
            <div class="flex flex-col gap-6">
              <div>
                <h4 class="mb-2 font-semibold text-foreground">
                  Startup Description
                </h4>
                <div
                  class="border-foreground/50 bg-secondary/10 h-full rounded-lg border p-3"
                >
                  <p class="text-sm text-muted-foreground">
                    {startup.capsuleProposal?.description ||
                      'No description available'}
                  </p>
                </div>
              </div>

              {#if startup.capsuleProposal?.targetMarket}
                <div>
                  <h4 class="mb-2 font-semibold text-foreground">
                    Target Market
                  </h4>
                  <div
                    class="border-foreground/50 bg-secondary/10 h-full rounded-lg border p-3"
                  >
                    <p class="text-sm text-muted-foreground">
                      {startup.capsuleProposal.targetMarket}
                    </p>
                  </div>
                </div>
              {/if}

              {#if startup.capsuleProposal?.problemStatement}
                <div>
                  <h4 class="mb-2 font-semibold text-foreground">
                    Problem Statement
                  </h4>
                  <div
                    class="border-foreground/50 bg-secondary/10 h-full rounded-lg border p-3"
                  >
                    <p class="text-sm text-muted-foreground">
                      {startup.capsuleProposal.problemStatement}
                    </p>
                  </div>
                </div>
              {/if}
              {#if startup.capsuleProposal?.solutionDescription}
                <div>
                  <h4 class="mb-2 font-semibold text-foreground">
                    Solution Description
                  </h4>
                  <div
                    class="border-foreground/50 bg-secondary/10 h-full rounded-lg border p-3"
                  >
                    <p class="text-sm text-muted-foreground">
                      {startup.capsuleProposal.solutionDescription}
                    </p>
                  </div>
                </div>
              {/if}

              <div>
                <h4 class="mb-2 font-semibold text-foreground">Team Size</h4>
                <div
                  class="border-foreground/50 bg-secondary/10 h-full rounded-lg border p-3"
                >
                  <p class="text-sm text-muted-foreground">
                    {memberCount} member{memberCount > 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              {#if startup.capsuleProposal?.intellectualPropertyStatus}
                <div>
                  <h4 class="mb-2 font-semibold text-foreground">
                    Intellectual Property
                  </h4>
                  <div
                    class="border-foreground/50 bg-secondary/10 h-full rounded-lg border p-3"
                  >
                    <p class="text-sm text-muted-foreground">
                      {startup.capsuleProposal.intellectualPropertyStatus}
                    </p>
                  </div>
                </div>
              {/if}
            </div>

            <!-- Historical Timeline -->
            {#if startup.capsuleProposal?.historicalTimeline && startup.capsuleProposal.historicalTimeline.length > 0}
              <div class="mt-6">
                <h4 class="mb-3 font-semibold text-foreground">
                  Historical Timeline
                </h4>
                <div
                  class="bg-secondary/10 rounded-lg border border-border p-2"
                >
                  <Table.Root>
                    <Table.Header>
                      <Table.Row>
                        <Table.Head class="font-bold text-foreground"
                          >Date</Table.Head
                        >
                        <Table.Head class="font-bold text-foreground"
                          >Description</Table.Head
                        >
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {#each startup.capsuleProposal.historicalTimeline as timeline}
                        <Table.Row>
                          <Table.Cell class="text-muted-foreground"
                            >{timeline.monthYear}</Table.Cell
                          >
                          <Table.Cell class="text-muted-foreground"
                            >{timeline.description}</Table.Cell
                          >
                        </Table.Row>
                      {/each}
                    </Table.Body>
                  </Table.Root>
                </div>
              </div>
            {/if}

            <!-- Competitive Analysis -->
            {#if startup.capsuleProposal?.competitiveAdvantageAnalysis && startup.capsuleProposal.competitiveAdvantageAnalysis.length > 0}
              <div class="mt-6">
                <h4 class="mb-3 font-semibold text-foreground">
                  Competitive Analysis
                </h4>
                <div
                  class="bg-secondary/10 rounded-lg border border-border p-2"
                >
                  <Table.Root>
                    <Table.Header>
                      <Table.Row>
                        <Table.Head class="font-bold text-foreground"
                          >Competitor</Table.Head
                        >
                        <Table.Head class="font-bold text-foreground"
                          >Offering</Table.Head
                        >
                        <Table.Head class="font-bold text-foreground"
                          >Pricing Strategy</Table.Head
                        >
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {#each startup.capsuleProposal.competitiveAdvantageAnalysis as competitor}
                        <Table.Row>
                          <Table.Cell class="text-muted-foreground"
                            >{competitor.competitorName}</Table.Cell
                          >
                          <Table.Cell class="text-muted-foreground"
                            >{competitor.offer}</Table.Cell
                          >
                          <Table.Cell class="text-muted-foreground"
                            >{competitor.pricingStrategy}</Table.Cell
                          >
                        </Table.Row>
                      {/each}
                    </Table.Body>
                  </Table.Root>
                </div>
              </div>
            {/if}
          </div>
        </div>

        <div class="mt-8">
          <ApplicationAnswers startupId={startup.id} />
        </div>

        <!-- Action Buttons -->
        <div class="mt-8 flex justify-end gap-3">
          <Button
            variant="default"
            onclick={() => (showApprovalDialog = true)}
            class="transition-transform duration-200 hover:scale-105"
          >
            Approve
          </Button>
        </div>
      </div>
    </Dialog.Content>
  </Dialog.Root>

  <ApprovalDialog
    {startup}
    showDialog={showApprovalDialog}
    toggleDialog={() => (showApprovalDialog = !showApprovalDialog)}
    {mentors}
    assessments={flatAssessments}
    onApprove={approveStartup}
    {assignAssessmentsToStartup}
  />
{/if}
