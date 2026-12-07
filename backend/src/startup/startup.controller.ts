import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Logger,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
  Patch,
} from '@nestjs/common';

import { AiService } from 'src/ai/ai.service';
import { AiRunService } from 'src/ai/ai-run.service';
import { AiJobQueueService } from 'src/ai/ai-job-queue.service';
import { StartupService } from './startup.service';
import { AdminGuard, JwtGuard } from 'src/auth/guard';
import { GetUser } from 'src/auth/decorator';
import { ApproveApplicantDto } from './dto';
import { Role } from 'src/entities/enums/role.enum';
import { Startup } from 'src/entities/startup.entity';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadedFile } from '@nestjs/common';
import { UpdateStartupDto } from '../admin/dto/update-startup.dto';
import {
  StartupApplicationDto,
  WaitlistStartupDto,
  AppointMentorsDto,
  ChangeMentorDto,
  UpdateCapsuleProposalDto,
} from './dto';

@UseGuards(JwtGuard)
@Controller('startups')
export class StartupController {
  constructor(
    private startupService: StartupService,
    private aiService: AiService,
    private readonly aiRunService: AiRunService,
    private readonly jobs: AiJobQueueService,
  ) {
    jobs.register(
      'capsule_extract',
      (_p, ctx, file) => {
        if (!file) throw new BadRequestException('The queued upload has no file.');
        return this.startupService.parseCapsuleProposal(
          { ...file, size: file.buffer.length } as Express.Multer.File,
          ctx,
        );
      },
      { keepResult: true },
    );
  }

  @Get('/startups')
  getStartups(@Req() req: any) {
    return this.startupService.getStartups(req.user.id);
  }

