import { Channel, PrismaClient, Region } from "@prisma/client";

const prisma = new PrismaClient();

const defaultPreferences: Array<{
  notificationType: string;
  channel: Channel;
  enabled: boolean;
}> = [
  { notificationType: "transactional_email", channel: Channel.email, enabled: true },
  { notificationType: "transactional_sms", channel: Channel.sms, enabled: true },
  { notificationType: "transactional_push", channel: Channel.push, enabled: true },
  { notificationType: "marketing_email", channel: Channel.email, enabled: false },
  { notificationType: "marketing_sms", channel: Channel.sms, enabled: false },
  { notificationType: "marketing_push", channel: Channel.push, enabled: false },
  { notificationType: "marketing_messenger", channel: Channel.messenger, enabled: false },
];

async function main() {
  for (const pref of defaultPreferences) {
    await prisma.defaultPreference.upsert({
      where: {
        notificationType_channel: {
          notificationType: pref.notificationType,
          channel: pref.channel,
        },
      },
      create: pref,
      update: { enabled: pref.enabled },
    });
  }

  await prisma.globalPolicy.upsert({
    where: {
      notificationType_channel_region: {
        notificationType: "marketing_sms",
        channel: Channel.sms,
        region: Region.EU,
      },
    },
    create: {
      notificationType: "marketing_sms",
      channel: Channel.sms,
      region: Region.EU,
      effect: "deny",
    },
    update: {},
  });

  console.log("Seed completed");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
