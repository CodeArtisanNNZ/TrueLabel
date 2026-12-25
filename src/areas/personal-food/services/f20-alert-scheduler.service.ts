// Feature F20: Scheduled Background Jobs for Cert Expiry Alerts & Weekly Digests
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WatchlistItem } from '../models/watchlist-item.entity';
import { PreferenceProfile } from '../models/preference-profile.entity';
import { NotificationService } from './notification.service';

export interface SchedulerBatchSummary {
  processedUsers: number;
  triggeredCount: number;
  failedUsers: number;
  skipped: boolean;
}

@Injectable()
export class F20AlertSchedulerService {
  private readonly logger = new Logger(F20AlertSchedulerService.name);
  private expiryJobRunning = false;
  private digestJobRunning = false;

  constructor(
    @InjectRepository(WatchlistItem)
    private readonly watchlistRepo: Repository<WatchlistItem>,
    @InjectRepository(PreferenceProfile)
    private readonly profileRepo: Repository<PreferenceProfile>,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Daily F20 certification/licence 30-day expiry sweep for all unmuted watchers.
   */
  @Cron(CronExpression.EVERY_DAY_AT_8AM, { name: 'f20-cert-expiry-sync' })
  async syncAllWatchersExpiryAlerts(
    referenceDate: Date = new Date(),
  ): Promise<SchedulerBatchSummary> {
    if (process.env.DISABLE_CRON === 'true' || this.expiryJobRunning) {
      return {
        processedUsers: 0,
        triggeredCount: 0,
        failedUsers: 0,
        skipped: true,
      };
    }

    this.expiryJobRunning = true;
    let processedUsers = 0;
    let triggeredCount = 0;
    let failedUsers = 0;

    try {
      const rows = await this.watchlistRepo.find({
        where: { isMuted: false, notifyCertExpiry: true },
        select: ['userId'],
      });
      const uniqueUserIds = Array.from(new Set(rows.map((r) => r.userId)));

      for (const userId of uniqueUserIds) {
        processedUsers += 1;
        try {
          const created = await this.notificationService.syncExpiryAlertsForUser(
            userId,
            referenceDate,
          );
          triggeredCount += created;
        } catch (err: any) {
          failedUsers += 1;
          this.logger.warn(
            `F20 expiry sync failed for user #${userId}: ${err?.message || err}`,
          );
        }
      }

      this.logger.log(
        `F20 expiry sweep finished: ${processedUsers} user(s), ${triggeredCount} alert(s), ${failedUsers} failure(s).`,
      );
      return { processedUsers, triggeredCount, failedUsers, skipped: false };
    } finally {
      this.expiryJobRunning = false;
    }
  }

  /**
   * Weekly F20 digest sweep (Mondays 09:00). Empty weeks send nothing per NotificationService invariants.
   */
  @Cron('0 9 * * 1', { name: 'f20-weekly-digest' })
  async sendWeeklyWatchlistDigests(
    referenceDate: Date = new Date(),
  ): Promise<SchedulerBatchSummary> {
    if (process.env.DISABLE_CRON === 'true' || this.digestJobRunning) {
      return {
        processedUsers: 0,
        triggeredCount: 0,
        failedUsers: 0,
        skipped: true,
      };
    }

    this.digestJobRunning = true;
    let processedUsers = 0;
    let triggeredCount = 0;
    let failedUsers = 0;

    try {
      const profiles = await this.profileRepo.find({
        where: { weeklyDigestEnabled: true },
        select: ['userId'],
      });
      const uniqueUserIds = Array.from(new Set(profiles.map((p) => p.userId)));

      for (const userId of uniqueUserIds) {
        processedUsers += 1;
        try {
          const res = await this.notificationService.generateWeeklyDigestForUser(
            userId,
            referenceDate,
          );
          if (res.generated) {
            triggeredCount += 1;
          }
        } catch (err: any) {
          failedUsers += 1;
          this.logger.warn(
            `F20 weekly digest failed for user #${userId}: ${err?.message || err}`,
          );
        }
      }

      this.logger.log(
        `F20 weekly digest sweep finished: ${processedUsers} opted-in user(s), ${triggeredCount} sent, ${failedUsers} failure(s).`,
      );
      return { processedUsers, triggeredCount, failedUsers, skipped: false };
    } finally {
      this.digestJobRunning = false;
    }
  }
}