  @Get('/criterion-answers')
  async getReadinessLevelCriterionAnswers(
    @Query('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ) {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return this.startupService.getReadinessLevelCriterionAnswers(startupId);
  }

  @Get('/startup-readiness-level')
  async getStartupReadinessLevel(
    @Query('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ) {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return this.startupService.getStartupReadinessLevel(startupId);
  }

  // Cross-startup aggregates. The only caller is the Manager-only
  // applications page; AdminGuard keeps the API honest about that.
  @UseGuards(AdminGuard)
  @Get('/all')
  async getAllStartups(): Promise<any[]> {
    return await this.startupService.getAllStartups();
  }

  // Deprecated, kept for backward compatibility.
  @UseGuards(AdminGuard)
  @Get('/ranking-by-urat')
  async getStartupsByUrat() {
    return await this.startupService.getPendingStartupsRankingByUrat();
  }

  @UseGuards(AdminGuard)
  @Get('/ranking-by-rubrics')
  async getStartupsByRubrics() {
    return await this.startupService.getQualifiedStartupsRankingByRubrics();
  }

  @Post('/apply')
  async applyStartup(
    @Body() dto: StartupApplicationDto,
    @Req() req: any,
    @Headers('x-ai-pipeline-config') pipelineConfig?: string,
  ) {
    const isPrivileged = req.user?.role === Role.Manager;
    const startup = await this.startupService.create(dto, req.user.id);

    // The application is committed; a failed summary leaves it pending for the
    // Manager to regenerate rather than failing the submit.
    let summaryPending = false;
    try {
      await this.aiRunService.track(
        startup.id,
        'analysis_summary',
        pipelineConfig,
        isPrivileged,
        (ctx) => this.startupService.generateAnalysisSummary(startup.id, ctx),
      );
    } catch (error) {
      summaryPending = true;
      new Logger('StartupController').warn(
        `Analysis summary pending for startup ${startup.id}: ${error instanceof Error ? error.message : error}`,
      );
    }

    // `id` is what the application form attaches its URAT and calculator answers to.
    return {
      message: 'Application submitted',
      id: startup.id,
      summaryPending,
    };
  }

  @UseGuards(AdminGuard)
  @Post(':id/analysis-summary')
  async generateAnalysisSummary(
    @Param('id', ParseIntPipe) id: number,
    @Headers('x-ai-pipeline-config') pipelineConfig?: string,
  ) {
    const proposal = await this.aiRunService.track(
      id,
      'analysis_summary',
      pipelineConfig,
      true,
      (ctx) => this.startupService.generateAnalysisSummary(id, ctx),
    );
    // The same SO 4.4 verdict the Applications list attaches, so the badge shows without a reload.
    const startup = proposal.startup as Startup & { summaryVerdict?: unknown };
    await this.startupService.attachSummaryVerdicts([startup]);
    return {
      aiAnalysisSummary: proposal.aiAnalysisSummary,
      summaryVerdict: startup.summaryVerdict,
    };
  }

  @Post('add-member')
  async addMemberToStartup(@Body() dto: any) {
    return await this.startupService.addMemberToStartup(dto);
  }

  @Post('remove-member')
  async removeMemberFromStartup(
    @Body('userId', ParseIntPipe) userId: number,
    @Body('startupId', ParseIntPipe) startupId: number,
  ) {
    return await this.startupService.removeMemberFromStartup(userId, startupId);
  }

  @Post('/parse-capsule-proposal')
  @UseInterceptors(FileInterceptor('capsuleProposal'))
  async getCapsuleProposal(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
    @Headers('x-ai-pipeline-config') pipelineConfig?: string,
    // /apply opts in: its form can fill itself later. Other callers keep the 503.
    @Query('queue') queue?: string,
  ) {
    // Null startupId: parsing happens during application fill-in, before a
    // startup exists to attribute the run to.
    const isPrivileged = req.user?.role === Role.Manager;
    const run = () =>
      this.aiRunService.track(null, 'capsule_extract', pipelineConfig, isPrivileged, (ctx) =>
        this.startupService.parseCapsuleProposal(file, ctx),
      );
    try {
      if (queue !== 'true' || !file) return await run();
      return await this.jobs.runOrQueue(
        {
          operation: 'capsule_extract',
          payload: {},
          file: { buffer: file.buffer, originalname: file.originalname, mimetype: file.mimetype },
          user: req.user,
        },
        run,
      );
    } catch (error) {
      const { Logger } = require('@nestjs/common');
      new Logger('StartupController').error('Failed to process capsule proposal: ' + (error.stack || error));
      const { InternalServerErrorException, HttpException } = require('@nestjs/common');

      // The service raises ServiceUnavailableException with a message written
      // for the uploader. Rewrapping it as a 500 would keep the text but lose
      // the status, and "try again in a moment" is not a server error.
      if (error instanceof HttpException) throw error;

      let errorMessage = error.message || 'Failed to process capsule proposal';
      if (errorMessage.includes('429 Too Many Requests') || errorMessage.includes('quota')) {
        errorMessage = 'AI quota exceeded. The server is receiving too many requests. Please wait a minute and try again.';
      }
      
      throw new InternalServerErrorException(errorMessage);
    }
  }

  @Get(':startupId')
  async getStartupById(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ) {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return await this.startupService.getStartupById(startupId);
  }

  @Get(':startupId/application-answers')
  async getApplicationAnswers(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ) {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return await this.startupService.getApplicationAnswers(startupId);
  }

  @Get(':startupId/calculator-final-scores')
  async getCalculatorFinalScores(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ) {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return await this.startupService.getCalculatorFinalScores(startupId);
  }

  @UseGuards(AdminGuard)
  @Post(':startupId/approve-applicant')
  async approveApplicant(
    @Param('startupId') startupId: number,
    @Body() dto: ApproveApplicantDto,
    @GetUser() user: { email?: string },
  ) {
    // GetUser takes no argument on purpose — the decorator ignores one
    // (checklist 1), so asking it for 'email' would silently return the
    // whole user object anyway.
    return await this.startupService.approveApplicant(startupId, {
      acknowledged: dto?.acknowledgedFlaggedSummary,
      actor: user?.email,
    });
  }

  @UseGuards(AdminGuard)
  @Patch(':startupId/waitlist-applicant')
  async waitlistApplicant(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Body() dto: WaitlistStartupDto,
  ) {
    return await this.startupService.waitlistApplicant(startupId, dto);
  }

  @UseGuards(AdminGuard)
  @Post(':startupId/appoint-mentors')
  async appointMentors(
    @Param('startupId') startupId: number,
    @Body() dto: AppointMentorsDto,
  ) {
    return await this.startupService.appointMentors(startupId, dto);
  }

  @UseGuards(AdminGuard)
  @Patch(':startupId/mark-complete')
  async markStartupComplete(
    @Param('startupId', ParseIntPipe) startupId: number,
  ) {
    return await this.startupService.markComplete(startupId);
  }

  @UseGuards(AdminGuard)
  @Patch(':startupId/change-mentor')
  async changeMentor(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Body() dto: ChangeMentorDto,
  ) {
    return await this.startupService.changeMentor(startupId, dto);
  }

  @Get(':startupId/allow-rnas')
  async allowRNAs(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ): Promise<boolean> {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return this.startupService.allowRNAs(startupId);
  }

  @Get(':startupId/allow-tasks')
  async allowTasks(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ): Promise<boolean> {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return this.startupService.allowTasks(startupId);
  }

  @Get(':startupId/allow-initiatives')
  async allowInitiatives(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ): Promise<boolean> {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return this.startupService.allowInitiatives(startupId);
  }

  @Get(':startupId/allow-roadblocks')
  async allowRoadblocks(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Req() req: any,
  ): Promise<boolean> {
    await this.startupService.assertCanAccessStartup(startupId, req.user);
    return this.startupService.allowRoadblocks(startupId);
  }

  // The request and response bodies used to be logged in full here, writing
  // startup proposal contents to the host's logs on every save.
  @Patch(':startupId/capsule-proposal')
  async updateCapsuleProposalFields(
    @Param('startupId', ParseIntPipe) startupId: number,
    @Body() dto: UpdateCapsuleProposalDto,
    @Req() req: any,
  ) {
    await this.startupService.assertCanAccessStartup(startupId, req.user);

    return this.startupService.updateCapsuleProposalFields(startupId, dto);
  }

  @Patch(':id')
  async updateStartup(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStartupDto,
  ) {
    return await this.startupService.update(id, dto);
  }

  @Patch(':id/reapply')
  async reapplyStartup(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: StartupApplicationDto,
    @Req() req: any,
  ) {
    return await this.startupService.updateCapsuleProposal(id, dto);
  }

  // @Patch(':id/with-capsule-proposal')
  // @UseInterceptors(FileInterceptor('capsuleProposal'))
  // async updateStartupWithCapsuleProposal(
  //   @Param('id', ParseIntPipe) id: number,
  //   @Body() rawDto: any,
  //   @UploadedFile() file: Express.Multer.File,
  // ) {
  //   console.log('Controller - received raw DTO:', rawDto);
  //
  //   // Manually transform FormData values to proper types
  //   const dto: UpdateStartupDto = {
  //     name: rawDto.name,
  //     userId: rawDto.userId ? parseInt(rawDto.userId) : undefined,
  //     qualificationStatus: rawDto.qualificationStatus
  //       ? parseInt(rawDto.qualificationStatus)
  //       : undefined,
  //     dataPrivacy: rawDto.dataPrivacy
  //       ? rawDto.dataPrivacy === 'true'
  //       : undefined,
  //     links: rawDto.links,
  //     groupName: rawDto.groupName,
  //     universityName: rawDto.universityName,
  //     eligibility: rawDto.eligibility
  //       ? rawDto.eligibility === 'true'
  //       : undefined,
  //   };
  //
  //   console.log('Controller - transformed DTO:', dto);
  //   console.log(
  //     'Controller - qualificationStatus after transformation:',
  //     typeof dto.qualificationStatus,
  //     'value:',
  //     dto.qualificationStatus,
  //   );
  //
  //   // If a capsule proposal file is uploaded, parse and update CapsuleProposal
  //   if (file) {
  //     try {
  //       console.log(
  //         'Capsule proposal file received for update:',
  //         file.originalname,
  //       );
  //       const data = await PdfParse(file.buffer);
  //       let res = await this.aiService.getCapsuleProposalInfo(data.text);
  //       console.log('AI service result for update:', res);
  //
  //       if (res) {
  //         res = res.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  //         const parsed = JSON.parse(res);
  //         console.log('Parsed capsule proposal for update:', parsed);
  //
  //         const capsuleProposalDto: CreateCapsuleProposalDto = {
  //           title: dto.name || 'Updated Startup',
  //           description: parsed.startup_description,
  //           problemStatement: parsed.problem_statement,
  //           targetMarket: parsed.target_market,
  //           solutionDescription: parsed.solution_description,
  //           objectives: parsed.objectives,
  //           scope: parsed.scope,
  //           methodology: parsed.methodology,
  //           startupId: id,
  //           fileName: file.originalname,
  //         };
  //
  //         return await this.startupService.updateWithCapsuleProposal(
  //           id,
  //           dto,
  //           capsuleProposalDto,
  //         );
  //       } else {
  //         console.log('AI service did not return a result for update');
  //         throw new BadRequestException(
  //           'AI service did not return a result for update',
  //         );
  //       }
  //     } catch (error) {
  //       console.error('Failed to parse and update capsule proposal:', error);
  //       throw new BadRequestException(
  //         'Failed to parse and update capsule proposal: ' + error.message,
  //       );
  //     }
  //   } else {
  //     // No file uploaded, just update the startup without capsule proposal changes
  //     return await this.startupService.update(id, dto);
  //   }
  // }
}
