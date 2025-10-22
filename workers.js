// --- KONFIGURASI PENTING ---
// Domain atau IP server asal VLESS Anda
const VLESS_SERVER_ADDRESS = "indo6.vpnjantit.com"; 

// Port yang digunakan oleh VLESS di server asal
const VLESS_SERVER_PORT = "10002"; 

// UUID VLESS Anda (harus sesuai dengan konfigurasi server)
// Ganti dengan UUID unik Anda!
const VLESS_UUID = "b4c767f2-af23-11f0-9494-00163e017cc3"; 

// Path WebSocket yang digunakan (harus sesuai dengan konfigurasi server)
const VLESS_PATH = "/vpnjantit"; 
// Pastikan path ini diawali dengan garis miring (/)
// ----------------------------

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request));
});

async function handleRequest(request) {
  const url = new URL(request.url);
  const userAgent = request.headers.get('User-Agent') || '';

  // 1. Cek User-Agent (Opsional: Tambahkan header khusus untuk otentikasi sederhana)
  // Anda bisa menggunakan header khusus di klien VLESS (misalnya, X-Vless-ID) 
  // untuk memverifikasi bahwa permintaan datang dari klien yang sah.
  if (!userAgent.includes(VLESS_UUID)) {
      // Jika UUID tidak ditemukan di User-Agent (sebagai contoh otentikasi)
      // atau tidak ada otentikasi lain, tolak permintaan untuk menyembunyikan layanan.
      // Anda bisa menggantinya dengan menampilkan halaman web statis normal.
      return new Response('403 Forbidden: Access Denied', { status: 403 });
  }

  // 2. Cek Path WebSocket
  if (url.pathname === VLESS_PATH) {
    // Bangun URL tujuan yang lengkap
    const targetUrl = `https://${VLESS_SERVER_ADDRESS}:${VLESS_SERVER_PORT}${VLESS_PATH}`;
    
    // Siapkan opsi untuk fetch. Penting:
    // a. 'resolveOverride' memaksa Worker untuk mengabaikan DNS dan langsung ke IP:PORT.
    // b. 'Host' header harus tetap menggunakan domain asli VLESS untuk verifikasi TLS di server asal.

    try {
        const newRequest = new Request(targetUrl, request);
        newRequest.headers.set('Host', VLESS_SERVER_ADDRESS); // Set Host header
        
        // Melakukan fetch ke server asal. Karena ini adalah VLESS WS TLS, 
        // kita menggunakan HTTPS di URL fetch untuk memastikan koneksi TLS ke port 10002.
        const response = await fetch(newRequest, {
            cf: {
                // Menggunakan resolveOverride untuk menentukan IP/domain DAN port kustom
                // Ini memastikan Worker terhubung ke indo6.vpnjantit.com:10002
                resolveOverride: `${VLESS_SERVER_ADDRESS}:${VLESS_SERVER_PORT}`, 
            },
            // Karena ini adalah WebSocket, pastikan properti WebSocket dipertahankan
            // (Worker secara otomatis menangani peningkatan protokol WebSocket saat fetch)
        });
        
        return response;
        
    } catch (e) {
        // Tangani jika terjadi error koneksi ke server asal (misalnya, error 522)
        return new Response(`503 Service Unavailable: Origin Error - ${e.message}`, { status: 503 });
    }
  }

  // 3. Jika Path bukan VLESS, alihkan ke halaman lain atau layani konten statis
  // Ini untuk menutupi jejak layanan VLESS.
  return new Response('Welcome to my site!', { status: 200 }); // Ganti dengan konten normal
}
