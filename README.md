# Walimatul Urus Polaroid

PWA tetamu untuk satu majlis pada satu masa. Projek ini melaksanakan Prompt 8 sahaja. Laluan utama ialah `/kahwin` dan `/kahwin.html`. Dalam projek kendiri ini, `/` turut membuka kamera kahwin. Jika digabungkan dengan PWA lain, semak semula skop service worker, manifest dan penghalaan akar.

## Mula di komputer

Gunakan Node.js 22.12+ atau 24 dan npm. Jalankan arahan dalam direktori projek.

```sh
npm ci
npm run dev
```

Buka alamat pelayan Vite dengan laluan `/kahwin`. Kamera memerlukan HTTPS atau localhost. Foto Aiman & Hana ialah contoh janaan AI. Tekan **Guna foto contoh** untuk mencuba tanpa memberi akses kamera. Foto kamera atau fail pilihan dipotong segi empat sama dari tengah. Pilih penapis, tulis nama dan ucapan, kemudian tekan **Simpan Polaroid**. Pengguna boleh memuat turun PNG 1080 × 1380 atau berkongsi melalui pelayar yang menyokong perkongsian fail.

## Sediakan majlis

1. Buka **Kit Majlis → Tetapan & Disposable**. PIN awal ialah `1234`. PIN dalam kod klien hanya menghalang perubahan tidak sengaja pada peranti. Firestore menyemak identiti pemilik untuk operasi awan.
2. Isi nama dan tarikh. Mod Disposable mengehadkan bilangan foto yang berjaya disimpan dalam profil pelayar itu mengikut nama dan tarikh majlis. Had asal lima boleh ditukar antara 1 hingga 50. Memadam foto tidak menambah baki. **Reset Gulungan** menetapkan semula kiraan tempatan. Pelayar lain atau pemadaman storan memberi kuota baharu.
3. **Simpan pada peranti** untuk menggunakan pautan dengan tetapan dalam parameter URL. Jana semula kad selepas mengubah tetapan tempatan. Jika menggunakan Cloud Sync, simpan ke awan untuk memperoleh pautan ringkas seperti `/kahwin.html?event=aiman-hana-2026`. Kod yang sama membolehkan kad digunakan semula selepas perubahan tetapan awan.
4. Buka **Kad Meja QR**. Semak pautan pada telefon lain sebelum mencetak PNG atau memilih **Cetak / PDF → Simpan sebagai PDF**. Gunakan domain HTTPS yang boleh dicapai tetamu. Pautan localhost dan pratonton peribadi Cloud hanya sesuai untuk ujian.
5. Buka **Promosi RM49 & Mockup** untuk poster, tiga teks jualan dan video 720 × 1280. Kekalkan tab di hadapan selama 15 saat. Pelayar memilih MP4 atau WebM. Pilihan muzik menambah audio pada eksport. QR promosi membawa kepada demo tanpa tetapan Drive.

## Google Drive tanpa log masuk tetamu

Gunakan folder khas untuk majlis. Masukkan pautan atau ID folder dalam Tetapan. Salin kod dari panduan dalam aplikasi, yang memasukkan ID folder secara automatik. Jika menggunakan `src/Drive.gs` secara langsung, ganti `ID_FOLDER_ANDA` dengan ID sebenar.

