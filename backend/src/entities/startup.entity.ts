import {
  Collection,
  Entity,
  Enum,
  ManyToMany,
  ManyToOne,
  OneToOne,
  PrimaryKey,
  Property,
  DateTimeType,
  OneToMany,
} from '@mikro-orm/core';
import { User } from './user.entity';
import { CapsuleProposal } from './capsule-proposal.entity';
import { QualificationStatus } from './enums/qualification-status.enum';
import { Roadblock } from './roadblock.entity';
import { Rns } from './rns.entity';
import { StartupReadinessLevel } from './startup-readiness-level.entity';
import { UratQuestionAnswer } from './urat-question-answer.entity';
import { CalculatorQuestionAnswer } from './calculator-question-answer.entity';
import { StartupWaitlistMessage } from './startup-waitlist-message.entity';
import { RagRetrievalLog } from './rag-retrieval-log.entity';
import { ReadinessEvaluation } from './readiness-evaluation.entity';
import { Sector } from './enums/sector.enum';
import { BusinessModel } from './enums/business-model.enum';
import type { SummaryVerdict } from '../ai/summary-verdict';
import type { ApplicationRanking } from '../startup/application-ranking';

@Entity({ tableName: 'startups' })
export class Startup {
  @PrimaryKey({ autoincrement: true })
  id!: number;

  @Property()
  name!: string;

  @ManyToOne(() => User, { deleteRule: 'cascade' })
  user!: User;

  @Enum(() => QualificationStatus)
  qualificationStatus: QualificationStatus = QualificationStatus.PENDING;

  @Property()
  dataPrivacy: boolean = false;

  @Property({ type: 'text', nullable: true })
  links?: string;

  @Property({ length: 100, nullable: true })
  groupName?: string;

  @Property({ length: 100, nullable: true })
  universityName?: string;

  @Property()
  eligibility: boolean = false;

  // Null resolves through the weight-profile cascade to a less specific
  // profile, ending at the in-code defaults.
  @Enum({ items: () => Sector, nullable: true })
  sector?: Sector | null;

  @Enum({ items: () => BusinessModel, nullable: true })
  businessModel?: BusinessModel | null;

  @OneToOne(() => CapsuleProposal, (capsule) => capsule.startup, {
    nullable: true,
  })
  capsuleProposal?: CapsuleProposal;

  /**
   * SO 4.4 tone verdict, computed per request by
   * `StartupService.attachSummaryVerdicts` — never stored.
   *
   * `persist: false` keeps it out of the schema, which matters more here than
   * usual: `main.ts` runs `updateSchema()` on every boot, so a persisted
   * property would silently add a column to whatever DB is configured.
   * Decorated rather than assigned ad hoc because MikroORM builds `toJSON()`
   * from declared properties, and an undeclared one is dropped on the way to
   * the frontend.
   */
  @Property({ persist: false, nullable: true })
  summaryVerdict?: SummaryVerdict;

  /** Pending review order, set by `StartupService.attachApplicationRanking`. Never stored. */
  @Property({ persist: false, nullable: true })
  applicationRanking?: ApplicationRanking;

  @ManyToMany(() => User, undefined, { deleteRule: 'cascade' })
  mentors = new Collection<User>(this);

  @Property({ type: DateTimeType, nullable: true })
  datetimeDeleted?: Date;

  @OneToMany(() => Roadblock, (roadblock) => roadblock.startup)
  roadblocks = new Collection<Roadblock>(this);

  @ManyToMany(() => User, undefined, { deleteRule: 'cascade' })
  members = new Collection<User>(this);

  @OneToMany(() => Rns, (rns) => rns.startup)
  rns = new Collection<Rns>(this);

  @OneToMany(() => StartupReadinessLevel, (s) => s.startup)
  readinessLevels = new Collection<StartupReadinessLevel>(this);

  @OneToMany(() => UratQuestionAnswer, (answer) => answer.startup)
  uratQuestionAnswers = new Collection<UratQuestionAnswer>(this);

  @OneToMany(() => CalculatorQuestionAnswer, (answer) => answer.startup)
  calculatorQuestionAnswers = new Collection<CalculatorQuestionAnswer>(this);

  @OneToMany(() => StartupWaitlistMessage, (message) => message.startup)
  waitlistMessages = new Collection<StartupWaitlistMessage>(this);

  @OneToMany(() => RagRetrievalLog, (log) => log.startup)
  ragRetrievalLogs = new Collection<RagRetrievalLog>(this);

  @OneToMany(() => ReadinessEvaluation, (evaluation) => evaluation.startup)
  readinessEvaluations = new Collection<ReadinessEvaluation>(this);
}
