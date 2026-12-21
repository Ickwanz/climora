export interface PalembangPhotoSpot {
  id: string;
  gridId: string;
  districtId: string;
  districtName: string;
  title: string;
  shortLabel: string;
  subtitle: string;
  coordinates: [number, number];
  photoUrl: string;
  credit: string;
  license: string;
  matchKeywords: string[];
}

/**
 * 10 Lokasi Ikonik & Prioritas Kota Palembang dengan koordinat tepat OpenStreetMap
 * (jembatan, masjid, benteng, mall, stasiun LRT, bandara & koridor utama)
 * dan foto aktual terverifikasi dari Wikimedia Commons (CC BY / CC BY-SA).
 */
export const PALEMBANG_PHOTO_SPOTS: PalembangPhotoSpot[] = [
  {
    id: "sudirman",
    gridId: "PLG100_4721_96719",
    districtId: "PLG_06",
    districtName: "Ilir Timur I",
    title: "Jalan Jenderal Sudirman",
    shortLabel: "Jl. Sudirman",
    subtitle: "Koridor pusat komersial & jalur LRT Palembang (Peringkat #1 HPI)",
    coordinates: [104.749386, -2.967916],
    photoUrl: "/photos/palembang/sudirman.jpg",
    credit: "Firzafp · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    matchKeywords: ["jenderal sudirman", "sudirman", "letnan yasin"],
  },
  {
    id: "ampera",
    gridId: "PLG100_4737_96693",
    districtId: "PLG_09",
    districtName: "Jakabaring / Sungai Musi",
    title: "Jembatan Ampera",
    shortLabel: "Jembatan Ampera",
    subtitle: "Ikon jembatan Sungai Musi & lintasan LRT Palembang",
    coordinates: [104.763715, -2.992025],
    photoUrl: "/photos/palembang/ampera.jpg",
    credit: "Gaudi Renanda · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    matchKeywords: ["jembatan ampera", "ampera", "pasar 16 ilir", "16 ilir"],
  },
  {
    id: "masjid_agung",
    gridId: "PLG100_4733_96697",
    districtId: "PLG_02",
    districtName: "Bukit Kecil",
    title: "Masjid Agung Palembang",
    shortLabel: "Masjid Agung",
    subtitle: "Masjid Agung Sultan Mahmud Badaruddin I & Bundaran Air Mancur",
    coordinates: [104.760249, -2.987908],
    photoUrl: "/photos/palembang/masjid_agung.jpg",
    credit: "Fitri Agung · Wikimedia Commons",
    license: "CC BY 2.0",
    matchKeywords: ["masjid agung", "air mancur", "kolonel atmo"],
  },
  {
    id: "bkb",
    gridId: "PLG100_4733_96692",
    districtId: "PLG_02",
    districtName: "Bukit Kecil",
    title: "Benteng Kuto Besak (BKB)",
    shortLabel: "Benteng Kuto Besak",
    subtitle: "Kawasan ruang publik tepi Sungai Musi & cagar budaya BKB",
    coordinates: [104.759678, -2.991693],
    photoUrl: "/photos/palembang/bkb.jpg",
    credit: "Fitri Agung · Wikimedia Commons",
    license: "CC BY 2.0",
    matchKeywords: ["kuto besak", "bkb", "monpera", "ak. gani"],
  },
  {
    id: "pim",
    gridId: "PLG100_4726_96700",
    districtId: "PLG_02",
    districtName: "Bukit Kecil",
    title: "Palembang Indah Mall (PIM)",
    shortLabel: "Palembang Indah Mall",
    subtitle: "Pusat aktivitas komersial padat Bukit Kecil (Top 2 Kecamatan HPI)",
    coordinates: [104.753579, -2.984958],
    photoUrl: "/photos/palembang/pim_bukitkecil.jpg",
    credit: "Firzafp · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    matchKeywords: ["palembang indah mall", "pim", "kapten a. rivai", "achmad badaruddin"],
  },
  {
    id: "kemuning",
    gridId: "PLG100_4716_96723",
    districtId: "PLG_11",
    districtName: "Kemuning",
    title: "Koridor Sudirman – Kemuning",
    shortLabel: "Koridor Kemuning",
    subtitle: "Kawasan komersial padat Kemuning (LST 42.1°C, Top 3 Kecamatan HPI)",
    coordinates: [104.744901, -2.964338],
    photoUrl: "/photos/palembang/kemuning.jpg",
    credit: "Firzafp · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    matchKeywords: ["mohammad hoesin", "basuki rahmat", "pelita", "salim batubara", "kemuning", "bali"],
  },
  {
    id: "demang",
    gridId: "PLG100_4706_96723",
    districtId: "PLG_04",
    districtName: "Ilir Barat I",
    title: "Stasiun LRT Demang & Jl. Demang Lebar Daun",
    shortLabel: "LRT Demang",
    subtitle: "Simpul LRT Demang & koridor arteri Ilir Barat I (Top 2 Koridor)",
    coordinates: [104.735785, -2.964449],
    photoUrl: "/photos/palembang/demang.jpg",
    credit: "Firzafp · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    matchKeywords: ["demang lebar daun", "demang", "inspektur marzuki", "angkatan 45"],
  },
  {
    id: "kimerogan",
    gridId: "PLG100_4724_96658",
    districtId: "PLG_12",
    districtName: "Kertapati",
    title: "Jalan Ki Merogan (Kertapati)",
    shortLabel: "Jl. Ki Merogan",
    subtitle: "Koridor arteri padat Kertapati (Top 3 Koridor, LST 43.6°C)",
    coordinates: [104.752073, -3.023103],
    photoUrl: "/photos/palembang/kimerogan.jpg",
    credit: "Firzafp · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    matchKeywords: ["ki merogan", "kiai marogan", "kertapati"],
  },
  {
    id: "jakabaring",
    gridId: "PLG100_4760_96658",
    districtId: "PLG_09",
    districtName: "Jakabaring",
    title: "Stasiun LRT Jakabaring",
    shortLabel: "LRT Jakabaring",
    subtitle: "Simpul transportasi LRT & kawasan Jakabaring Sport City",
    coordinates: [104.784594, -3.023147],
    photoUrl: "/photos/palembang/jakabaring.jpg",
    credit: "Ramada Febrian · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    matchKeywords: ["jakabaring", "gubernur bastari", "ahmad yani"],
  },
  {
    id: "bandara_smb2",
    gridId: "PLG100_4673_96801",
    districtId: "PLG_18",
    districtName: "Sukarami",
    title: "Bandara Sultan Mahmud Badaruddin II",
    shortLabel: "Bandara SMB II",
    subtitle: "Terminal Bandara Internasional SMB II & Stasiun LRT Bandara",
    coordinates: [104.70605, -2.894243],
    photoUrl: "/photos/palembang/bandara_smb2.jpg",
    credit: "Wikimedia Commons",
    license: "CC BY-SA",
    matchKeywords: ["bandara", "sultan mahmud badaruddin", "smb", "akses bandara"],
  },
];