Buka [Apps Script](https://script.google.com/) sebagai pemilik folder, cipta projek dan tampal kod. Pilih **Deploy → New deployment → Web app**. Gunakan **Execute as Me** dan **Who has access Anyone** jika dibenarkan oleh organisasi. Benarkan akses, masukkan URL yang berakhir dengan `/exec` ke dalam Tetapan dan simpan. Uji satu foto dari pelayar tanpa log masuk, pastikan PNG diterima dalam folder dan semak mesej kejayaan pada telefon.

Skrip memadankan folder tetap, nama fail, saiz, jenis dan awalan PNG. Endpoint awam masih boleh disalahgunakan dan menggunakan kuota Drive. Jangan jadikan folder boleh ditulis umum. Hentikan deployment selepas majlis. Maklumkan tetamu tentang penyimpanan foto. Foto dihantar apabila disimpan, termasuk jika tetamu memilih foto contoh. Jika tiada pengesahan daripada Drive, muat naik semula melalui dialog hasil. Tiada penghantaran semula automatik selepas tab ditutup.

## Firebase pilihan

1. Sediakan projek Firebase, daftar aplikasi web dan aktifkan Google dalam Authentication. Tambahkan nama hos sebenar kepada **Authorized domains**. Benarkan pop-up dan gunakan Chrome atau Safari jika pelayar dalam aplikasi menyekat log masuk.
2. Gunakan pangkalan data **bernama** yang menyokong API Firestore Native dan Firebase Security Rules. Gunakan ID tepat dalam `firestoreDatabaseId`. Pilih pangkalan data itu dalam Firebase Console dan terbitkan `firestore.rules` di sana. Konfigurasi `firebase.emulator.json` hanya untuk ujian tempatan.
3. Salin `firebase-applet-config.example.json` ke `firebase-applet-config.json` dan isi semua nilai daripada tetapan aplikasi web. Untuk Vercel, satu lagi cara ialah menetapkan `VITE_FIREBASE_CONFIG` kepada objek JSON penuh dalam bentuk teks sebelum membina semula. Semua nilai Vite ini boleh dilihat dalam pelayar. Jangan masukkan kelayakan pentadbir atau kunci peribadi.
4. Log masuk Google melalui Tetapan, pilih kod unik 2–64 aksara alfanumerik, garis bawah atau sempang dan tekan **Simpan Tetapan ke Awan**. Uji bacaan sebagai tetamu melalui pautan QR. Jika kod baharu telah dimiliki orang lain, pilih kod lain.

Dokumen `wedding_events/{eventId}` mengandungi tetapan, UID pemilik dan cap masa. Sesiapa yang tahu kod sah boleh membaca keseluruhan dokumen, termasuk ID pemilik, nama pasangan, pautan Drive dan skrip. Elakkan maklumat rahsia. Firestore mengehadkan senarai kepada pemilik dengan e-mel disahkan dan pertanyaan yang menapis ownerUid. Gambar serta ucapan tetamu tidak memasuki Firestore.

## Binaan dan ujian

```sh
npm run lint
npm run build
npm run preview -- --port 3000 --strictPort
```

Sementara pratonton berjalan, jalankan `npm test` di terminal lain. Ujian menggunakan Chromium di `/usr/bin/chromium` atau laluan dalam pemboleh ubah `CHROME`. Ubah `TEST_URL` jika perlu. Ujian meniru kamera dan respons Apps Script, menyahkod QR, mencuba galeri, PIN, kuota, video dan luar talian. Fail semakan berada di `scratch/`.

Untuk peraturan, gunakan Firebase CLI dan Java 21 untuk menjalankan emulator tempatan pada port 8787.

```sh
firebase emulators:exec --config firebase.emulator.json --only firestore --project demo-wedding "npm run test:rules"
```

Untuk Vercel, gunakan `npm run build` dan direktori keluaran `dist`. Fail `vercel.json` mengurus laluan dan MIME manifest. Tiada akaun atau perkhidmatan awan yang dikonfigurasikan dalam arkib ini. Buka laman menerusi HTTPS. Pasang dari menu pelayar atau **Kongsi → Tambah ke Skrin Utama** pada iOS.

Selepas lawatan pertama, aplikasi dan aset tempatan boleh digunakan luar talian. Pautan event baharu memerlukan internet untuk mengambil tetapan semasa. Galeri IndexedDB terikat pada peranti, pelayar dan domain. Muat turun salinan gambar penting. Fokus sentuh, lampu, perkongsian fail dan rakaman video bergantung pada keupayaan pelayar dan perkakasan.
