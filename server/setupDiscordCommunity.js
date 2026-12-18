import { Client, GatewayIntentBits, ChannelType, PermissionFlagsBits } from 'discord.js';

const guildId = process.argv[2];
const token = process.env.DISCORD_BOT_TOKEN?.trim();

if (!guildId || !token) {
  throw new Error('Gunakan: node --env-file=server/.env setupDiscordCommunity.js <GUILD_ID>');
}

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

const layout = [
  {
    category: '📢 INFORMASI RESMI',
    channels: [
      { name: 'pengumuman-kelas-gratis', kind: 'text', announcement: true },
      { name: 'pengumuman-kavio', kind: 'text', announcement: true },
    ],
  },
  {
    category: '🎓 SISWA KAVIO',
    access: 'Siswa Kavio',
    channels: [
      { name: 'siswa-resmi-kavio', kind: 'text' },
      { name: 'bantuan-siswa', kind: 'text' },
    ],
  },
  {
    category: '👨‍👩‍👧 WALI MURID',
    access: 'Wali Murid',
    channels: [
      { name: 'info-wali', kind: 'text' },
      { name: 'tanya-jawab-wali', kind: 'text' },
    ],
  },
  {
    category: '📚 RUANG BELAJAR',
    channels: [
      { name: 'belajar-bareng', kind: 'text' },
      { name: 'tanya-jawab', kind: 'text' },
      { name: 'sharing-ilmu', kind: 'text' },
      { name: 'materi-dan-referensi', kind: 'text' },
      { name: 'tugas-dan-latihan', kind: 'text' },
    ],
  },
  {
    category: '💬 KOMUNITAS',
    channels: [
      { name: 'ngobrol', kind: 'text' },
      { name: 'perkenalan', kind: 'text' },
      { name: 'karya-dan-pencapaian', kind: 'text' },
    ],
  },
  {
    category: '🔊 VOICE BELAJAR',
    channels: [
      { name: 'Ruang Belajar', kind: 'voice' },
      { name: 'Ngobrol Santai', kind: 'voice' },
    ],
  },
];

function overwriteFor(accessRole, announcement, everyoneId) {
  if (accessRole) {
    return [
      { id: everyoneId, deny: [PermissionFlagsBits.ViewChannel] },
      { id: accessRole.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
    ];
  }
  if (announcement) {
    return [{ id: everyoneId, allow: [PermissionFlagsBits.ViewChannel], deny: [PermissionFlagsBits.SendMessages] }];
  }
  return undefined;
}

client.once('ready', async () => {
  const guild = await client.guilds.fetch(guildId);
  const channels = await guild.channels.fetch();
  const roles = await guild.roles.fetch();
  const everyoneId = guild.id;
  const accessRoles = new Map();

  for (const [name, color] of [['Siswa Kavio', '#2563eb'], ['Wali Murid', '#7c3aed']]) {
    let role = roles.find((item) => item.name === name);
    if (!role) role = await guild.roles.create({ name, color, reason: 'Struktur komunitas belajar Kavio' });
    accessRoles.set(name, role);
  }

  let created = 0;
  for (const group of layout) {
    let category = channels.find((channel) => channel.type === ChannelType.GuildCategory && channel.name === group.category);
    const accessRole = group.access ? accessRoles.get(group.access) : null;
    const overwrites = overwriteFor(accessRole, false, everyoneId);
    if (!category) {
      category = await guild.channels.create({
        name: group.category,
        type: ChannelType.GuildCategory,
        permissionOverwrites: overwrites,
        reason: 'Struktur komunitas belajar Kavio',
      });
      created += 1;
    }

    for (const channelSpec of group.channels) {
      const existing = channels.find((channel) => channel.parentId === category.id && channel.name === channelSpec.name);
      if (existing) continue;
      await guild.channels.create({
        name: channelSpec.name,
        type: channelSpec.kind === 'voice' ? ChannelType.GuildVoice : ChannelType.GuildText,
        parent: category.id,
        permissionOverwrites: overwriteFor(accessRole, channelSpec.announcement, everyoneId),
        reason: 'Struktur komunitas belajar Kavio',
      });
      created += 1;
    }
  }

  console.info(`[discord-setup] ${guild.name}: ${created} item dibuat; item yang sudah ada dilewati.`);
  client.destroy();
});

client.login(token);
