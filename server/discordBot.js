import {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  REST,
  Routes,
  SlashCommandBuilder,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

const commands = [
  new SlashCommandBuilder()
    .setName('ikuti-topik')
    .setDescription('Pilih role notifikasi topik.')
    .addStringOption((option) =>
      option
        .setName('topik')
        .setDescription('Topik yang ingin kamu ikuti.')
        .setRequired(true)
        .addChoices(
          { name: 'Kelas Gratis', value: 'Ping • Kelas Gratis' },
          { name: 'Kelas Terjadwal', value: 'Ping • Kelas Terjadwal' },
          { name: 'Pengumuman Kavio', value: 'Ping • Pengumuman Kavio' },
          { name: 'Sharing Ilmu', value: 'Ping • Sharing Ilmu' },
          { name: 'Event Komunitas', value: 'Ping • Event Komunitas' },
          { name: 'Materi Belajar', value: 'Ping • Materi Belajar' },
        ),
    ),
  new SlashCommandBuilder()
    .setName('berhenti-topik')
    .setDescription('Berhenti menerima role notifikasi topik.')
    .addStringOption((option) =>
      option
        .setName('topik')
        .setDescription('Topik yang ingin dihentikan.')
        .setRequired(true)
        .addChoices(
          { name: 'Kelas Gratis', value: 'Ping • Kelas Gratis' },
          { name: 'Kelas Terjadwal', value: 'Ping • Kelas Terjadwal' },
          { name: 'Pengumuman Kavio', value: 'Ping • Pengumuman Kavio' },
          { name: 'Sharing Ilmu', value: 'Ping • Sharing Ilmu' },
          { name: 'Event Komunitas', value: 'Ping • Event Komunitas' },
          { name: 'Materi Belajar', value: 'Ping • Materi Belajar' },
        ),
    ),
  new SlashCommandBuilder().setName('topik-saya').setDescription('Lihat role notifikasi yang kamu ikuti.'),
  new SlashCommandBuilder().setName('server-info').setDescription('Lihat ringkasan server.'),
  new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Kirim pengumuman ke channel ini.')
    .addStringOption((option) => option.setName('pesan').setDescription('Isi pengumuman.').setRequired(true)),
  new SlashCommandBuilder().setName('members').setDescription('Lihat jumlah anggota server.'),
  new SlashCommandBuilder()
    .setName('channel-create')
    .setDescription('Buat channel teks baru.')
    .addStringOption((option) => option.setName('nama').setDescription('Nama channel.').setRequired(true))
    .addChannelOption((option) =>
      option
        .setName('kategori')
        .setDescription('Kategori tujuan (opsional).')
        .addChannelTypes(ChannelType.GuildCategory),
    ),
  new SlashCommandBuilder()
    .setName('category-create')
    .setDescription('Buat kategori baru.')
    .addStringOption((option) => option.setName('nama').setDescription('Nama kategori.').setRequired(true)),
  new SlashCommandBuilder()
    .setName('channel-delete')
    .setDescription('Hapus channel yang dipilih.')
    .addChannelOption((option) => option.setName('channel').setDescription('Channel yang dihapus.').setRequired(true)),
  new SlashCommandBuilder()
    .setName('role-create')
    .setDescription('Buat role baru.')
    .addStringOption((option) => option.setName('nama').setDescription('Nama role.').setRequired(true))
    .addStringOption((option) => option.setName('warna').setDescription('Warna hex, misalnya #2563eb.')),
  new SlashCommandBuilder()
    .setName('role-delete')
    .setDescription('Hapus role yang dipilih.')
    .addRoleOption((option) => option.setName('role').setDescription('Role yang dihapus.').setRequired(true)),
  new SlashCommandBuilder()
    .setName('role-add')
    .setDescription('Tambahkan role ke anggota.')
    .addUserOption((option) => option.setName('anggota').setDescription('Anggota target.').setRequired(true))
    .addRoleOption((option) => option.setName('role').setDescription('Role yang ditambahkan.').setRequired(true)),
  new SlashCommandBuilder()
    .setName('role-remove')
    .setDescription('Hapus role dari anggota.')
    .addUserOption((option) => option.setName('anggota').setDescription('Anggota target.').setRequired(true))
    .addRoleOption((option) => option.setName('role').setDescription('Role yang dihapus.').setRequired(true)),
  new SlashCommandBuilder()
    .setName('channel-permission')
    .setDescription('Atur izin lihat dan kirim untuk role pada channel.')
    .addChannelOption((option) => option.setName('channel').setDescription('Channel target.').setRequired(true))
    .addRoleOption((option) => option.setName('role').setDescription('Role target.').setRequired(true))
    .addBooleanOption((option) => option.setName('lihat').setDescription('Boleh melihat channel.').setRequired(true))
    .addBooleanOption((option) => option.setName('kirim').setDescription('Boleh mengirim pesan.').setRequired(true)),
  new SlashCommandBuilder()
    .setName('bot-nickname')
    .setDescription('Ubah nama panggilan bot di server ini.')
    .addStringOption((option) => option.setName('nama').setDescription('Nama panggilan baru.').setRequired(true)),
  new SlashCommandBuilder()
    .setName('member-kick')
    .setDescription('Keluarkan anggota dari server.')
    .addUserOption((option) => option.setName('anggota').setDescription('Anggota target.').setRequired(true))
    .addStringOption((option) => option.setName('alasan').setDescription('Alasan tindakan.')),
  new SlashCommandBuilder()
    .setName('member-ban')
    .setDescription('Ban anggota dari server.')
    .addUserOption((option) => option.setName('anggota').setDescription('Anggota target.').setRequired(true))
    .addStringOption((option) => option.setName('alasan').setDescription('Alasan tindakan.')),
  new SlashCommandBuilder()
    .setName('member-timeout')
    .setDescription('Timeout anggota.')
    .addUserOption((option) => option.setName('anggota').setDescription('Anggota target.').setRequired(true))
    .addIntegerOption((option) =>
      option.setName('menit').setDescription('Durasi timeout, 1-40320 menit.').setRequired(true).setMinValue(1).setMaxValue(40320),
    )
    .addStringOption((option) => option.setName('alasan').setDescription('Alasan tindakan.')),
].map((command) => command.setDefaultMemberPermissions(PermissionFlagsBits.Administrator).toJSON());

const DEFAULT_DISCORD_GUILD_ID = '1583300333306908726';
const DEFAULT_DISCORD_ANNOUNCEMENT_CHANNEL_ID = '1583323064068870144';
const DEFAULT_DISCORD_FREE_CLASS_ROLE_ID = '1583326501829611560';

export async function sendScheduleAnnouncement(schedule) {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!token) throw new Error('Bot Discord belum dikonfigurasi.');
  const channelId = process.env.DISCORD_ANNOUNCEMENT_CHANNEL_ID || DEFAULT_DISCORD_ANNOUNCEMENT_CHANNEL_ID;
  const roleId = process.env.DISCORD_FREE_CLASS_ROLE_ID || DEFAULT_DISCORD_FREE_CLASS_ROLE_ID;
  const publicBase = process.env.PUBLIC_APP_URL || 'https://bbkavio.vercel.app';
  const link = `${publicBase.replace(/\/$/, '')}/jadwal/${encodeURIComponent(schedule.id)}`;
  const when = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Jakarta',
  }).format(new Date(schedule.scheduledAt)) + ' WIB';
  const payload = {
    content: `<@&${roleId}>`,
    embeds: [{
      title: `Kelas Gratis: ${schedule.className}`,
      description: 'Ada kelas gratis yang bisa kamu ikuti bersama komunitas Kavio Academy.',
      color: 0x0052ff,
      fields: [
        { name: 'Materi', value: schedule.material || '-', inline: true },
        { name: 'Pengajar', value: schedule.teacherName || '-', inline: true },
        { name: 'Jadwal', value: when, inline: false },
        { name: 'Kapasitas', value: schedule.maxParticipants > 0 ? `${schedule.maxParticipants} peserta` : 'Tidak terbatas', inline: true },
        { name: 'Yang tertarik', value: `${schedule.interestedCount || 0} orang`, inline: true },
        { name: 'Kode Kelas', value: schedule.roomCode || '-', inline: true },
      ],
      footer: { text: 'Belajar Bareng by Kavio Academy' },
      timestamp: new Date().toISOString(),
    }],
    components: [{ type: 1, components: [{ type: 2, style: 5, label: 'Buka Detail Kelas', url: link }] }],
  };
  const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body?.message || `Discord menolak pengumuman (${response.status}).`);
  }
  const message = await response.json();
  return { messageId: message.id, channelId };
}

