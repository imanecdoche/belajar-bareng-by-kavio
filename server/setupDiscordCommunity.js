import {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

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
      { name: 'pilih-notifikasi', kind: 'text' },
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

const topicRoles = [
  ['Ping • Kelas Gratis', 2450411],
  ['Ping • Kelas Terjadwal', 2450411],
  ['Ping • Pengumuman Kavio', 14423100],
  ['Ping • Sharing Ilmu', 2278485],
  ['Ping • Event Komunitas', 15844367],
  ['Ping • Materi Belajar', 6580335],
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
  let created = 0;

  for (const [name, color] of [['Siswa Kavio', '#2563eb'], ['Wali Murid', '#7c3aed']]) {
    let role = roles.find((item) => item.name === name);
    if (!role) role = await guild.roles.create({ name, color, reason: 'Struktur komunitas belajar Kavio' });
    accessRoles.set(name, role);
  }

  for (const [name, color] of topicRoles) {
    if (!roles.some((role) => role.name === name)) {
      await guild.roles.create({ name, color, hoist: false, mentionable: true, reason: 'Role notifikasi opt-in Kavio' });
      created += 1;
    }
  }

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

  const communityCategory = guild.channels.cache.find((channel) => channel.type === ChannelType.GuildCategory && channel.name === '💬 KOMUNITAS');
  const notificationChannel = guild.channels.cache.find((channel) => channel.name === 'pilih-notifikasi' && channel.parentId === communityCategory?.id);
  if (notificationChannel) {
    const messages = await notificationChannel.messages.fetch({ limit: 50 });
    const alreadyPosted = messages.some((message) => message.author.id === client.user.id && message.embeds.some((embed) => embed.title === 'Atur Notifikasi Kamu'));
    if (!alreadyPosted) {
      const rows = [0, 1].map((rowIndex) =>
        new ActionRowBuilder().addComponents(
          topicRoles.slice(rowIndex * 3, rowIndex * 3 + 3).map(([name]) =>
            new ButtonBuilder()
              .setCustomId(`topic:${name}`)
              .setLabel(name.replace('Ping • ', ''))
              .setStyle(ButtonStyle.Secondary),
          ),
        ),
      );
      await notificationChannel.send({
        embeds: [new EmbedBuilder()
          .setColor(0x2563eb)
          .setTitle('Atur Notifikasi Kamu')
          .setDescription('Klik tombol topik untuk mengaktifkan atau mematikan ping. Kamu hanya akan mendapat mention dari topik yang dipilih.')
          .setFooter({ text: 'Pilihan dapat diubah kapan saja.' })],
        components: rows,
      });
      console.info('[discord-setup] Embed reaction role dikirim ke #pilih-notifikasi.');
    }
  }

  console.info(`[discord-setup] ${guild.name}: ${created} item dibuat; item yang sudah ada dilewati.`);
  client.destroy();
});

client.login(token);
