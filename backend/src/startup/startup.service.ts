import {
  BadRequestException,
  Injectable,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
  ForbiddenException,
} from '@nestjs/common';
import { EntityManager, RequiredEntityData } from '@mikro-orm/core';
import { createHash } from 'crypto';
import { Startup } from 'src/entities/startup.entity';
import { User } from 'src/entities/user.entity';
import { Role } from 'src/entities/enums/role.enum';
import { canAccessStartup } from './startup-access';
import { StartupCriterionAnswer } from 'src/entities/startup-criterion-answer.entity';
import { ReadinessType } from 'src/entities/enums/readiness-type.enum';
import { ReadinessLevel } from 'src/entities/readiness-level.entity';
import { UratQuestionAnswer } from 'src/entities/urat-question-answer.entity';
import { QualificationStatus } from 'src/entities/enums/qualification-status.enum';
import { CalculatorQuestionAnswer } from 'src/entities/calculator-question-answer.entity';
import { CalculatorCategory } from 'src/entities/enums/calculator-category.enum';
import { calculatorLevels, CalculatorLevels } from './calculator-levels';
import { rankApplications } from './application-ranking';
import { StartupReadinessLevel } from 'src/entities/startup-readiness-level.entity';
import { StartupRNA } from 'src/entities/rna.entity';
import { CapsuleProposal } from 'src/entities/capsule-proposal.entity';
import { StartupWaitlistMessage } from 'src/entities/startup-waitlist-message.entity';
import { CreateCapsuleProposalDto } from './dto/create-capsule-proposal.dto';
import { UpdateStartupDto } from '../admin/dto/update-startup.dto';
import {
  StartupApplicationDto,
  StartupApplicationDtoOld,
  WaitlistStartupDto,
  AppointMentorsDto,
  ChangeMentorDto,
  UpdateCapsuleProposalDto,
} from './dto';
import { AiService, StartupAnalysisSummary } from '../ai/ai.service';
import { analyzeTone } from '../ai/summary-tone';
import { resolveSummaryVerdict } from '../ai/summary-verdict';
import { ActivityLog } from '../entities/activity-log.entity';
import { AiRecommendation } from 'src/entities/ai-recommendation.entity';
import { AiRunContext, AiRunService } from '../ai/ai-run.service';
import { CreateStartupDto } from '../admin/dto/create-startup.dto';
import { OcrService } from 'src/ocr/ocr.service';
import { OcrDocument } from 'src/entities/ocr-document.entity';
import {
  confidenceScore,
  scoreFields,
  type FieldConfidence,
} from 'src/ocr/field-confidence';
import {
  aiUnavailableMessage,
  isQuotaError,
  isServiceFailure,
  withRetry,
} from '../ai/retry-transient';

// OcrService returns this sentinel instead of throwing when no engine resolves.
// It is truthy, so it wins any `||` fallback unless matched explicitly.
const OCR_PLACEHOLDER_PREFIX = /^OCR_PLACEHOLDER:/;

// Below this many non-space characters a PDF's text layer is a scanner
// watermark ("CamScanner") or nothing, so its pages are read as images.
const MIN_PDF_TEXT_CHARS = 100;

@Injectable()
export class StartupService {
  constructor(
    private em: EntityManager,
    private readonly aiService: AiService,
    private readonly aiRunService: AiRunService,
    private readonly ocrService: OcrService,
  ) {}

  async getStartups(userId: number) {
    const user = await this.em.findOne(User, { id: userId });

    if (!user)
      throw new NotFoundException(`User with ID ${userId} does not exist`);

    switch (user.role) {
      case Role.Startup:
        return await this.em.find(
          Startup,
          {
            $or: [{ user: userId }, { members: { id: userId } }],
          },
          {
            populate: [
              'user',
              'members',
              'capsuleProposal',
              'mentors',
              'readinessLevels.readinessLevel',
              'readinessEvaluations',
              'uratQuestionAnswers.uratQuestion',
              'calculatorQuestionAnswers.question',
              'waitlistMessages',
            ],
          },
        );
      case Role.Mentor:
        return await this.em.find(
          Startup,
          { mentors: { id: userId } },
          { populate: ['mentors', 'capsuleProposal', 'readinessLevels.readinessLevel', 'readinessEvaluations'] },
        );
      case Role.Manager:
        return await this.em.findAll(Startup, {
          populate: ['user', 'mentors', 'members', 'capsuleProposal', 'readinessLevels.readinessLevel', 'readinessEvaluations'],
        });
    }
  }

  async findAll(): Promise<Startup[]> {
    return this.em.findAll(Startup, {
      populate: ['user', 'mentors', 'members', 'capsuleProposal', 'readinessEvaluations'],
    });
  }

  /**
   * SO 4.4 — attaches the tone verdict a reviewing Manager sees beside each
   * summary. Mutates in place because the callers return raw entities that the
   * frontend reads many fields off; remapping to a DTO would risk dropping one.
   *
   * One query for the whole list, not one per startup: the Manager's list is
   * every startup in the system.
   */
  async attachSummaryVerdicts(startups: Startup[]): Promise<void> {
    const withSummary = startups.filter((s) => s.capsuleProposal?.aiAnalysisSummary?.trim());
    if (!withSummary.length) return;

    const rows = await this.em.find(
      AiRecommendation,
      {
        startup: { $in: withSummary.map((s) => s.id) },
        recommendationKind: 'analysis_summary',
      },
      { populate: ['generationRun'], orderBy: { createdAt: 'ASC' } },
    );

    // Ascending + overwrite leaves the newest row per startup. A regenerated
    // proposal writes a second row, and showing the older verdict beside newer
    // text is worse than recomputing.
    const latest = new Map<number, AiRecommendation>();
    for (const row of rows) if (row.startup) latest.set(row.startup.id, row);

    for (const s of withSummary) {
      (s as Startup & { summaryVerdict?: unknown }).summaryVerdict = resolveSummaryVerdict(
        s.capsuleProposal?.aiAnalysisSummary,
        latest.get(s.id),
      );
    }
  }

  async getAllStartups(): Promise<Startup[]> {
    const t = await this.em.find(
      Startup,
      {},
      {
        populate: [
          'user',
          'members',
          'capsuleProposal',
          'waitlistMessages',
          'waitlistMessages.manager',
          'mentors',
          'readinessEvaluations',
        ],
      },
    );

    await this.attachSummaryVerdicts(t);
    await this.attachApplicationRanking(t);

    return t;
  }

  /** Review order for pending applications, from their calculator and URAT answers. */
  async attachApplicationRanking(startups: Startup[]): Promise<void> {
    const pending = startups.filter(
      (s) => s.qualificationStatus === QualificationStatus.PENDING,
    );
    if (!pending.length) return;
    const ids = pending.map((s) => s.id);

    // Two queries for the whole list rather than one per startup.
    const [calculator, urat] = await Promise.all([
      this.em.find(
        CalculatorQuestionAnswer,
        { startup: { $in: ids } },
        { populate: ['question'] },
      ),
      this.em.find(UratQuestionAnswer, { startup: { $in: ids } }),
    ]);

    const ranking = rankApplications(
      pending.map((s) => {
        const chosen = calculator.filter((a) => a.startup.id === s.id);
        return {
          id: s.id,
          levels: chosen.length
            ? calculatorLevels(
                chosen.map((a) => ({
                  category: a.question.category,
                  score: a.question.score,
                })),
              )
            : null,
          uratAnswered: urat.filter(
            (a) => a.startup.id === s.id && a.response?.trim(),
          ).length,
        };
      }),
    );

    for (const s of pending) s.applicationRanking = ranking.get(s.id);
  }

