import { LEVEL_RANK } from '../config/riskRules.js';

export function createAlertService({ db, emailService, syncService, config }) {
  const hasDb = () => Boolean(config?.DATABASE_URL);

  async function deliverEmailWithRetry({ notificationId, alertId, toEmail, toName, subject, htmlContent, textContent }) {
    const maxAttempts = 2;
    let lastError = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await emailService.sendEmail({
          toEmail,
          toName,
          subject,
          htmlContent,
          textContent,
        });
        if (res.skipped) {
          await db.notificationDeliveryLog.create({
            data: {
              notificationId,
              alertId: alertId || null,
              channel: 'EMAIL',
              status: 'FAILED',
              attempts: attempt,
              errorMessage: res.reason || 'Email provider unconfigured',
            },
          });
          return { delivered: false, attempts: attempt };
        }
        await db.notificationDeliveryLog.create({
          data: {
            notificationId,
            alertId: alertId || null,
            channel: 'EMAIL',
            status: 'SENT',
            attempts: attempt,
            providerMessageId: res.messageId || null,
            sentAt: new Date(),
          },
        });
        return { delivered: true, attempts: attempt };
      } catch (err) {
        lastError = err;
      }
    }

    await db.notificationDeliveryLog.create({
      data: {
        notificationId,
        alertId: alertId || null,
        channel: 'EMAIL',
        status: 'FAILED',
        attempts: maxAttempts,
        errorMessage: lastError?.message || 'Email delivery failed',
      },
    });
    return { delivered: false, attempts: maxAttempts };
  }

  async function createDedupedNotification({
    user,
    alertId = null,
    destinationId = null,
    title,
    message,
    severity = 'MODERATE',
    dedupKey,
    inAppEnabled = true,
    emailEnabled = false,
  }) {
    const existing = await db.notification.findUnique({ where: { dedupKey } });
    if (existing) {
      return { created: false, duplicate: true, notification: existing };
    }

    const notification = await db.notification.create({
      data: {
        userId: user.id,
        alertId,
        destinationId,
        title,
        message,
        severity,
        dedupKey,
        isRead: !inAppEnabled,
      },
    });

    if (inAppEnabled) {
      await db.notificationDeliveryLog.create({
        data: {
          notificationId: notification.id,
          alertId,
          channel: 'IN_APP',
          status: 'SENT',
          attempts: 1,
          sentAt: new Date(),
        },
      });
    }

    if (emailEnabled && user.email) {
      await deliverEmailWithRetry({
        notificationId: notification.id,
        alertId,
        toEmail: user.email,
        toName: user.name,
        subject: `[SafeWay ${severity}] ${title}`,
        htmlContent: `<p><strong>${title}</strong></p><p>${message}</p><p><small>Advisory notice — confirm with official authorities.</small></p>`,
        textContent: `${title}\n\n${message}\n\nAdvisory notice — confirm with official authorities.`,
      });
    }

    return { created: true, duplicate: false, notification };
  }

  async function runScheduledEvaluation({ now = new Date() } = {}) {
    if (!hasDb()) {
      return {
        skipped: true,
        reason: 'DATABASE_URL not configured',
        destinationsSynced: 0,
        notificationsCreated: 0,
        remindersSent: 0,
      };
    }

    const destinations = await db.destination.findMany();
    let notificationsCreated = 0;
    let duplicatesSkipped = 0;
    let remindersSent = 0;

    const todayKey = now.toISOString().slice(0, 10);

    for (const dest of destinations) {
      const previousSnapshots = await db.riskSnapshot.findMany({
        where: { destinationId: dest.id },
        orderBy: { recordedAt: 'desc' },
        take: 1,
      });
      const prevLevel = previousSnapshots[0]?.overallLevel || 'UNKNOWN';

      const evaluated = await syncService.evaluateAndCacheDestination(dest, { forceRefresh: true });
      const subs = await db.alertSubscription.findMany({
        where: { destinationId: dest.id, active: true },
        include: { user: true },
      });

      if (subs.length === 0) continue;

      const severityRose =
        LEVEL_RANK[evaluated.overallLevel] > LEVEL_RANK[prevLevel] &&
        LEVEL_RANK[evaluated.overallLevel] >= LEVEL_RANK.MODERATE;

      for (const sub of subs) {
        const minRank = LEVEL_RANK[sub.minSeverity] ?? LEVEL_RANK.MODERATE;

        if (severityRose && LEVEL_RANK[evaluated.overallLevel] >= minRank) {
          const res = await createDedupedNotification({
            user: sub.user,
            destinationId: dest.id,
            title: `${dest.name} risk rose to ${evaluated.overallLevel}`,
            message: `Overall risk for ${dest.name}, ${dest.countryName} changed from ${prevLevel} to ${evaluated.overallLevel} (${evaluated.overallScore}/100).`,
            severity: evaluated.overallLevel,
            dedupKey: `sev-rise:${sub.userId}:${dest.id}:${evaluated.overallLevel}:${todayKey}`,
            inAppEnabled: sub.inAppEnabled,
            emailEnabled: sub.emailEnabled,
          });
          if (res.created) notificationsCreated++;
          else duplicatesSkipped++;
        }

        const storedAlerts = await db.alert.findMany({
          where: { destinationId: dest.id },
          orderBy: { lastUpdatedAt: 'desc' },
          take: 10,
        });

        for (const alert of storedAlerts) {
          if (
            sub.categories.includes(alert.category) &&
            LEVEL_RANK[alert.severity] >= minRank
          ) {
            const res = await createDedupedNotification({
              user: sub.user,
              alertId: alert.id,
              destinationId: dest.id,
              title: `${dest.name}: ${alert.title}`,
              message: `${alert.summary} (Source: ${alert.source})`,
              severity: alert.severity,
              dedupKey: `alert:${sub.userId}:${alert.id}`,
              inAppEnabled: sub.inAppEnabled,
              emailEnabled: sub.emailEnabled,
            });
            if (res.created) notificationsCreated++;
            else duplicatesSkipped++;
          }
        }
      }
    }

    const upcomingTrips = await db.travelPlan.findMany({
      where: { startDate: { gte: now } },
      include: { user: true, destination: true },
    });

    for (const trip of upcomingTrips) {
      const daysUntil = Math.ceil((new Date(trip.startDate) - now) / (24 * 60 * 60 * 1000));
      if (daysUntil <= 7 && daysUntil > 1 && !trip.reminder7dSentAt) {
        const res = await createDedupedNotification({
          user: trip.user,
          destinationId: trip.destinationId,
          title: `7-Day Trip Reminder: ${trip.destination.name}`,
          message: `Your trip "${trip.title}" to ${trip.destination.name}, ${trip.destination.countryName} starts in ${daysUntil} day(s). Review current advisories and checklist.`,
          severity: 'LOW',
          dedupKey: `trip-7d:${trip.id}`,
          inAppEnabled: true,
          emailEnabled: true,
        });
        await db.travelPlan.update({
          where: { id: trip.id },
          data: { reminder7dSentAt: now },
        });
        if (res.created) {
          remindersSent++;
          notificationsCreated++;
        }
      }

      if (daysUntil <= 1 && daysUntil >= 0 && !trip.reminder1dSentAt) {
        const res = await createDedupedNotification({
          user: trip.user,
          destinationId: trip.destinationId,
          title: `24-Hour Departure Briefing: ${trip.destination.name}`,
          message: `Your trip "${trip.title}" to ${trip.destination.name} departs within 24 hours. Check latest weather gusts, alerts, and local emergency contacts.`,
          severity: 'MODERATE',
          dedupKey: `trip-1d:${trip.id}`,
          inAppEnabled: true,
          emailEnabled: true,
        });
        await db.travelPlan.update({
          where: { id: trip.id },
          data: { reminder1dSentAt: now },
        });
        if (res.created) {
          remindersSent++;
          notificationsCreated++;
        }
      }
    }

    return {
      skipped: false,
      destinationsSynced: destinations.length,
      notificationsCreated,
      duplicatesSkipped,
      remindersSent,
      ranAt: now.toISOString(),
    };
  }

  return {
    createDedupedNotification,
    runScheduledEvaluation,
  };
}
