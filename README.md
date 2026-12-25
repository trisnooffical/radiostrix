# Radio Strix Discord Bot

Bot Node.js yang otomatis masuk ke voice channel Discord dan memutar siaran radio live The Strix EN Radio terus-menerus (bukan memutar file MP3 lokal). URL berakhiran `.mp3` itu adalah alamat stream radionya. Jika stream terputus atau selesai, bot mencoba menyambungkan kembali setelah 5 detik.

## Menjalankan di Wispbyte

1. Buat bot di [Discord Developer Portal](https://discord.com/developers/applications), undang ke server dengan izin **Connect** dan **Speak**, lalu salin token bot.
2. Salin ID voice channel Discord: aktifkan **Developer Mode** di Discord, klik kanan channel, lalu pilih **Copy Channel ID**.
3. Di menu **Startup/Environment Variables** Wispbyte, tambahkan:
   - `DISCORD_TOKEN` = token bot (jangan bagikan atau masukkan ke GitHub)
   - `VOICE_CHANNEL_ID` = ID channel voice tujuan
   - `RADIO_STREAM_URL` = `http://stream-source.lovecraftclan.com.tr:9011/TheStrixENRadio.mp3` (opsional; URL tersebut sudah menjadi default)
4. Pastikan server menggunakan Node.js 20.18 atau lebih baru. Deploy file proyek ini dan pastikan dependency dari `package.json` terpasang (`npm install`), lalu jalankan `npm start`. Jika panel menyediakan satu kolom startup command, gunakan `npm install && npm start`.
5. Atur server agar otomatis menyala kembali setelah crash atau restart, jika opsi tersebut tersedia di panel Wispbyte.

Bot perlu tetap online dan memiliki izin untuk melihat, bergabung, serta berbicara di channel. Bot ini akan selalu masuk ke satu channel yang ditentukan melalui `VOICE_CHANNEL_ID`.