  async getStartupById(startupId: number): Promise<Startup | null> {
    const startup = await this.em.findOne(
      Startup,
      { id: startupId },
      {
        // The workspace header reads the tier from here; without it the page
        // cannot tell "not scored" from "not loaded".
        populate: [
          'user',
          'members',
          'capsuleProposal',
          'waitlistMessages',
          'readinessEvaluations',
        ],
      },
    );
    if (!startup) {
      throw new NotFoundException(
        `Startup with ID ${startupId} does not exist!`,
      );
    }
    return startup;
  }

  /**
   * No AI call in here: a Gemini failure inside the transaction rolled back the
   * founder's whole application. The summary runs after commit, in
   * generateAnalysisSummary().
   */
  async create(dto: StartupApplicationDto, userId: number) {
    return this.em.transactional(async () => {
      const user = await this.em.findOne(User, { id: userId });
      if (!user) {
        throw new NotFoundException(`User with ID ${userId} does not exist.`);
      }

      const startup = this.em.create(Startup, {
        name: dto.title,
        user: user,
        qualificationStatus: QualificationStatus.PENDING,
        dataPrivacy: dto.dataPrivacy ?? false,
        links: dto.links,
        groupName: dto.groupName,
        universityName: dto.universityName,
        eligibility: dto.eligibility ?? false,
      });

      await this.em.persistAndFlush(startup);

      startup.members.add(user);
      await this.em.flush();

      await this.createStartupProposal(startup, dto);
      await this.linkOcrDocument(startup, dto.ocrDocumentHash);

      if (startup.capsuleProposal) {
        await this.aiService.recordRagContext(
          this.capsuleRagInput(startup, startup.capsuleProposal),
        );
      }

      return startup;
    });
  }

  /**
   * One row per distinct upload. Re-parsing the same bytes refreshes that row
   * instead of leaving another orphan behind. Parsing happens before the
   * startup exists, so the link is made on submit by linkOcrDocument.
   */
  private async upsertOcrDocument(
    contentHash: string,
    data: Omit<RequiredEntityData<OcrDocument>, 'contentHash'>,
  ) {
    const existing = await this.em.findOne(OcrDocument, { contentHash });

    if (existing) {
      // createdAt stays the first-seen time.
      const { createdAt: _ignored, ...rest } = data;
      this.em.assign(existing, rest);
      await this.em.flush();
      return existing;
    }

    const created = this.em.create(OcrDocument, { ...data, contentHash });
    await this.em.persistAndFlush(created);
    return created;
  }

  /**
   * Attaches the parsed upload to the startup it was submitted with, so
   * retention pruning keeps it. A row already linked elsewhere stays put:
   * the hash proves someone had the bytes, not that they own the record.
   */
  private async linkOcrDocument(startup: Startup, contentHash?: string) {
    if (!contentHash) return;
    const doc = await this.em.findOne(OcrDocument, { contentHash });
    if (!doc || doc.startup) return;
    doc.startup = startup;
    await this.em.flush();
  }

  async parseCapsuleProposal(file: Express.Multer.File, ctx: AiRunContext) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const contentHash = createHash('sha256').update(file.buffer).digest('hex');

    const legibility = file.mimetype.startsWith('image/')
      ? await this.ocrService.checkLegibility(file.buffer, file.originalname)
      : {
          isLegible: true,
          reason: null,
          width: null,
          height: null,
        };

    if (file.mimetype.startsWith('image/') && !legibility.isLegible) {
      const failedReview = {
        title: '',
        startup_description: '',
        problem_statement: '',
        target_market: '',
        solution_description: '',
        objectives: '',
        scope: '',
        methodology: '',
      };

      const failedConfidence = Object.fromEntries(
        Object.keys(failedReview).map((key) => [key, 'failed']),
      ) as Record<string, FieldConfidence>;

      await this.upsertOcrDocument(contentHash, {
        originalFilename: file.originalname,
        extractedText: '',
        processingStatus: 'processed',
        legibilityStatus: 'failed',
        fieldConfidence: Object.fromEntries(
          Object.entries(failedConfidence).map(([key, value]) => [key, confidenceScore(value)]),
        ),
        sourcePath: undefined,
        createdAt: new Date(),
      });

      return {
        ...failedReview,
        fieldConfidence: failedConfidence,
        legibilityStatus: 'failed',
        legibilityReason: legibility.reason,
        imageWidth: legibility.width,
        imageHeight: legibility.height,
        // Sent back on submit so the upload can be linked to the startup.
        documentHash: contentHash,
      };
    }

    let parsedText = '';
    let tesseractAvgConfidence: number | undefined;
    let aiPayload: string | null | undefined = null;
    // Only the vision path yields a transcription independent of the fields.
    let visionSucceeded = false;

    if (file.mimetype.startsWith('image/')) {
      // Primary path: Gemini Vision beats Tesseract by a wide margin on handwriting.
      aiPayload = await this.extractWithVision(ctx, file);
      visionSucceeded = aiPayload !== null;

      // Tesseract still needed for raw text and sketch detection.
      try {
        const result = await this.ocrService.parseBuffer(file.buffer) as any;
        parsedText = result.text || '';
        tesseractAvgConfidence = result.avgConfidence as number | undefined;
      } catch {
        // Non-critical — Gemini Vision already covers extraction.
      }

      if (!aiPayload && parsedText) {
        aiPayload = await this.extractFieldsFromText(ctx, parsedText);
      }
    } else {
      try {
        const pdfParseModule = await import('pdf-parse');
        const pdfParseCandidate: any = pdfParseModule && (pdfParseModule.default ?? pdfParseModule);
        let result: { text: string };
        if (typeof pdfParseCandidate === 'function') {
          result = await pdfParseCandidate(file.buffer);
        } else if (pdfParseCandidate && typeof pdfParseCandidate.parseBuffer === 'function') {
          result = await pdfParseCandidate.parseBuffer(file.buffer);
        } else {
          const alt = (pdfParseModule as any).default ?? pdfParseModule;
          if (typeof alt === 'function') {
            result = await alt(file.buffer);
          } else {
            throw new Error('Unsupported pdf-parse module shape');
          }
        }
        parsedText = result.text || '';
      } catch (err) {
        console.error('pdf-parse failed:', err);

        const failedReview = {
          title: '',
          startup_description: '',
          problem_statement: '',
          target_market: '',
          solution_description: '',
          objectives: '',
          scope: '',
          methodology: '',
        };

        const failedConfidence = Object.fromEntries(
          Object.keys(failedReview).map((key) => [key, 'failed']),
        ) as Record<string, FieldConfidence>;

        await this.upsertOcrDocument(contentHash, {
          originalFilename: file.originalname,
          extractedText: '',
          processingStatus: 'failed',
          legibilityStatus: 'failed',
          fieldConfidence: Object.fromEntries(
            Object.entries(failedConfidence).map(([key, value]) => [key, confidenceScore(value)]),
          ),
          sourcePath: undefined,
          createdAt: new Date(),
        });

        return {
          ...failedReview,
          fieldConfidence: failedConfidence,
          legibilityStatus: 'failed',
          legibilityReason: err instanceof Error ? err.message : String(err),
          imageWidth: null,
          imageHeight: null,
          // Sent back on submit so the upload can be linked to the startup.
          documentHash: contentHash,
        };
      }

      // A scanned PDF is page images with no text layer; Gemini reads those pages directly.
      if (parsedText.replace(/\s/g, '').length < MIN_PDF_TEXT_CHARS) {
        aiPayload = await this.extractWithVision(ctx, file);
        visionSucceeded = aiPayload !== null;
      }
      if (!aiPayload) aiPayload = await this.extractFieldsFromText(ctx, parsedText);
    }