export function matchPhotoSpotForGrid(params: {
  gridId: string;
  districtId: string;
  roadName?: string | null;
  facilityName?: string | null;
  coordinates?: [number, number];
}): { spot: PalembangPhotoSpot; isExactSpot: boolean } | null {
  // 1. Exact gridId match
  const exact = PALEMBANG_PHOTO_SPOTS.find((s) => s.gridId === params.gridId);
  if (exact) return { spot: exact, isExactSpot: true };

  // 2. Very close GPS match within ~350m regardless of district border (e.g. Ampera spans Musi)
  if (params.coordinates) {
    const [lon, lat] = params.coordinates;
    let best: PalembangPhotoSpot | null = null;
    let bestDist = Infinity;
    for (const s of PALEMBANG_PHOTO_SPOTS) {
      const d = Math.hypot((s.coordinates[0] - lon) * 111320, (s.coordinates[1] - lat) * 110540);
      if (d < 350 && d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (best) return { spot: best, isExactSpot: bestDist < 120 };
  }

  // 3. Road or facility keyword match
  const text = `${params.roadName ?? ""} ${params.facilityName ?? ""}`.toLowerCase();
  if (text.trim()) {
    const byKeyword = PALEMBANG_PHOTO_SPOTS.find((s) =>
      s.matchKeywords.some((kw) => text.includes(kw))
    );
    if (byKeyword) return { spot: byKeyword, isExactSpot: false };
  }

  // 4. Nearest spot in same district within ~1.4 km
  if (params.coordinates) {
    const [lon, lat] = params.coordinates;
    let best: PalembangPhotoSpot | null = null;
    let bestDist = Infinity;
    for (const s of PALEMBANG_PHOTO_SPOTS) {
      if (s.districtId !== params.districtId) continue;
      const d = Math.hypot((s.coordinates[0] - lon) * 111320, (s.coordinates[1] - lat) * 110540);
      if (d < 1400 && d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (best) return { spot: best, isExactSpot: false };
  }

  return null;
}
