const DB_COMPARISON = [
  {
    criterion: 'Struktur Data',
    postgres: 'Tabel terstruktur kuat dengan relasi 11 entitas & FK ketat',
    mongodb: 'Dokumen JSON fleksibel; kurang ideal untuk relasi M:N & laporan silang',
    redis: 'Key-Value di memori; tidak cocok sebagai penyimpanan utama histori',
    vector: 'Embedding vektor untuk kemiripan semantik AI (bukan transaksi)',
  },
  {
    criterion: 'Konsistensi & Transaksi',
    postgres: 'ACID penuh (atomik untuk booking, driver, status armada & pembayaran)',
    mongodb: 'Mendukung transaksi multi-dokumen namun lebih berat & tidak seketat RDBMS',
    redis: 'Operasi atomik per key; bukan transaksi relasional kompleks',
    vector: 'Eventual consistency; tidak mendukung constraint finansial',
  },
  {
    criterion: 'Pencegahan Double-Booking',
    postgres: 'Sangat baik (transaction isolation, row lock, UNIQUE & CHECK)',
    mongodb: 'Memerlukan desain locking aplikasi tambahan',
    redis: 'Cocok untuk distributed lock sementara, bukan sumber kebenaran',
    vector: 'Tidak mendukung',
  },
  {
    criterion: 'Query Analitik & Pelaporan',
    postgres: 'SQL matang: JOIN, CTE, Aggregate, Window Function',
    mongodb: 'Aggregation pipeline cukup kuat tetapi lebih kompleks untuk multi-join',
    redis: 'Terbatas; tidak dirancang untuk query analitik ad-hoc',
    vector: 'Fokus pada k-NN similarity search',
  },
  {
    criterion: 'Skalabilitas',
    postgres: 'Vertical scaling + indeks B-tree + read replica (cukup untuk multi-kota)',
    mongodb: 'Horizontal sharding mudah untuk data log/katalog sangat besar',
    redis: 'Latensi sub-milidetik untuk cache & session',
    vector: 'Skala tinggi untuk pencarian kemiripan jutaan vektor',
  },
];

const FRAMEWORK_STEPS = [
  {
    step: '01',
    dimension: 'Bentuk & Stabilitas Skema',
    assessment:
      'Entitas RentalHub (cabang, kendaraan, KYC, kontrak sewa, pembayaran, inspeksi) memiliki skema tetap dan relasi ketat antar tabel.',
    recommendation: 'RDBMS (PostgreSQL)',
  },
  {
    step: '02',
    dimension: 'Tuntutan Konsistensi (CAP)',
    assessment:
      'Menolak dua pemesanan bentrok pada unit yang sama (Consistency) lebih penting daripada menerima transaksi saat jaringan terputus (Availability).',
    recommendation: 'CP — Strong Consistency',
  },
  {
    step: '03',
    dimension: 'Atomisitas Bisnis (ACID)',
    assessment:
      'Checkout memperbarui rentals, rental_addons, vehicles.status, dan drivers.status sekaligus. Gagal satu langkah berarti wajib rollback.',
    recommendation: 'ACID Transactions',
  },
  {
    step: '04',
    dimension: 'Pola Query & Analitik',
    assessment:
      'Manajemen butuh laporan laba rugi per kendaraan, peringkat pendapatan cabang, dan audit denda lintas 4–5 tabel sekaligus.',
    recommendation: 'SQL + Window Functions',
  },
  {
    step: '05',
    dimension: 'Strategi Polyglot Minimal',
    assessment:
      'Autentikasi Google/OAuth tidak perlu dibangun ulang di PostgreSQL; cukup didelegasikan ke Firebase Authentication sambil menjaga seluruh data bisnis di PostgreSQL.',
    recommendation: 'PostgreSQL + Firebase Auth',
  },
];