    const cleanPayload = aiPayload
      ? aiPayload.replace(/^```json\s*/, '').replace(/\s*```$/, '')
      : '';

    let visionLabels: any[] = [];
    const sketchInfo = file.mimetype.startsWith('image/')
      ? (() => {
          return this.ocrService.detectSketch(parsedText, file.buffer, tesseractAvgConfidence);
        })()
      : { sketchDetected: false, sketchConfidence: 0 };

    if (file.mimetype.startsWith('image/')) {
      try {
        const v = await this.ocrService.detectWithVision(file.buffer);
        visionLabels = v.labels || [];
        const drawing = visionLabels.find((l: any) => /drawing|diagram|illustration|sketch/i.test(l.description));
        if (drawing && drawing.score >= 0.6) {
          sketchInfo.sketchConfidence = Math.max(sketchInfo.sketchConfidence, Number((drawing.score * 0.9).toFixed(2)));
          sketchInfo.sketchDetected = true;
        }
      } catch (e) {
        // Vision labels are optional; sketch detection still works without them.
      }
    }

    let parsedPayload: any = {};
    if (cleanPayload) {
      try {
        parsedPayload = JSON.parse(cleanPayload);
      } catch (err) {
        console.error('Failed to parse AI payload for capsule proposal', err);
        parsedPayload = {};
      }
    }

    // Gemini reads handwriting far better than Tesseract, so its transcription
    // wins whenever there is one. `parsedText` deliberately stays Tesseract's:
    // detectSketch already scored it above and its weights are tuned to that
    // output, not to clean prose. Text-layer PDFs have no raw_transcription and fall back.
    const transcription: string =
      parsedPayload.raw_transcription ||
      (OCR_PLACEHOLDER_PREFIX.test(parsedText) ? '' : parsedText);

    const reviewFields = {
      title: parsedPayload.title ?? '',
      startup_description: parsedPayload.startup_description ?? '',
      problem_statement: parsedPayload.problem_statement ?? '',
      target_market: parsedPayload.target_market ?? '',
      solution_description: parsedPayload.solution_description ?? '',
      objectives: parsedPayload.objectives ?? '',
      scope: parsedPayload.scope ?? '',
      methodology: parsedPayload.methodology ?? '',
    };

    // Scored against the transcription, not against length. The extraction
    // prompt orders a 40-character minimum on every field, so the old length
    // rule graded the model's compliance with that instruction.
    const confidence = scoreFields(
      reviewFields,
      transcription,
      visionSucceeded ? 'vision' : 'derived',
    );

    await this.upsertOcrDocument(contentHash, {
      originalFilename: file.originalname,
      extractedText: transcription,
      processingStatus: 'processed',
      fieldConfidence: Object.fromEntries(
        Object.entries(confidence).map(([key, value]) => [key, confidenceScore(value)]),
      ),
      sourcePath: undefined,
      createdAt: new Date(),
      legibilityStatus: legibility.isLegible ? 'verified' : 'failed',
      sketchDetected: sketchInfo.sketchDetected,
      sketchConfidence: sketchInfo.sketchConfidence,
      visionLabels: visionLabels,
      imageWidth: legibility.width ?? undefined,
      imageHeight: legibility.height ?? undefined,
    });