function isAdministrator(interaction) {
  return Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.Administrator));
}

async function registerCommands(clientId, guildId, token) {
  const rest = new REST({ version: '10' }).setToken(token);
  const route = guildId
    ? Routes.applicationGuildCommands(clientId, guildId)
    : Routes.applicationCommands(clientId);
  await rest.put(route, { body: commands });
}

export async function startDiscordBot() {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!token) {
    console.info('[discord] DISCORD_BOT_TOKEN belum diatur; bot tidak dijalankan.');
    return null;
  }

  const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });
  client.once('ready', async (readyClient) => {
    try {
      await registerCommands(readyClient.user.id, process.env.DISCORD_GUILD_ID?.trim(), token);
      console.info(`[discord] Bot aktif sebagai ${readyClient.user.tag}. Perintah admin terdaftar.`);
    } catch (error) {
      console.error('[discord] Gagal mendaftarkan perintah:', error.message);
    }
  });

  client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton() && interaction.customId.startsWith('topic:')) {
      const roleName = interaction.customId.slice('topic:'.length);
      const role = interaction.guild.roles.cache.find((item) => item.name === roleName);
      if (!role) {
        await interaction.reply({ content: 'Role topik belum tersedia.', ephemeral: true });
        return;
      }
      const member = await interaction.guild.members.fetch(interaction.user.id);
      if (member.roles.cache.has(role.id)) {
        await member.roles.remove(role, 'Reaction role opt-out');
        await interaction.reply({ content: `Notifikasi **${role.name}** dimatikan.`, ephemeral: true });
      } else {
        await member.roles.add(role, 'Reaction role opt-in');
        await interaction.reply({ content: `Notifikasi **${role.name}** diaktifkan.`, ephemeral: true });
      }
      return;
    }
    if (!interaction.isChatInputCommand()) return;
    if (['ikuti-topik', 'berhenti-topik', 'topik-saya'].includes(interaction.commandName)) {
      const member = await interaction.guild.members.fetch(interaction.user.id);
      const topicRoles = member.roles.cache.filter((role) => role.name.startsWith('Ping • '));
      if (interaction.commandName === 'topik-saya') {
        await interaction.reply({ content: topicRoles.size ? `Topik yang kamu ikuti:\n${topicRoles.map((role) => `• ${role.name}`).join('\n')}` : 'Kamu belum mengikuti topik apa pun.', ephemeral: true });
      } else {
        const roleName = interaction.options.getString('topik', true);
        const role = interaction.guild.roles.cache.find((item) => item.name === roleName);
        if (!role) throw new Error('Role topik belum tersedia.');
        if (interaction.commandName === 'ikuti-topik') {
          await member.roles.add(role, 'Opt-in notifikasi topik');
          await interaction.reply({ content: `Kamu sekarang mengikuti **${role.name}**.`, ephemeral: true });
        } else {
          await member.roles.remove(role, 'Opt-out notifikasi topik');
          await interaction.reply({ content: `Notifikasi **${role.name}** dihentikan.`, ephemeral: true });
        }
      }
      return;
    }
    if (!isAdministrator(interaction)) {
      await interaction.reply({ content: 'Perintah ini hanya untuk administrator server.', ephemeral: true });
      return;
    }

    try {
      if (interaction.commandName === 'server-info') {
        await interaction.reply({
          content: `**${interaction.guild.name}**\nAnggota: ${interaction.guild.memberCount}\nChannel: ${interaction.guild.channels.cache.size}\nRole: ${interaction.guild.roles.cache.size}`,
          ephemeral: true,
        });
      } else if (interaction.commandName === 'announce') {
        await interaction.channel.send({ content: interaction.options.getString('pesan', true) });
        await interaction.reply({ content: 'Pengumuman terkirim.', ephemeral: true });
      } else if (interaction.commandName === 'members') {
        const members = await interaction.guild.members.fetch();
        await interaction.reply({ content: `Total anggota terdeteksi: ${members.size}.`, ephemeral: true });
      } else if (interaction.commandName === 'channel-create') {
        const channel = await interaction.guild.channels.create({
          name: interaction.options.getString('nama', true),
          type: ChannelType.GuildText,
          parent: interaction.options.getChannel('kategori')?.id,
        });
        await interaction.reply({ content: `Channel dibuat: ${channel}.`, ephemeral: true });
      } else if (interaction.commandName === 'category-create') {
        const category = await interaction.guild.channels.create({
          name: interaction.options.getString('nama', true),
          type: ChannelType.GuildCategory,
          reason: 'Dibuat oleh administrator melalui Kavio Assistant',
        });
        await interaction.reply({ content: `Kategori dibuat: ${category.name}.`, ephemeral: true });
      } else if (interaction.commandName === 'channel-delete') {
        const channel = interaction.options.getChannel('channel', true);
        await channel.delete('Dihapus oleh administrator melalui Kavio Assistant');
        await interaction.reply({ content: 'Channel dihapus.', ephemeral: true });
      } else if (interaction.commandName === 'role-create') {
        const color = interaction.options.getString('warna')?.trim();
        const role = await interaction.guild.roles.create({
          name: interaction.options.getString('nama', true),
          color: color || undefined,
          reason: 'Dibuat oleh administrator melalui Kavio Assistant',
        });
        await interaction.reply({ content: `Role dibuat: ${role}.`, ephemeral: true });
      } else if (interaction.commandName === 'role-delete') {
        const role = interaction.options.getRole('role', true);
        await role.delete('Dihapus oleh administrator melalui Kavio Assistant');
        await interaction.reply({ content: 'Role dihapus.', ephemeral: true });
      } else if (interaction.commandName === 'role-add' || interaction.commandName === 'role-remove') {
        const member = await interaction.guild.members.fetch(interaction.options.getUser('anggota', true).id);
        const role = interaction.options.getRole('role', true);
        if (interaction.commandName === 'role-add') await member.roles.add(role, 'Ditambahkan oleh administrator');
        else await member.roles.remove(role, 'Dihapus oleh administrator');
        await interaction.reply({ content: interaction.commandName === 'role-add' ? 'Role ditambahkan.' : 'Role dihapus dari anggota.', ephemeral: true });
      } else if (interaction.commandName === 'channel-permission') {
        const channel = interaction.options.getChannel('channel', true);
        const role = interaction.options.getRole('role', true);
        await channel.permissionOverwrites.edit(role, {
          ViewChannel: interaction.options.getBoolean('lihat', true),
          SendMessages: interaction.options.getBoolean('kirim', true),
        });
        await interaction.reply({ content: 'Permission channel diperbarui.', ephemeral: true });
      } else if (interaction.commandName === 'bot-nickname') {
        await interaction.guild.members.me.setNickname(interaction.options.getString('nama', true), 'Diubah oleh administrator');
        await interaction.reply({ content: 'Nama panggilan bot diperbarui.', ephemeral: true });
      } else if (interaction.commandName === 'member-kick') {
        const member = await interaction.guild.members.fetch(interaction.options.getUser('anggota', true).id);
        await member.kick(interaction.options.getString('alasan') || 'Tindakan administrator');
        await interaction.reply({ content: 'Anggota dikeluarkan.', ephemeral: true });
      } else if (interaction.commandName === 'member-ban') {
        const user = interaction.options.getUser('anggota', true);
        await interaction.guild.members.ban(user, { reason: interaction.options.getString('alasan') || 'Tindakan administrator' });
        await interaction.reply({ content: 'Anggota diban.', ephemeral: true });
      } else if (interaction.commandName === 'member-timeout') {
        const member = await interaction.guild.members.fetch(interaction.options.getUser('anggota', true).id);
        const minutes = interaction.options.getInteger('menit', true);
        await member.timeout(minutes * 60 * 1000, interaction.options.getString('alasan') || 'Tindakan administrator');
        await interaction.reply({ content: `Timeout diterapkan selama ${minutes} menit.`, ephemeral: true });
      }
    } catch (error) {
      const content = `Gagal menjalankan perintah: ${error.message}`;
      if (interaction.replied || interaction.deferred) await interaction.followUp({ content, ephemeral: true });
      else await interaction.reply({ content, ephemeral: true });
    }
  });

  await client.login(token);
  return client;
}
