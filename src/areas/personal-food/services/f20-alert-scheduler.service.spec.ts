// Feature F20: F20AlertSchedulerService Unit Tests
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { F20AlertSchedulerService } from './f20-alert-scheduler.service';
import { WatchlistItem } from '../models/watchlist-item.entity';
import { PreferenceProfile } from '../models/preference-profile.entity';
import { NotificationService } from './notification.service';

describe('F20AlertSchedulerService (Unit Tests)', () => {
  let scheduler: F20AlertSchedulerService;
  let watchlistRepo: any;
  let profileRepo: any;
  let notificationService: any;

  const origDisableCron = process.env.DISABLE_CRON;

  beforeEach(async () => {
    delete process.env.DISABLE_CRON;

    watchlistRepo = {
      find: jest.fn().mockResolvedValue([]),
    };
    profileRepo = {
      find: jest.fn().mockResolvedValue([]),
    };
    notificationService = {
      syncExpiryAlertsForUser: jest.fn().mockResolvedValue(0),
      generateWeeklyDigestForUser: jest.fn().mockResolvedValue({ generated: false, reason: 'empty_week' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        F20AlertSchedulerService,
        { provide: getRepositoryToken(WatchlistItem), useValue: watchlistRepo },
        { provide: getRepositoryToken(PreferenceProfile), useValue: profileRepo },
        { provide: NotificationService, useValue: notificationService },
      ],
    }).compile();

    scheduler = module.get<F20AlertSchedulerService>(F20AlertSchedulerService);
  });

  afterAll(() => {
    if (origDisableCron !== undefined) {
      process.env.DISABLE_CRON = origDisableCron;
    } else {
      delete process.env.DISABLE_CRON;
    }
  });

  it('deduplicates watcher user IDs and aggregates expiry alerts across users', async () => {
    // Arrange
    watchlistRepo.find.mockResolvedValue([
      { userId: 10 },
      { userId: 10 },
      { userId: 22 },
    ]);
    notificationService.syncExpiryAlertsForUser
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);

    // Act
    const summary = await scheduler.syncAllWatchersExpiryAlerts(new Date('2026-12-25T08:00:00Z'));

    // Assert
    expect(watchlistRepo.find).toHaveBeenCalledWith({
      where: { isMuted: false, notifyCertExpiry: true },
      select: ['userId'],
    });
    expect(summary).toEqual({
      processedUsers: 2,
      triggeredCount: 3,
      failedUsers: 0,
      skipped: false,
    });
  });

  it('isolates per-user errors during expiry sweep without stopping remaining users', async () => {
    watchlistRepo.find.mockResolvedValue([{ userId: 1 }, { userId: 2 }]);
    notificationService.syncExpiryAlertsForUser
      .mockRejectedValueOnce(new Error('DB transient error'))
      .mockResolvedValueOnce(1);

    const summary = await scheduler.syncAllWatchersExpiryAlerts();

    expect(summary.processedUsers).toBe(2);
    expect(summary.triggeredCount).toBe(1);
    expect(summary.failedUsers).toBe(1);
    expect(summary.skipped).toBe(false);
  });

  it('sends weekly digests only for opted-in users and counts non-empty digests', async () => {
    profileRepo.find.mockResolvedValue([{ userId: 5 }, { userId: 8 }]);
    notificationService.generateWeeklyDigestForUser
      .mockResolvedValueOnce({ generated: true, reason: 'sent' })
      .mockResolvedValueOnce({ generated: false, reason: 'empty_week' });

    const summary = await scheduler.sendWeeklyWatchlistDigests();

    expect(profileRepo.find).toHaveBeenCalledWith({
      where: { weeklyDigestEnabled: true },
      select: ['userId'],
    });
    expect(summary).toEqual({
      processedUsers: 2,
      triggeredCount: 1,
      failedUsers: 0,
      skipped: false,
    });
  });

  it('skips both jobs when DISABLE_CRON=true', async () => {
    process.env.DISABLE_CRON = 'true';

    const exp = await scheduler.syncAllWatchersExpiryAlerts();
    const dig = await scheduler.sendWeeklyWatchlistDigests();

    expect(exp.skipped).toBe(true);
    expect(dig.skipped).toBe(true);
    expect(watchlistRepo.find).not.toHaveBeenCalled();
    expect(profileRepo.find).not.toHaveBeenCalled();
  });
});