export function JustificationChapter() {
  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <p className="text-xs font-medium text-slate-500">
          Bab 6 · Database Type Justification · CAP Theorem &amp; ACID vs BASE
        </p>
        <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 max-w-3xl [text-wrap:balance]">
          Mengapa PostgreSQL (RDBMS) + Firebase Auth Dipilih untuk RentalHub
        </h2>
        <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600 max-w-3xl">
          Berdasarkan karakteristik domain penyewaan kendaraan multi-cabang,
          keakuratan transaksi keuangan dan pencegahan konflik jadwal menempati
          prioritas tertinggi dibanding sekadar fleksibilitas skema. Pendekatan
          utama adalah <strong className="text-slate-900">PostgreSQL (CP / ACID)</strong>{' '}
          sebagai <em>source of truth</em> dengan <strong className="text-slate-900">Firebase Authentication</strong>{' '}
          sebagai layanan identitas terkelola (arsitektur hybrid minimal).
        </p>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <p className="text-xs font-medium text-blue-700">CAP Theorem Positioning</p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">
            Pilihan CP (Consistency &amp; Partition Tolerance)
          </h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Saat terjadi gangguan jaringan antar-layanan (<em>network partition</em>),
            sistem harus memilih antara menjaga data tetap seragam (<strong>C</strong>)
            atau tetap menerima semua penulisan walau berisiko bentrok (<strong>A</strong>).
          </p>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs flex-1">
            <div>
              <p className="font-semibold text-slate-900">Jika memilih CP (PostgreSQL)</p>
              <p className="mt-1 text-slate-600 leading-relaxed">
                Satu unit mobil hanya bisa memiliki tepat satu status transaksi
                sah. Risiko <em>double-booking</em> dan selisih pembayaran dapat
                dicegah sejak level database.
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">Risiko jika memaksa AP (BASE)</p>
              <p className="mt-1 text-slate-600 leading-relaxed">
                Dua pelanggan di kota berbeda bisa sama-sama menerima konfirmasi
                untuk plat nomor yang sama sebelum replikasi node selesai.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <p className="text-xs font-medium text-blue-700">Transaction Model</p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">
            ACID vs BASE pada Alur Booking RentalHub
          </h3>
          <dl className="mt-4 divide-y divide-slate-100 text-sm flex-1">
            <div className="pb-2.5">
              <dt className="font-semibold text-slate-900">Atomicity</dt>
              <dd className="text-xs text-slate-600 mt-0.5">
                Insert <code className="font-mono">rentals</code>, insert{' '}
                <code className="font-mono">rental_addons</code>, dan update status
                kendaraan/driver berhasil semua atau batal semua (<em>rollback</em>).
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="font-semibold text-slate-900">Consistency</dt>
              <dd className="text-xs text-slate-600 mt-0.5">
                Constraint <code className="font-mono">CHECK</code> memastikan{' '}
                <code className="font-mono">fuel_percentage</code> 0–100%, tanggal valid,
                dan <code className="font-mono">driver_id</code> sesuai jenis layanan.
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="font-semibold text-slate-900">Isolation</dt>
              <dd className="text-xs text-slate-600 mt-0.5">
                Dua request booking paralel untuk unit yang sama diproses terisolasi
                agar tidak saling menimpa status <code className="font-mono">Available</code>.
              </dd>
            </div>
            <div className="pt-2.5">
              <dt className="font-semibold text-slate-900">Durability</dt>
              <dd className="text-xs text-slate-600 mt-0.5">
                Bukti pembayaran dan hasil inspeksi return tetap tersimpan permanen
                setelah transaksi di-<em>commit</em>.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">
            Matriks Perbandingan: RDBMS vs NoSQL vs Vector DB
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
              <tr>
                <th className="px-6 py-3 w-44">Kriteria</th>
                <th className="px-4 py-3 text-blue-800 bg-blue-50/50">PostgreSQL (Dipilih)</th>
                <th className="px-4 py-3">Document NoSQL (MongoDB)</th>
                <th className="px-4 py-3">Key-Value (Redis)</th>
                <th className="px-6 py-3">Vector DB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {DB_COMPARISON.map((row) => (
                <tr key={row.criterion} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-semibold text-slate-900">
                    {row.criterion}
                  </td>
                  <td className="px-4 py-3.5 text-slate-900 bg-blue-50/30 font-medium">
                    {row.postgres}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{row.mongodb}</td>
                  <td className="px-4 py-3.5 text-slate-600">{row.redis}</td>
                  <td className="px-6 py-3.5 text-slate-600">{row.vector}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">
            Database Selection Framework untuk RentalHub
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Langkah evaluasi terstruktur yang mendasari pemilihan arsitektur akhir
          </p>
        </div>
        <div className="divide-y divide-slate-100">
          {FRAMEWORK_STEPS.map((item) => (
            <div
              key={item.step}
              className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-start"
            >
              <div className="md:col-span-3 flex items-baseline gap-2">
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {item.step}.
                </span>
                <span className="text-sm font-semibold text-slate-900">
                  {item.dimension}
                </span>
              </div>
              <p className="md:col-span-6 text-sm text-slate-600 leading-relaxed">
                {item.assessment}
              </p>
              <p className="md:col-span-3 md:text-right text-xs font-mono font-semibold text-blue-700">
                {item.recommendation}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
