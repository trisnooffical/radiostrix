const { spawn } = require('node:child_process');
const {
  AudioPlayerStatus,
  StreamType,
  createAudioPlayer,
  createAudioResource,
  entersState,
  joinVoiceChannel,
  VoiceConnectionStatus,
} = require('@discordjs/voice');
const { Client, GatewayIntentBits } = require('discord.js');
const ffmpegPath = require('ffmpeg-static');

const token = process.env.DISCORD_TOKEN;
const voiceChannelId = process.env.VOICE_CHANNEL_ID;
const streamUrl =
  process.env.RADIO_STREAM_URL ||
  'http://stream-source.lovecraftclan.com.tr:9011/TheStrixENRadio.mp3';

if (!token || !voiceChannelId) {
  console.error('Set DISCORD_TOKEN and VOICE_CHANNEL_ID in the server environment.');
  process.exit(1);
}

if (!ffmpegPath) {
  console.error('FFmpeg binary is unavailable. Check the ffmpeg-static installation.');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const player = createAudioPlayer();
let connection;
let ffmpeg;
let restartTimer;
let shuttingDown = false;

function startStream() {
  if (
    player.state.status === AudioPlayerStatus.Playing ||
    player.state.status === AudioPlayerStatus.Buffering
  ) {
    return;
  }

  if (ffmpeg && ffmpeg.exitCode === null) {
    ffmpeg.kill();
  }

  console.log('Starting radio stream.');
  ffmpeg = spawn(
    ffmpegPath,
    [
      '-nostdin',
      '-hide_banner',
      '-loglevel',
      'error',
      '-reconnect',
      '1',
      '-reconnect_streamed',
      '1',
      '-reconnect_delay_max',
      '5',
      '-i',
      streamUrl,
      '-vn',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      'pipe:1',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  ffmpeg.stderr.on('data', (data) => {
    console.error(`FFmpeg: ${data.toString().trim()}`);
  });
  ffmpeg.on('error', (error) => {
    console.error('Could not start FFmpeg:', error);
    scheduleRestart();
  });
  ffmpeg.on('close', (code) => {
    if (code !== 0) {
      console.error(`FFmpeg exited with code ${code}.`);
      scheduleRestart();
    }
  });

  player.play(
    createAudioResource(ffmpeg.stdout, {
      inputType: StreamType.Raw,
    })
  );
}

function scheduleRestart() {
  if (shuttingDown || restartTimer) return;

  restartTimer = setTimeout(() => {
    restartTimer = undefined;
    startStream();
  }, 5000);
}

player.on(AudioPlayerStatus.Idle, scheduleRestart);
player.on('error', (error) => {
  console.error('Audio player error:', error);
  scheduleRestart();
});

client.once('ready', async (readyClient) => {
  try {
    const channel = await readyClient.channels.fetch(voiceChannelId);
    if (!channel || !channel.isVoiceBased() || !channel.guild) {
      throw new Error('VOICE_CHANNEL_ID must point to a server voice or stage channel.');
    }

    connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: channel.guildId,
      adapterCreator: channel.guild.voiceAdapterCreator,
      selfDeaf: true,
    });
    connection.subscribe(player);
    connection.on('error', (error) => {
      console.error('Voice connection error:', error);
    });

    await entersState(connection, VoiceConnectionStatus.Ready, 30_000);
    console.log(`Connected to #${channel.name} as ${readyClient.user.tag}.`);
    startStream();
  } catch (error) {
    console.error('Could not start the radio:', error);
    process.exitCode = 1;
    await shutdown();
  }
});

client.on('error', (error) => {
  console.error('Discord client error:', error);
});

function shutdown() {
  shuttingDown = true;
  if (restartTimer) clearTimeout(restartTimer);
  player.stop();
  if (ffmpeg && ffmpeg.exitCode === null) ffmpeg.kill();
  if (connection) connection.destroy();
  client.destroy();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

client.login(token).catch((error) => {
  console.error('Discord login failed:', error);
  process.exitCode = 1;
});
