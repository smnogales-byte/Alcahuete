import { prisma } from "../config/database";

export const settingsService = {
  async list() {
    const settings = await prisma.setting.findMany();
    return settings.reduce(
      (acc: Record<string, string>, s: { key: string; value: string }) => ({
        ...acc,
        [s.key]: s.value,
      }),
      {}
    );
  },

  async save(data: { key: string; value: string } | { key: string; value: string }[]) {
    if (Array.isArray(data)) {
      const updates = await Promise.all(
        data.map((item) =>
          prisma.setting.upsert({
            where: { key: item.key },
            update: { value: item.value.toString() },
            create: { key: item.key, value: item.value.toString() },
          })
        )
      );
      return { success: true, count: updates.length };
    }

    const { key, value } = data;
    return prisma.setting.upsert({
      where: { key },
      update: { value: value.toString() },
      create: { key, value: value.toString() },
    });
  },
};