    return {
      ...reviewFields,
      fieldConfidence: confidence,
      legibilityStatus: legibility.isLegible ? 'verified' : 'failed',
      legibilityReason: legibility.reason,
      imageWidth: legibility.width,
      imageHeight: legibility.height,
      // Sent back on submit so the upload can be linked to the startup.
      documentHash: contentHash,
    };
  }

  /** Gemini Vision extraction; null on a model error worth falling back from. */
  private async extractWithVision(
    ctx: AiRunContext,
    file: Express.Multer.File,
  ): Promise<string | null> {
    try {
      return (
        (await this.aiService.getCapsuleProposalInfoFromImage(ctx, file.buffer, file.mimetype)) ??
        null
      );
    } catch (err) {
      // Degrading to Tesseract when the service is simply unreachable produced
      // verified-looking garbage on 2026-08-22: Tesseract mangles handwriting,
      // a second call extracts fields from the mangling, and those fields then
      // match it perfectly. Better to say so and let the user retry.
      if (isServiceFailure(err)) {
        throw new ServiceUnavailableException(
          isQuotaError(err)
            ? aiUnavailableMessage(err)
            : 'The AI service is busy right now. Please try uploading again in a moment.',
          { cause: err },
        );
      }
      console.error('[OCR] Gemini Vision extraction failed, falling back to text extraction:', err);
      return null;
    }
  }

  private async createStartupProposal(
    startup: Startup,
    dto: StartupApplicationDto,
  ) {
    const proposal = this.em.create(CapsuleProposal, {
      title: dto.title,
      description: dto.description,
      problemStatement: dto.problemStatement,
      targetMarket: dto.targetMarket,
      solutionDescription: dto.solutionDescription,
      objectives: Array.isArray(dto.objectives) ? dto.objectives : [],
      historicalTimeline: Array.isArray(dto.historicalTimeline)
        ? dto.historicalTimeline
        : [],
      competitiveAdvantageAnalysis: Array.isArray(
        dto.competitiveAdvantageAnalysis,
      )
        ? dto.competitiveAdvantageAnalysis
        : [],
      members: Array.isArray(dto.members) ? dto.members : [],
      intellectualPropertyStatus:
        dto.intellectualPropertyStatus ?? 'Pending AI Generation',
      scope: dto.proposalScope ?? 'Pending AI Generation',
      methodology: dto.methodology ?? 'Pending AI Generation',
      curriculumVitae: dto.curriculumVitae ?? undefined,
      // Pending until generateAnalysisSummary() succeeds.
      aiAnalysisSummary: null,
      startup,
    });

    await this.em.persistAndFlush(proposal);
    return proposal;
  }

  /**
   * SO 4.2 summary for a saved proposal. Runs after submit, and again from the
   * Manager's regenerate button when the first attempt found Gemini busy.
   *
   * Built from the saved proposal rather than the request body so both callers
   * give the model the same input.
   */
  async generateAnalysisSummary(
    startupId: number,
    ctx: AiRunContext,
  ): Promise<CapsuleProposal> {
    const startup = await this.em.findOne(
      Startup,
      { id: startupId },
      { populate: ['capsuleProposal'] },
    );
    const proposal = startup?.capsuleProposal;
    if (!startup || !proposal) {
      throw new NotFoundException(
        `Startup with ID ${startupId} has no capsule proposal`,
      );
    }
    // A Manager may already have acknowledged this text at the SO 4.4 gate.
    if (proposal.aiAnalysisSummary?.trim()) {
      throw new ConflictException(
        `Startup with ID ${startupId} already has a summary`,
      );
    }

    const input: StartupApplicationDto = {
      title: proposal.title,
      description: proposal.description,
      problemStatement: proposal.problemStatement,
      targetMarket: proposal.targetMarket,
      solutionDescription: proposal.solutionDescription,
      objectives: proposal.objectives ?? [],
      historicalTimeline: proposal.historicalTimeline ?? [],
      competitiveAdvantageAnalysis: proposal.competitiveAdvantageAnalysis ?? [],
      intellectualPropertyStatus: proposal.intellectualPropertyStatus,
      proposalScope: proposal.scope,
      methodology: proposal.methodology,
      members: proposal.members ?? [],
      curriculumVitae: proposal.curriculumVitae,
    };

    let analysis: StartupAnalysisSummary;
    try {
      analysis = await withRetry(
        () => this.aiService.generateStartupAnalysisSummary(ctx, input),
        { delayMs: this.aiRetryDelayMs },
      );
    } catch (err) {
      throw this.aiUnavailable(err);
    }

    proposal.aiAnalysisSummary = analysis.summary;
    await this.em.flush();
    await this.recordSummaryProvenance(startup, analysis, ctx);
    return proposal;
  }

  /** Retried briefly like the vision path; a 503 used to reach the founder as a raw 500. */
  private async extractFieldsFromText(ctx: AiRunContext, text: string) {
    try {
      return await withRetry(
        () => this.aiService.getCapsuleProposalInfo(ctx, text),
        {
          delayMs: this.aiRetryDelayMs,
        },
      );
    } catch (err) {
      throw this.aiUnavailable(err);
    }
  }

  // Overridden to 0 in specs.
  private aiRetryDelayMs = 2000;

  /** A Gemini outage as a 503 the user can read; anything else unchanged. */
  private aiUnavailable(err: unknown): unknown {
    if (!isServiceFailure(err)) return err;
    return new ServiceUnavailableException(aiUnavailableMessage(err), {
      cause: err,
    });
  }

  /**
   * SO 4.4 tone verdict plus the criteria the summary was built from, into
   * ai_recommendations. Reuses that table rather than adding a column: one
   * summary per generation run, so the (generationRun, dimensionKey) collision
   * open on the validator path cannot occur here.
   *
   * Never throws. The summary is already flushed when this runs, and this row
   * is supplementary provenance: losing it costs the Manager a flag, whereas
   * throwing would report a saved summary as a failed run. Logged loudly
   * because nothing else would show the flag went missing.
   */
  private async recordSummaryProvenance(
    startup: Startup,
    analysis: StartupAnalysisSummary,
    ctx: AiRunContext,
  ) {
    const tone = analyzeTone(analysis.summary);

    try {
      await this.aiService.recordAiRecommendation({
        startupId: startup.id,
        dimensionKey: 'overall', // the summary is not per-dimension
        recommendationKind: 'analysis_summary',
        content: analysis.summary,
        // Tells the Manager to look harder before a status change.
        confidenceStatus: tone.flagged ? 'positive-language-flagged' : 'balanced',
        notes: JSON.stringify({
          unmetCriteria: analysis.unmetCriteria,
          criticalRisks: analysis.criticalRisks,
          tone: {
            positiveCount: tone.positiveCount,
            criticalCount: tone.criticalCount,
            ratio: tone.ratio,
          },
          // Which prompt actually produced this. A schema parse failure degrades
          // to the baseline arm's prompt, and without this the row is
          // indistinguishable from a genuine adversarial result.
          source: analysis.source,
        }),
        generationRun: ctx.run,
      });
    } catch (err) {
      console.error(
        `Failed to record the analysis-summary provenance for startup ${startup.id} ` +
          `(run ${ctx.runId}): the SO 4.4 tone verdict "${tone.flagged ? 'positive-language-flagged' : 'balanced'}" ` +
          `and ${analysis.unmetCriteria.length} unmet criteria were not persisted. ` +
          `The summary itself was saved.`,
        err,
      );
    }
  }

  async update(id: number, dto: UpdateStartupDto): Promise<Startup> {
    const startup = await this.getStartupById(id);
    if (!startup) {
      throw new NotFoundException(`Startup with ID ${id} not found`);
    }

    if (dto.userId !== undefined) {
      const user = await this.em.findOne(User, { id: dto.userId });
      if (!user) {
        throw new NotFoundException(`User with ID ${dto.userId} not found`);
      }
      startup.user = user;
    }

    if (dto.name !== undefined) startup.name = dto.name;
    if (dto.qualificationStatus !== undefined)
      startup.qualificationStatus = dto.qualificationStatus;
    if (dto.dataPrivacy !== undefined) startup.dataPrivacy = dto.dataPrivacy;
    if (dto.links !== undefined) startup.links = dto.links;
    if (dto.groupName !== undefined) startup.groupName = dto.groupName;
    if (dto.universityName !== undefined)
      startup.universityName = dto.universityName;
    if (dto.eligibility !== undefined) startup.eligibility = dto.eligibility;
    if (dto.sector !== undefined) startup.sector = dto.sector;
    if (dto.businessModel !== undefined)
      startup.businessModel = dto.businessModel;

    await this.em.flush();
    return startup;
  }

  async updateWithCapsuleProposal(
    id: number,
    dto: UpdateStartupDto,
    capsuleProposalDto?: CreateCapsuleProposalDto,
  ) {
    // const startup = await this.getStartupById(id);
    // if (!startup) {
    //   throw new NotFoundException(`Startup with ID ${id} not found`);
    // }
    //
    // // Update basic startup fields
    // if (dto.userId) {
    //   const user = await this.em.findOne(User, { id: dto.userId });
    //   if (!user) {
    //     throw new NotFoundException(`User with ID ${dto.userId} not found`);
    //   }
    //   startup.user = user;
    // }
    //
    // // Apply all other fields from the DTO
    // if (dto.name) startup.name = dto.name;
    // if (dto.qualificationStatus !== undefined) {
    //   startup.qualificationStatus = dto.qualificationStatus;
    // }
    // if (dto.dataPrivacy !== undefined) startup.dataPrivacy = dto.dataPrivacy;
    // if (dto.links) startup.links = dto.links;
    // if (dto.groupName) startup.groupName = dto.groupName;
    // if (dto.universityName) startup.universityName = dto.universityName;
    // if (dto.eligibility !== undefined) startup.eligibility = dto.eligibility;
    //
    // // Handle capsule proposal update if provided
    // if (capsuleProposalDto) {
    //   // Update existing capsule proposal or create new one
    //   if (startup.capsuleProposal) {
    //     // Update existing capsule proposal
    //     startup.capsuleProposal.title = capsuleProposalDto.title;
    //     startup.capsuleProposal.description = capsuleProposalDto.description;
    //     startup.capsuleProposal.problemStatement =
    //       capsuleProposalDto.problemStatement;
    //     startup.capsuleProposal.targetMarket = capsuleProposalDto.targetMarket;
    //     startup.capsuleProposal.solutionDescription =
    //       capsuleProposalDto.solutionDescription;
    //     startup.capsuleProposal.objectives = capsuleProposalDto.objectives;
    //     startup.capsuleProposal.scope = capsuleProposalDto.scope;
    //     startup.capsuleProposal.methodology = capsuleProposalDto.methodology;
    //     startup.capsuleProposal.fileName = capsuleProposalDto.fileName;
    //   } else {
    //     // Create new capsule proposal
    //     await this.createCapsuleProposal(capsuleProposalDto);
    //   }
    //   console.log('CapsuleProposal updated successfully');
    // }
    //
    // await this.em.flush();
    // return startup;
  }

  async remove(id: number): Promise<void> {
    const startup = await this.getStartupById(id);
    if (!startup) {
      throw new NotFoundException(`Startup with ID ${id} not found`);
    }
    await this.em.removeAndFlush(startup);
  }

  async createStartup(dto: StartupApplicationDtoOld) {
    //   const startup = new Startup();
    //
    //   const user = await this.em.findOne(User, { id: dto.userId });
    //   if (!user) {
    //     throw new NotFoundException(`User with ID ${dto.userId} does not exist.`);
    //   }
    //
    //   startup.name = dto.name;
    //
    //   startup.user = user;
    //   startup.dataPrivacy = dto.dataPrivacy;
    //   startup.eligibility = dto.eligibility;
    //   if (dto.links) startup.links = dto.links;
    //   if (dto.groupName) startup.groupName = dto.groupName;
    //   if (dto.universityName) startup.universityName = dto.universityName;
    //
    //   await this.em.persistAndFlush(startup);
    //   return startup;
    // }
    //
  }

  async removeMemberFromStartup(userId: number, startupId: number) {
    const startup = await this.em.findOne(
      Startup,
      { id: startupId },
      { populate: ['members'] },
    );
    if (!startup) {
      throw new NotFoundException(`Startup with ID ${startupId} not found.`);
    }

    const user = await this.em.findOne(User, { id: userId });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found.`);
    }

    startup.members.remove(user);
    await this.em.flush();

    // Mirrors addMemberToStartup: the caller has no other way to tell a
    // successful removal from a no-op.
    return {
      message: `User with ID ${userId} has been removed from Startup ID ${startupId}.`,
    };
  }

  async addMemberToStartup(dto: any) {
    const startup = await this.em.findOne(
      Startup,
      { id: dto.startupId },
      { populate: ['members'] },
    );

    if (!startup) {
      throw new NotFoundException(
        `Startup with ID ${dto.startupId} does not exist.`,
      );
    }
    const user = await this.em.findOne(User, { id: dto.userId });

    if (!user) {
      throw new NotFoundException(`User with ID ${dto.userId} does not exist.`);
    }

    if (startup.members.contains(user)) {
      throw new BadRequestException(
        `User is already a member of this startup.`,
      );
    }
    startup.members.add(user);
    await this.em.flush();

    return {
      message: `User with ID ${dto.userId} has been added to Startup ID ${dto.startupId}.`,
    };
  }

  async getPendingStartupsRankingByUrat() {
    const allAnswers = await this.em.find(
      UratQuestionAnswer,
      {},
      {
        populate: ['startup'],
      },
    );

    if (!allAnswers || allAnswers.length === 0) {
      console.warn('No UratQuestionAnswers found.');
      return [];
    }

    const startupScoreMap = new Map<number, number>();
    for (const answer of allAnswers) {
      const startupId = answer.startup.id;
      const currentScore = startupScoreMap.get(startupId) || 0;
      startupScoreMap.set(startupId, currentScore + answer.score);
    }
    if (startupScoreMap.size === 0) {
      console.warn('No scores were calculated for startups.');
      return [];
    }

    // Ranking score is URAT total plus the calculator-derived technology level.
    const finalScores: { startup_id: number; score: number }[] = [];
    for (const [startupId, uratScore] of startupScoreMap.entries()) {
      const technologyLevel = await this.calculateTechnologyLevel(startupId);
      finalScores.push({
        startup_id: startupId,
        score: uratScore + technologyLevel,
      });
    }
    if (finalScores.length === 0) {
      console.warn('No final scores were calculated.');
      return [];
    }

    finalScores.sort((a, b) => b.score - a.score);

    const startupIds = finalScores.map((ranking) => ranking.startup_id);
    const startups = await this.em.find(
      Startup,
      { id: { $in: startupIds } },
      { populate: ['user'] },
    );
    if (!startups || startups.length === 0) {
      console.warn('No startups found for the calculated IDs.');
      return [];
    }

    // Re-key by id so results come back in ranked order, not query order.
    const startupsMap = new Map<number, Startup>();
    for (const startup of startups) {
      startupsMap.set(startup.id, startup);
    }
    const orderedStartups = finalScores
      .map((ranking) => {
        const startup = startupsMap.get(ranking.startup_id);
        if (startup) {
          return {
            ...startup,
            ranking_score: ranking.score,
          };
        }
        return null;
      })
      .filter((startup): startup is Startup & { ranking_score: number } =>
        Boolean(startup),
      );

    if (orderedStartups.length === 0) {
      console.warn('No startups matched the final scores.');
      return [];
    }

    return orderedStartups;
  }

  async getQualifiedStartupsRankingByRubrics() {
    // // Define readiness type weights
    // const readinessTypeWeights: Record<string, number> = {
    //   Technology: 4,
    //   Market: 3,
    //   Regulatory: 2,
    //   Acceptance: 2,
    //   Organizational: 2,
    //   Investment: 2,
    // };
    //
    // // Fetch the latest readiness levels for each startup and readiness type
    // const uratQuestionAnswers = await this.em.find(
    //   UratQuestionAnswer,
    //   {},
    //   {
    //     populate: ['uratQuestion', 'startup'],
    //   },
    // );
    //
    // // Calculate weighted scores for each startup
    // const startupScores: { startup_id: number; weighted_score: number }[] = [];
    //
    // for (const uratQuestionAnswer of uratQuestionAnswers) {
    //   const readinessType = uratQuestionAnswer.uratQuestion.readinessType;
    //   const weight = readinessTypeWeights[readinessType] || 0;
    //
    //   const weightedScore = uratQuestionAnswer.score * weight;
    //
    //   startupScores.push({
    //     startup_id: uratQuestionAnswer.startup.id,
    //     weighted_score: weightedScore,
    //   });
    // }
    //
    // // Aggregate total weighted scores for each startup
    // const totalWeightedScores: Record<number, number> = {};
    //
    // for (const score of startupScores) {
    //   const startupId = score.startup_id;
    //   if (!totalWeightedScores[startupId]) {
    //     totalWeightedScores[startupId] = 0;
    //   }
    //   totalWeightedScores[startupId] += score.weighted_score;
    // }
    //
    // // Rank startups by their total weighted scores
    // const rankedStartups = Object.entries(totalWeightedScores)
    //   .map(([startupId, totalWeightedScore]) => ({
    //     startup_id: Number(startupId),
    //     total_weighted_score: totalWeightedScore,
    //   }))
    //   .sort((a, b) => b.total_weighted_score - a.total_weighted_score);
    //
    // // Fetch the startups in the ranked order
    // const startupIds = rankedStartups.map((ranking) => ranking.startup_id);
    // const startups = await this.em.find(
    //   Startup,
    //   {
    //     id: { $in: startupIds },
    //     qualificationStatus: QualificationStatus.QUALIFIED,
    //   },
    //   { populate: ['mentors', 'user'] },
    // );
    //
    // if (!startups || startups.length === 0) {
    //   console.warn('No startups found for the calculated IDs.');
    //   return [];
    // }
    //
    // // Map startups by ID for ordered retrieval
    // const startupsMap = startups.reduce((map, startup) => {
    //   map[startup.id] = startup;
    //   return map;
    // }, {});
    //
    // const orderedStartups = rankedStartups
    //   .map((ranking) => {
    //     const startup = startupsMap[ranking.startup_id];
    //     if (startup) {
    //       return {
    //         ...startup, // Include all fields of the Startup entity
    //         mentors: startup.mentors.getItems().map((mentor: User) => ({
    //           id: mentor.id,
    //           firstName: mentor.firstName,
    //           lastName: mentor.lastName,
    //         })),
    //         ranking_score: ranking.total_weighted_score, // Add the ranking score
    //       };
    //     }
    //     return null;
    //   })
    //   .filter((startup): startup is Startup & { ranking_score: number } =>
    //     Boolean(startup),
    //   ); // Remove nulls
    // if (orderedStartups.length === 0) {
    //   console.warn('No startups matched the final scores.');
    //   return [];
    // }
    //
    // return orderedStartups;
  }

  async getStartupsByQualificationStatus(
    qualificationStatus: QualificationStatus,
  ): Promise<any[]> {
    const startups = await this.em.find(
      Startup,
      { qualificationStatus },
      {
        populate: ['user', 'mentors', 'capsuleProposal'],
      },
    );

    return startups.map((startup) => ({
      ...startup,
      mentors: startup.mentors.getItems().map((mentor: User) => mentor),
      capsuleProposal: startup.capsuleProposal ? startup.capsuleProposal : null,
    }));
  }

  async getCalculatorFinalScores(startupId: number) {
    // // Initialize an object to store scores grouped by category
    // let calculatorAnswers = await this.calculateLevels(startupId);
    //
    // const scoresByCategory: Record<string, number> = {
    //   [CalculatorCategory.Technology]: calculatorAnswers.technologyScore,
    //   [CalculatorCategory.Product_Development]:
    //     calculatorAnswers.productDevelopment,
    //   [CalculatorCategory.Product_Definition_Design]:
    //     calculatorAnswers.productDefinition,
    //   [CalculatorCategory.Competitive_Landscape]:
    //     calculatorAnswers.competitiveLandscape,
    //   [CalculatorCategory.Team]: calculatorAnswers.team,
    //   [CalculatorCategory.Go_To_Market]: calculatorAnswers.goToMarket,
    //   [CalculatorCategory.Manufacturing_Supply_Chain]:
    //     calculatorAnswers.supplyChain,
    //   'Technology Level': calculatorAnswers.technologyLevel,
    //   'Commercialization Level': calculatorAnswers.commercializationLevel,
    // };
    //
    // return scoresByCategory;
  }

  async approveApplicant(
    startupId: number,
    opts: { acknowledged?: boolean; actor?: string } = {},
  ) {
    // capsuleProposal is populated because the SO 4.4 gate below reads
    // aiAnalysisSummary off it. Without this the relation loads as an id-only
    // reference, the summary reads undefined, and the gate silently never
    // fires — which is exactly what happened, with the unit tests green.
    const startup = await this.em.findOne(
      Startup,
      { id: startupId },
      { populate: ['capsuleProposal'] },
    );
    if (!startup) {
      throw new NotFoundException(
        `Startup with ID ${startupId} does not exist.`,
      );
    }

    // TODO: email the startup on approval.

    // SO 4.4 — a predominantly-positive summary is unreliable decision support,
    // so approving on it takes a deliberate acknowledgement. Enforced here
    // rather than in the dialog: the route is JwtGuard-only and takes a body a
    // client controls, so a disabled button is not a control.
    //
    // The verdict comes from attachSummaryVerdicts, the same resolution the
    // Manager's badge uses. Resolving it independently here would let the gate
    // refuse an approval for a summary the badge called balanced.
    await this.attachSummaryVerdicts([startup]);
    const verdict = (startup as Startup & { summaryVerdict?: { status?: string; source?: string; runId?: number } })
      .summaryVerdict;
    const flagged = verdict?.status === 'positive-language-flagged';

    if (flagged && !opts.acknowledged) {
      throw new ConflictException(
        'This analysis summary reads as predominantly positive. Review the application against its unmet criteria and confirm before approving.',
      );
    }

    startup.qualificationStatus = QualificationStatus.QUALIFIED;

    // SRS 2.0, 1.3: every approval is logged with the Manager and the verdict.
    // An override keeps its own wording so it stays findable in the feed.
    const run = verdict?.runId ? `, run ${verdict.runId}` : '';
    this.em.create(ActivityLog, {
      action: 'Manager',
      actor: opts.actor,
      details: flagged
        ? `Approved startup ${startupId} despite a predominantly-positive analysis summary ` +
          `(verdict ${verdict?.source}${run}).`
        : `Approved startup ${startupId} (summary verdict ${verdict?.status ?? 'none'}${run}).`,
      createdAt: new Date(),
    });

    await this.em.flush();
    return { message: `Startup with ID ${startupId} has been approved.` };
  }

  async waitlistApplicant(startupId: number, dto: WaitlistStartupDto) {
    const startup = await this.em.findOne(Startup, { id: startupId });
    if (!startup) {
      throw new NotFoundException(
        `Startup with ID ${startupId} does not exist.`,
      );
    }

    startup.qualificationStatus = QualificationStatus.WAITLISTED;

    const manager = await this.em.findOne(User, { id: dto.managerId });
    if (!manager) {
      throw new NotFoundException(
        `Manager with ID ${dto.managerId} does not exist.`,
      );
    }

    const waitlistMessage = new StartupWaitlistMessage();
    waitlistMessage.startup = startup;
    waitlistMessage.message = dto.message;
    waitlistMessage.manager = manager;

    this.em.persist(waitlistMessage);
    await this.em.flush();

    return {
      message: `Startup with ID ${startupId} has been waitlisted.`,
      waitlistMessage,
    };
  }

  async appointMentors(startupId: number, dto: AppointMentorsDto) {
    const startup = await this.em.findOne(Startup, { id: startupId });
    if (!startup) {
      throw new NotFoundException(
        `Startup with ID ${startupId} does not exist.`,
      );
    }

    const mentors = await this.em.find(User, {
      id: { $in: dto.mentorIds },
      role: Role.Mentor,
    });
    if (mentors.length !== dto.mentorIds.length) {
      throw new BadRequestException('One or more mentor IDs are invalid.');
    }
    startup.mentors.set(mentors);

    await this.em.flush();
    return {
      message: `Mentors have been successfully assigned to Startup ID ${startupId}.`,
    };
  }

  async allowRNAs(startupId: number): Promise<boolean> {
    return (
      (await this.em.count(StartupReadinessLevel, { startup: startupId })) > 0
    );
  }

  async allowTasks(startupId: number): Promise<boolean> {
    const count = await this.em.count(StartupRNA, {
      startup: startupId,
    });
    return count > 0;
  }

  async allowInitiatives(startupId: number): Promise<boolean> {
    const count = await this.em.count(StartupRNA, {
      startup: startupId,
    });
    return count > 0;
  }

  async allowRoadblocks(startupId: number): Promise<boolean> {
    const count = await this.em.count(StartupRNA, {
      startup: startupId,
    });
    return count > 0;
  }

  async markComplete(startupId: number) {
    const startup = await this.em.findOne(Startup, { id: startupId });
    if (!startup) {
      throw new NotFoundException(`Startup with ID ${startupId} not found`);
    }

    startup.qualificationStatus = QualificationStatus.COMPLETED;
    await this.em.flush();
    return {
      message: `Startup with ID ${startupId} has been marked as completed.`,
    };
  }

  async changeMentor(startupId: number, dto: ChangeMentorDto) {
    const startup = await this.em.findOne(
      Startup,
      { id: startupId },
      { populate: ['mentors'] },
    );
    if (!startup) {
      throw new NotFoundException(`Startup with ID ${startupId} not found`);
    }

    const newMentor = await this.em.findOne(User, {
      id: dto.mentorId,
      role: Role.Mentor,
    });
    if (!newMentor) {
      throw new NotFoundException(`Mentor with ID ${dto.mentorId} not found`);
    }

    // set() replaces rather than adds — changeMentor is a swap, not an append.
    startup.mentors.set([newMentor]);

    await this.em.flush();
    return {
      message: `Mentor has been successfully changed for Startup ID ${startupId}.`,
      startup,
    };
  }

  private async calculateTechnologyLevel(startupId: number): Promise<number> {
    const { technologyLevel } = await this.calculateLevels(startupId);
    return technologyLevel;
  }

  private async calculateLevels(startupId: number): Promise<CalculatorLevels> {
    const answers = await this.em.find(
      CalculatorQuestionAnswer,
      { startup: startupId },
      { populate: ['question'] },
    );
    return calculatorLevels(
      answers.map((a) => ({ category: a.question.category, score: a.question.score })),
    );
  }

  /** What the founder entered in the URAT and calculator steps, for review. */
  async getApplicationAnswers(startupId: number) {
    const [urat, calculator] = await Promise.all([
      this.em.find(
        UratQuestionAnswer,
        { startup: startupId },
        { populate: ['uratQuestion'], orderBy: { uratQuestion: { id: 'ASC' } } },
      ),
      this.em.find(
        CalculatorQuestionAnswer,
        { startup: startupId },
        { populate: ['question'], orderBy: { question: { id: 'ASC' } } },
      ),
    ]);

    // Null when the calculator was skipped, so the UI does not show level 1 as a result.
    const levels = calculator.length
      ? calculatorLevels(
          calculator.map((a) => ({ category: a.question.category, score: a.question.score })),
        )
      : null;
    const order = Object.values(ReadinessType);
    const categoryOrder = Object.values(CalculatorCategory) as string[];

    return {
      urat: urat
        .map((a) => ({
          readinessType: a.uratQuestion.readinessType,
          question: a.uratQuestion.question,
          response: a.response,
        }))
        // Stable sort keeps question order within a dimension.
        .sort((a, b) => order.indexOf(a.readinessType) - order.indexOf(b.readinessType)),
      calculator: calculator
        .map((a) => ({
          category: a.question.category,
          statement: a.question.question,
          stage: a.question.score,
        }))
        .sort((a, b) => categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category)),
      levels: levels && {
        technologyLevel: levels.technologyLevel,
        commercializationLevel: levels.commercializationLevel,
      },
    };
  }

  async getReadinessLevelCriterionAnswers(startupId: number) {
    return this.em.find(
      StartupCriterionAnswer,
      {
        startup: startupId,
      },
      {
        populate: ['criterion'],
        orderBy: {
          id: 'ASC',
        },
      },
    );
  }

  async getStartupReadinessLevel(startupId: number) {
    return this.em.find(
      StartupReadinessLevel,
      {
        startup: startupId,
      },
      {
        populate: ['readinessLevel'],
        orderBy: {
          id: 'ASC',
        },
      },
    );
  }

  private async createStartupReadinessLevels(
    startupId: number,
  ): Promise<StartupReadinessLevel[]> {
    const startup = await this.em.findOne(Startup, { id: startupId });
    if (!startup) {
      throw new NotFoundException(
        `Startup with ID ${startupId} does not exist`,
      );
    }

    const uratQuestionAnswers = await this.em.find(
      UratQuestionAnswer,
      {
        startup: startupId,
      },
      {
        populate: ['uratQuestion'],
      },
    );

    const scoresByReadinessType: Record<ReadinessType, number> = {
      [ReadinessType.T]: 0,
      [ReadinessType.M]: 0,
      [ReadinessType.R]: 0,
      [ReadinessType.A]: 0,
      [ReadinessType.O]: 0,
      [ReadinessType.I]: 0,
    };
    for (const answer of uratQuestionAnswers) {
      const readinessType = answer.uratQuestion.readinessType;
      scoresByReadinessType[readinessType] += answer.score;
    }

    for (const readinessType in scoresByReadinessType) {
      // scoresByReadinessType[readinessType] = Math.ceil(
      //   scoresByReadinessType[readinessType] / 3,
      // );

      // Three URAT questions per readiness type, so /3 averages back to 1-5.
      const normalizedScore = Math.ceil(
        scoresByReadinessType[readinessType] / 3,
      );
      // Rescale 1-5 onto the 1-9 readiness-level scale.
      const scaledScore = Math.ceil(
        ((normalizedScore - 1) * (9 - 1)) / (5 - 1) + 1,
      );
      scoresByReadinessType[readinessType] = scaledScore;
    }

    const readinessLevels = await this.em.find(ReadinessLevel, {});
    const readinessLevelsByType = readinessLevels.reduce(
      (map, level) => {
        if (!map[level.readinessType]) {
          map[level.readinessType] = [];
        }
        map[level.readinessType].push(level);
        return map;
      },
      {} as Record<ReadinessType, ReadinessLevel[]>,
    );

    const startupReadinessLevels: StartupReadinessLevel[] = [];
    for (const readinessType of Object.values(ReadinessType)) {
      const score = scoresByReadinessType[readinessType] || 1;
      const levels = readinessLevelsByType[readinessType];

      if (!levels || levels.length === 0) {
        throw new BadRequestException(
          `No readiness levels found for type: ${readinessType}`,
        );
      }

      // Fallback is levels[5], not levels[0], despite the score-to-level mapping.
      const selectedLevel =
        levels.find((level) => level.level === score) || levels[5];

      const startupReadinessLevel = new StartupReadinessLevel();
      startupReadinessLevel.startup = startup;
      startupReadinessLevel.readinessLevel = selectedLevel;

      this.em.persist(startupReadinessLevel);
      startupReadinessLevels.push(startupReadinessLevel);
    }

    await this.em.flush();

    return startupReadinessLevels;
  }

  async adminCreate(dto: CreateStartupDto): Promise<Startup> {
    const user = await this.em.findOne(User, { id: dto.userId });
    if (!user) {
      throw new NotFoundException(`User with ID ${dto.userId} not found`);
    }

    const startup = this.em.create(Startup, {
      name: dto.name,
      user,
      qualificationStatus: dto.qualificationStatus,
      dataPrivacy: dto.dataPrivacy ?? false,
      links: dto.links,
      groupName: dto.groupName,
      universityName: dto.universityName,
      eligibility: dto.eligibility ?? false,
    });

    try {
      await this.em.persistAndFlush(startup);

      startup.members.add(user);
      await this.em.flush();
    } catch (e: any) {
      // Seeded rows insert explicit ids without bumping the sequence, so the
      // next generated id collides. Resync the sequence and retry once.
      const msg = String(e?.message ?? '');
      if (e?.code === '23505' && msg.includes('startups_pkey')) {
        await this.em
          .getConnection()
          .execute(
            "select setval(pg_get_serial_sequence('startups','id'), coalesce((select max(id) from startups), 0), true)",
          );
        await this.em.persistAndFlush(startup);

        startup.members.add(user);
        await this.em.flush();
      } else {
        throw e;
      }
    }
    return startup;
  }

  async updateCapsuleProposal(
    startupId: number,
    dto: StartupApplicationDto,
  ): Promise<Startup> {
    const startup = await this.em.findOne(
      Startup,
      { id: startupId },
      { populate: ['capsuleProposal'] },
    );

    if (!startup) {
      throw new NotFoundException(`Startup with ID ${startupId} not found`);
    }

    if (!startup.capsuleProposal) {
      throw new BadRequestException(
        `Startup with ID ${startupId} has no capsule proposal to update`,
      );
    }

    const proposal = startup.capsuleProposal;
    proposal.title = dto.title;
    proposal.description = dto.description;
    proposal.problemStatement = dto.problemStatement;
    proposal.targetMarket = dto.targetMarket;
    proposal.solutionDescription = dto.solutionDescription;
    proposal.objectives = dto.objectives ?? [];
    proposal.historicalTimeline = dto.historicalTimeline ?? [];
    proposal.competitiveAdvantageAnalysis =
      dto.competitiveAdvantageAnalysis ?? [];
    proposal.intellectualPropertyStatus = dto.intellectualPropertyStatus ?? 'Pending AI Generation';
    proposal.scope = dto.proposalScope ?? 'Pending AI Generation';
    proposal.methodology = dto.methodology ?? 'Pending AI Generation';
    proposal.curriculumVitae = dto.curriculumVitae ?? undefined;
    proposal.members = dto.members ?? [];

    startup.name = dto.title;

    // Editing the proposal is a reapplication, so it re-enters review.
    startup.qualificationStatus = QualificationStatus.PENDING;

    await this.linkOcrDocument(startup, dto.ocrDocumentHash);
    await this.afterProposalEdit(startup, proposal);

    return startup;
  }

  /**
   * Throws unless the requester may reach this startup at all.
   * Lives here rather than in a guard because the rule needs the startup row.
   */
  async assertCanAccessStartup(
    startupId: number,
    user: { id?: number; role?: Role | string } | undefined,
  ): Promise<void> {
    const startup = await this.em.findOne(
      Startup,
      { id: startupId },
      { populate: ['members', 'mentors'] },
    );

    if (!startup) {
      throw new NotFoundException(`Startup with ID ${startupId} not found`);
    }

    if (!canAccessStartup(startup, user)) {
      throw new ForbiddenException('You do not have access to this startup');
    }
  }

  async updateCapsuleProposalFields(
    startupId: number,
    dto: UpdateCapsuleProposalDto,
  ): Promise<CapsuleProposal> {
    const startup = await this.em.findOne(
      Startup,
      { id: startupId },
      { populate: ['capsuleProposal'] },
    );

    if (!startup) {
      console.error(`Startup with ID ${startupId} not found`);
      throw new NotFoundException(`Startup with ID ${startupId} not found`);
    }

    if (!startup.capsuleProposal) {
      console.error(`Startup with ID ${startupId} has no capsule proposal`);
      throw new BadRequestException(
        `Startup with ID ${startupId} has no capsule proposal to update`,
      );
    }

    const proposal = startup.capsuleProposal;
    const before = this.proposalText(proposal);

    // Before the no-change check: an upload can match the saved text exactly.
    await this.linkOcrDocument(startup, dto.ocrDocumentHash);

    if (dto.title !== undefined) proposal.title = dto.title;
    if (dto.description !== undefined) proposal.description = dto.description;
    if (dto.problemStatement !== undefined)
      proposal.problemStatement = dto.problemStatement;
    if (dto.targetMarket !== undefined)
      proposal.targetMarket = dto.targetMarket;
    if (dto.solution !== undefined) proposal.solutionDescription = dto.solution;
    if (dto.objectives !== undefined) {
      // Arrives as a textarea blob; the entity stores one objective per item.
      proposal.objectives = dto.objectives
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    }
    if (dto.scope !== undefined) proposal.scope = dto.scope;
    if (dto.methodology !== undefined) proposal.methodology = dto.methodology;

    if (this.proposalText(proposal) === before) {
      await this.em.flush();
      return proposal;
    }
    await this.afterProposalEdit(startup, proposal);
    return proposal;
  }

  /**
   * The summary and the RAG row both describe the proposal text, so an edit
   * leaves both stale. The summary is cleared only while the application is
   * under review; after approval it is part of what the Manager approved on.
   *
   * Not regenerated here: a founder saving repeatedly would spend a Gemini
   * call per save against a 20-a-day quota. The Manager generates it once.
   */
  private async afterProposalEdit(startup: Startup, proposal: CapsuleProposal) {
    if (
      startup.qualificationStatus === QualificationStatus.PENDING ||
      startup.qualificationStatus === QualificationStatus.WAITLISTED
    ) {
      proposal.aiAnalysisSummary = null;
    }
    await this.em.flush();

    // Retrieval bookkeeping must not fail the founder's save.
    try {
      await this.aiService.refreshRagContext(
        this.capsuleRagInput(startup, proposal),
      );
    } catch (err) {
      console.error(
        `Failed to refresh the RAG context for startup ${startup.id}; peer retrieval still sees the old proposal text.`,
        err,
      );
    }
  }

  private proposalText(proposal: CapsuleProposal): string {
    return JSON.stringify([
      proposal.title,
      proposal.description,
      proposal.problemStatement,
      proposal.targetMarket,
      proposal.solutionDescription,
      proposal.objectives,
      proposal.scope,
      proposal.methodology,
    ]);
  }

  private capsuleRagInput(startup: Startup, proposal: CapsuleProposal) {
    return {
      startupId: startup.id,
      sourceType: 'capsule_proposal',
      title: proposal.title,
      content: [
        proposal.description,
        proposal.problemStatement,
        proposal.targetMarket,
        proposal.solutionDescription,
        proposal.scope,
        proposal.methodology,
      ]
        .filter(Boolean)
        .join(' '),
      metadata: { project: startup.name, objectives: proposal.objectives },
      confidence: 1,
    };
  }
}
